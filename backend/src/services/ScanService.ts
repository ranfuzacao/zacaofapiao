import * as fs from 'fs/promises';
import * as path from 'path';
import { ProcessResult, Invoice } from '../types';
import { ConfigService } from './ConfigService';
import { ParseService } from './ParseService';
import { AllocService } from './AllocService';
import { FileService } from './FileService';
import { StatService } from './StatService';

/**
 * 扫描服务
 * 协调整个发票处理流程
 * 
 * 验证需求: 2.1 - 读取配置的源目录中的所有PDF文件
 * 验证需求: 2.3 - 如果源目录不存在或无法访问，则返回错误提示
 * 验证需求: 2.4 - 记录扫描到的发票文件数量
 */
export class ScanService {
  private configService: ConfigService;
  private parseService: ParseService;
  private allocService: AllocService;
  private fileService: FileService;
  private statService: StatService;

  constructor(
    configService?: ConfigService,
    parseService?: ParseService,
    allocService?: AllocService,
    fileService?: FileService,
    statService?: StatService
  ) {
    this.configService = configService || new ConfigService();
    this.parseService = parseService || new ParseService();
    this.allocService = allocService || new AllocService();
    this.fileService = fileService || new FileService();
    this.statService = statService || new StatService();
  }

  /**
   * 获取目录中的所有PDF文件
   * 
   * 验证需求: 2.1 - 读取配置的源目录中的所有PDF文件
   * 验证需求: 2.3 - 如果源目录不存在或无法访问，则返回错误提示
   * 验证需求: 2.4 - 记录扫描到的发票文件数量
   * 
   * @param directory 目录路径
   * @returns PDF文件路径数组
   * @throws 如果目录不存在或无法访问
   */
  async getPdfFiles(directory: string): Promise<string[]> {
    try {
      // 检查目录是否存在
      const stats = await fs.stat(directory);
      if (!stats.isDirectory()) {
        throw new Error(`路径不是目录: ${directory}`);
      }

      // 读取目录中的所有文件
      const files = await fs.readdir(directory);
      
      // 过滤出PDF文件（不区分大小写）
      const pdfFiles = files
        .filter(file => file.toLowerCase().endsWith('.pdf'))
        .map(file => path.join(directory, file));

      console.log(`扫描到 ${pdfFiles.length} 个PDF文件`);
      
      return pdfFiles;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        throw new Error(`源目录不存在: ${directory}`);
      } else if ((error as NodeJS.ErrnoException).code === 'EACCES') {
        throw new Error(`无法访问源目录: ${directory}`);
      } else {
        throw error;
      }
    }
  }

  /**
   * 扫描并处理所有发票
   * 
   * 验证需求: 2.1 - 读取配置的源目录中的所有PDF文件
   * 验证需求: 3.1 - 将发票随机分配给配置的归集人
   * 验证需求: 4.1 - 为每个归集人创建目录
   * 验证需求: 5.1 - 将每张发票移动到对应归集人的公司子目录中
   * 验证需求: 7.1 - 计算其分配到的发票总金额
   * 验证需求: 8.3 - 记录详细的错误日志
   * 验证需求: 8.4 - 在部分文件处理失败时继续处理其他文件
   * 验证需求: 8.5 - 在处理完成后提供成功和失败的文件统计
   * 
   * @returns 处理结果
   */
  async scanAndProcess(): Promise<ProcessResult> {
    const errors: string[] = [];
    let successCount = 0;
    let errorCount = 0;

    try {
      // 1. 加载配置
      console.log('加载配置...');
      const config = this.configService.loadConfig();
      
      // 验证配置
      const validation = this.configService.validateConfig(config);
      if (!validation.isValid) {
        return {
          success: false,
          totalFiles: 0,
          successCount: 0,
          errorCount: 0,
          unknownInvoiceCount: 0,
          historyDuplicateCount: 0,
          currentDuplicateCount: 0,
          statistics: [],
          errors: validation.errors
        };
      }

      // 2. 扫描PDF文件
      console.log('扫描PDF文件...');
      let pdfFiles: string[];
      try {
        pdfFiles = await this.getPdfFiles(config.sourceDir);
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        return {
          success: false,
          totalFiles: 0,
          successCount: 0,
          errorCount: 0,
          unknownInvoiceCount: 0,
          historyDuplicateCount: 0,
          currentDuplicateCount: 0,
          statistics: [],
          errors: [errorMessage]
        };
      }

      const totalFiles = pdfFiles.length;
      
      // 如果没有PDF文件，返回成功但无文件的结果
      if (totalFiles === 0) {
        console.log('未找到PDF文件');
        return {
          success: true,
          totalFiles: 0,
          successCount: 0,
          errorCount: 0,
          unknownInvoiceCount: 0,
          historyDuplicateCount: 0,
          currentDuplicateCount: 0,
          statistics: [],
          errors: []
        };
      }

      // 3. 加载历史发票记录
      console.log('加载历史发票记录...');
      const historyFilePath = path.join(process.cwd(), 'config', 'invoice_history.json');
      let processedInvoiceNumbers = new Set<string>();
      let historyInvoices: Array<{
        invoiceNumber: string;
        amount: number;
        category: string;
        company: string;
        fileName: string;
        processedDate: string;
      }> = [];
      
      try {
        const historyData = await fs.readFile(historyFilePath, 'utf-8');
        const history = JSON.parse(historyData);
        processedInvoiceNumbers = new Set((history.invoices || []).map((inv: any) => inv.invoiceNumber));
        historyInvoices = history.invoices || [];
        console.log(`已加载 ${processedInvoiceNumbers.size} 条历史发票记录`);
      } catch (error) {
        console.log('未找到历史记录文件，将创建新的记录');
      }

      // 4. 解析所有发票并分类（新发票 vs 重复发票 vs 未知发票）
      console.log('解析发票信息...');
      const invoices: Invoice[] = []; // 新发票
      const duplicateInvoices: Array<{invoice: Invoice, isDuplicate: boolean}> = []; // 重复发票
      const unknownInvoices: Invoice[] = []; // 发票号码未知的发票
      const currentInvoiceNumbers = new Set<string>(); // 本次扫描的发票号码
      const skippedDuplicates: string[] = []; // 跳过的重复发票（仅用于提示）
      let historyDuplicateCount = 0;
      let duplicateCount = 0;
      let unknownCount = 0;
      
      for (const pdfFile of pdfFiles) {
        const invoiceInfo = await this.parseService.parseInvoice(pdfFile);
        
        // 检查解析是否成功 - 如果失败，立即终止整个操作
        if (!invoiceInfo.parseSuccess) {
          const errorMsg = `发票解析失败: ${invoiceInfo.fileName} - ${invoiceInfo.errorMessage || '未知错误'}`;
          console.error(errorMsg);
          return {
            success: false,
            totalFiles,
            successCount: 0,
            errorCount: totalFiles,
            unknownInvoiceCount: 0,
            historyDuplicateCount: 0,
            currentDuplicateCount: 0,
            statistics: [],
            errors: [errorMsg, '操作已终止，未保存任何数据']
          };
        }
        
        const invoice: Invoice = {
          ...invoiceInfo,
          collector: ''
        };
        
        // 发票号码为"未知"的不移动，留在原地
        if (invoiceInfo.invoiceNumber === '未知') {
          console.log(`发票号码未知，不移动: ${invoiceInfo.fileName}`);
          unknownInvoices.push(invoice);
          unknownCount++;
          continue;
        }
        
        // 检查是否与历史记录重复
        if (processedInvoiceNumbers.has(invoiceInfo.invoiceNumber)) {
          console.log(`发现历史重复发票: ${invoiceInfo.fileName} (发票号码: ${invoiceInfo.invoiceNumber})`);
          skippedDuplicates.push(`历史重复: ${invoiceInfo.fileName} (发票号码: ${invoiceInfo.invoiceNumber})`);
          historyDuplicateCount++;
          duplicateInvoices.push({ invoice, isDuplicate: true });
          continue;
        }
        
        // 检查本次扫描中是否重复
        if (currentInvoiceNumbers.has(invoiceInfo.invoiceNumber)) {
          console.log(`发现本次重复发票: ${invoiceInfo.fileName} (发票号码: ${invoiceInfo.invoiceNumber})`);
          skippedDuplicates.push(`本次重复: ${invoiceInfo.fileName} (发票号码: ${invoiceInfo.invoiceNumber})`);
          duplicateCount++;
          duplicateInvoices.push({ invoice, isDuplicate: true });
          continue;
        }
        
        // 添加到本次扫描集合
        currentInvoiceNumbers.add(invoiceInfo.invoiceNumber);
        invoices.push(invoice);
        successCount++;
      }
      
      // 输出统计
      console.log(`发票号码未知: ${unknownCount} 张`);
      if (historyDuplicateCount > 0) {
        console.log(`历史去重: 发现 ${historyDuplicateCount} 张历史重复发票`);
      }
      if (duplicateCount > 0) {
        console.log(`本次去重: 发现 ${duplicateCount} 张本次重复发票`);
      }
      
      // 如果没有新发票需要处理，但有重复发票，仍需要移动重复发票
      if (invoices.length === 0 && duplicateInvoices.length === 0) {
        console.log('没有发票需要处理');
        return {
          success: true,
          totalFiles,
          successCount: 0,
          errorCount: 0,
          unknownInvoiceCount: unknownCount,
          historyDuplicateCount,
          currentDuplicateCount: duplicateCount,
          statistics: [],
          errors: skippedDuplicates
        };
      }

      // 5. 分配发票给归集人（包括新发票和重复发票）
      console.log('分配发票给归集人...');
      const allocation = this.allocService.allocateInvoices(invoices, config.collectors);
      
      // 为重复发票也分配归集人
      const duplicateAllocation: Record<string, Invoice[]> = {};
      for (const collector of config.collectors) {
        duplicateAllocation[collector] = [];
      }
      
      for (const { invoice } of duplicateInvoices) {
        const randomCollector = config.collectors[Math.floor(Math.random() * config.collectors.length)];
        invoice.collector = randomCollector;
        duplicateAllocation[randomCollector].push(invoice);
      }

      // 6. 创建目录结构
      console.log('创建目录结构...');
      const dirCreated = await this.fileService.createDirectoryStructure(
        config.sourceDir,
        config.collectors
      );

      if (!dirCreated) {
        errors.push('创建目录结构失败');
        return {
          success: false,
          totalFiles,
          successCount,
          errorCount,
          unknownInvoiceCount: unknownCount,
          historyDuplicateCount,
          currentDuplicateCount: duplicateCount,
          statistics: [],
          errors
        };
      }

      // 7. 移动文件到对应目录
      console.log('移动文件到目标目录...');
      let moveSuccessCount = 0;
      
      // 生成日期时间文件夹名称（精确到时分秒）
      const now = new Date();
      const dateTimeStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}_${String(now.getHours()).padStart(2, '0')}-${String(now.getMinutes()).padStart(2, '0')}-${String(now.getSeconds()).padStart(2, '0')}`;
      const processedFolderName = `已处理+${dateTimeStr}`;
      const duplicateFolderName = `发票号码重复+${dateTimeStr}`;

      // 移动新发票到"已处理+日期时间"文件夹
      for (const [collector, collectorInvoices] of Object.entries(allocation)) {
        const collectorDir = path.join(config.sourceDir, collector);

        for (const invoice of collectorInvoices) {
          const movedPath = await this.fileService.moveInvoice(
            invoice.filePath,
            collectorDir,
            processedFolderName
          );

          if (!movedPath) {
            const errorMsg = `文件移动失败: ${invoice.fileName}`;
            console.error(errorMsg);
            return {
              success: false,
              totalFiles,
              successCount: 0,
              errorCount: totalFiles,
              unknownInvoiceCount: unknownCount,
              historyDuplicateCount,
              currentDuplicateCount: duplicateCount,
              statistics: [],
              errors: [errorMsg, '操作已终止，未保存任何数据']
            };
          }

          invoice.movedFilePath = movedPath;
          moveSuccessCount++;
        }
      }

      // 移动重复发票到"发票号码重复+日期时间"文件夹
      for (const [collector, collectorInvoices] of Object.entries(duplicateAllocation)) {
        if (collectorInvoices.length === 0) continue;

        const collectorDir = path.join(config.sourceDir, collector);

        for (const invoice of collectorInvoices) {
          const movedPath = await this.fileService.moveInvoice(
            invoice.filePath,
            collectorDir,
            duplicateFolderName
          );

          if (!movedPath) {
            console.warn(`重复发票移动失败: ${invoice.fileName}`);
          }
        }
      }

      // 7. 生成统计报表
      console.log('生成统计报表...');
      const statistics = this.statService.generateStatistics(allocation, config.companies);

      // 为每个归集人生成报销单编号
      for (const stat of statistics) {
        stat.reportNumber = await this.generateReportNumber();
      }

      const currentDate = new Date().toISOString();

      // 8. 保存当前统计数据到文件
      try {
        const statsFilePath = path.join(process.cwd(), 'config', 'statistics.json');
        await fs.writeFile(statsFilePath, JSON.stringify(statistics, null, 2), 'utf-8');
        console.log('统计数据已保存');
      } catch (error) {
        console.error('保存统计数据失败:', error);
      }

      // 8.1 保存统计报表历史记录
      try {
        const historyStatsDir = path.join(process.cwd(), 'config', 'statistics_history');
        
        // 确保历史目录存在
        try {
          await fs.mkdir(historyStatsDir, { recursive: true });
        } catch (error) {
          // 目录已存在，忽略错误
        }
        
        // 保存本次统计报表到历史文件
        const timestamp = new Date().getTime();
        const historyFileName = `statistics_${timestamp}.json`;
        const historyFilePath = path.join(historyStatsDir, historyFileName);
        
        const historyRecord = {
          timestamp: currentDate,
          statistics
        };
        
        await fs.writeFile(historyFilePath, JSON.stringify(historyRecord, null, 2), 'utf-8');
        console.log(`统计报表历史已保存: ${historyFileName}`);
      } catch (error) {
        console.error('保存统计报表历史失败:', error);
      }

      // 9. 更新历史发票记录
      try {
        // 将本次处理的发票添加到历史记录（使用unshift添加到开头，最新的在前面）
        const newInvoices = [];
        for (const invoice of invoices) {
          if (invoice.invoiceNumber !== '未知' && invoice.parseSuccess) {
            newInvoices.push({
              invoiceNumber: invoice.invoiceNumber,
              amount: invoice.amount,
              category: invoice.category,
              company: invoice.company,
              fileName: invoice.fileName,
              processedDate: currentDate
            });
          }
        }
        
        // 将新发票添加到历史记录开头（最新的在前面）
        historyInvoices.unshift(...newInvoices);
        
        const historyData = {
          invoices: historyInvoices,
          lastUpdated: currentDate,
          totalCount: historyInvoices.length
        };
        
        await fs.writeFile(historyFilePath, JSON.stringify(historyData, null, 2), 'utf-8');
        console.log(`历史记录已更新，共 ${historyInvoices.length} 条记录`);
      } catch (error) {
        console.error('保存历史记录失败:', error);
      }

      // 10. 返回处理结果（全部成功）
      console.log(`处理完成: 总文件数=${totalFiles}, 成功处理=${moveSuccessCount}, 未知发票=${unknownCount}, 历史重复=${historyDuplicateCount}, 本次重复=${duplicateCount}`);
      
      // 构建处理的发票列表
      const processedInvoices = invoices.map(invoice => ({
        invoiceNumber: invoice.invoiceNumber,
        fileName: invoice.fileName,
        company: invoice.company,
        category: invoice.category,
        amount: invoice.amount,
        collector: invoice.collector
      }));
      
      return {
        success: true,
        totalFiles,
        successCount: moveSuccessCount,
        errorCount: 0,
        unknownInvoiceCount: unknownCount,
        historyDuplicateCount,
        currentDuplicateCount: duplicateCount,
        statistics,
        errors: skippedDuplicates, // 重复发票的提示信息
        processedInvoices // 处理的发票列表明细
      };

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      console.error('处理过程发生错误:', error);
      errors.push(`处理异常: ${errorMessage}`);
      
      return {
        success: false,
        totalFiles: 0,
        successCount,
        errorCount: errorCount + 1,
        unknownInvoiceCount: 0,
        historyDuplicateCount: 0,
        currentDuplicateCount: 0,
        statistics: [],
        errors
      };
    }
  }

  /**
   * 生成报销单编号
   * 格式: fapiao-YYYYMMDD-NNNN
   */
  private async generateReportNumber(): Promise<string> {
    const counterFilePath = path.join(process.cwd(), 'config', 'report_counter.json');
    const now = new Date();
    const dateStr = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;

    let lastDate = '';
    let lastSeq = 0;

    try {
      const data = await fs.readFile(counterFilePath, 'utf-8');
      const counter = JSON.parse(data);
      lastDate = counter.lastDate || '';
      lastSeq = counter.lastSeq || 0;
    } catch {
      // 文件不存在，从1开始
    }

    const newSeq = lastDate === dateStr ? lastSeq + 1 : 1;

    await fs.writeFile(
      counterFilePath,
      JSON.stringify({ lastDate: dateStr, lastSeq: newSeq }),
      'utf-8'
    );

    return `fapiao-${dateStr}-${String(newSeq).padStart(4, '0')}`;
  }
}
