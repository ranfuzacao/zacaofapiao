import { Invoice, CollectorStats } from '../types';
import { normalizeCategory } from '../utils/normalizeCategory';

/**
 * 统计服务
 * 负责生成统计报表
 * 
 * 验证需求: 7.1 - 计算其分配到的发票总金额
 * 验证需求: 7.2 - 按分类统计各项分类的金额总和
 * 验证需求: 7.3 - 统计分配到的发票数量
 * 验证需求: 7.5 - 以清晰的格式展示统计结果
 */
export class StatService {
  /**
   * 生成统计报表
   * 
   * 验证需求: 7.1 - 计算其分配到的发票总金额
   * 验证需求: 7.2 - 按分类统计各项分类的金额总和
   * 验证需求: 7.3 - 统计分配到的发票数量
   * 
   * @param allocation 归集人到发票列表的映射
   * @param configuredCompanies 配置的公司列表
   * @returns 统计信息数组
   */
  generateStatistics(allocation: Record<string, Invoice[]>, configuredCompanies?: string[]): CollectorStats[] {
    const statistics: CollectorStats[] = [];
    const companies = configuredCompanies || [];

    // 遍历每个归集人
    for (const [collectorName, invoices] of Object.entries(allocation)) {
      const stats = this.calculateCollectorStats(collectorName, invoices, companies);
      statistics.push(stats);
    }

    return statistics;
  }

  /**
   * 计算单个归集人的统计信息
   * 
   * 验证需求: 7.1 - 计算其分配到的发票总金额
   * 验证需求: 7.2 - 按分类统计各项分类的金额总和
   * 验证需求: 7.3 - 统计分配到的发票数量
   * 
   * @param collector 归集人名称
   * @param invoices 发票列表
   * @param configuredCompanies 配置的公司列表
   * @returns 归集人统计信息
   */
  calculateCollectorStats(collector: string, invoices: Invoice[], configuredCompanies: string[]): CollectorStats {
    // 选择公司名称：从发票中找到第一个匹配配置的公司，如果都不匹配则使用配置中的第一个
    let selectedCompany = configuredCompanies.length > 0 ? configuredCompanies[0] : '未知';
    
    for (const invoice of invoices) {
      if (configuredCompanies.includes(invoice.company)) {
        selectedCompany = invoice.company;
        break;
      }
    }
    
    // 初始化统计信息
    const stats: CollectorStats = {
      collectorName: collector,
      companyName: selectedCompany,
      invoiceCount: invoices.length,
      totalAmount: 0,
      categoryAmounts: {},
      categoryCounts: {},
      invoices: []
    };

    // 遍历发票计算总金额和分类金额
    for (const invoice of invoices) {
      // 累加总金额
      stats.totalAmount += invoice.amount;

      // 按分类累加金额（防御性规范化，兼容历史数据）
      const category = normalizeCategory(invoice.category || '未分类');
      if (!stats.categoryAmounts[category]) {
        stats.categoryAmounts[category] = 0;
        stats.categoryCounts![category] = 0;
      }
      stats.categoryAmounts[category] += invoice.amount;
      stats.categoryCounts![category] += 1;

      // 添加发票明细（最新的在前面）
      stats.invoices.unshift({
        invoiceNumber: invoice.invoiceNumber,
        fileName: invoice.fileName,
        company: invoice.company,
        category: invoice.category,
        amount: invoice.amount,
        movedFilePath: invoice.movedFilePath,
      });
    }

    return stats;
  }
}
