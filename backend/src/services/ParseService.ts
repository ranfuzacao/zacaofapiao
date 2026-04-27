import { Invoice } from '../types';
import { LLMParseService } from './LLMParseService';

/**
 * PDF解析服务
 * 使用LLM（智谱AI GLM-4V）直接读取PDF文件来识别发票信息
 * 
 * 验证需求: 6.1 - 解析PDF内容提取发票金额
 * 验证需求: 6.2 - 解析PDF内容提取发票抬头公司
 * 验证需求: 6.3 - 解析PDF内容提取发票分类信息
 * 验证需求: 6.4 - PDF解析失败时记录错误并将金额标记为0
 */
export class ParseService {
  private llmService: LLMParseService;

  constructor() {
    this.llmService = new LLMParseService();
  }

  /**
   * 解析发票PDF，提取金额、公司、分类
   * 
   * @param pdfPath - PDF文件路径
   * @returns 发票信息（不包含collector字段）
   * 
   * 验证需求: 6.1, 6.2, 6.3, 6.4
   */
  async parseInvoice(pdfPath: string): Promise<Omit<Invoice, 'collector'>> {
    const fileName = pdfPath.split('/').pop() || pdfPath.split('\\').pop() || '';
    
    // 检查LLM服务是否可用
    if (!this.llmService.isEnabled()) {
      return {
        filePath: pdfPath,
        fileName,
        invoiceNumber: '未知',
        amount: 0,
        company: '未知',
        category: '未分类',
        parseSuccess: false,
        errorMessage: 'LLM解析服务未启用，请配置ZHIPU_API_KEY环境变量'
      };
    }

    // 使用LLM解析
    return await this.llmService.parseInvoice(pdfPath);
  }
}
