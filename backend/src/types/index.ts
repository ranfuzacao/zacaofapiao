/**
 * LLM配置接口
 */
export interface LLMConfig {
  /** 服务商 (zhipu, openai, etc.) */
  provider: string;
  /** API Key */
  apiKey: string;
  /** API Base URL */
  baseUrl: string;
  /** 模型名称 */
  model: string;
  /** 创建解析任务超时时间（毫秒），默认60000 */
  createTaskTimeout?: number;
  /** 轮询获取结果超时时间（毫秒），默认30000 */
  pollResultTimeout?: number;
  /** GLM分析超时时间（毫秒），默认30000 */
  analysisTimeout?: number;
  /** 最大轮询次数，默认30 */
  maxPollRetries?: number;
  /** 轮询间隔时间（毫秒），默认2000 */
  pollInterval?: number;
}

/**
 * 系统配置接口
 * 
 * 验证需求: 1.4 - 持久化保存配置信息
 */
export interface Config {
  /** 源目录路径 */
  sourceDir: string;
  /** 归集人列表 */
  collectors: string[];
  /** 公司列表 */
  companies: string[];
  /** LLM配置 */
  llm?: LLMConfig;
  /** 服务器端口 */
  port?: number;
}

/**
 * 发票信息接口
 * 
 * 验证需求: 2.2 - 识别每个发票文件的基本信息
 * 验证需求: 6.1 - 解析PDF内容提取发票金额
 * 验证需求: 6.2 - 解析PDF内容提取发票抬头公司
 * 验证需求: 6.3 - 解析PDF内容提取发票分类信息
 */
export interface Invoice {
  /** 文件路径 */
  filePath: string;
  /** 文件名 */
  fileName: string;
  /** 发票号码 */
  invoiceNumber: string;
  /** 金额 */
  amount: number;
  /** 公司名称 */
  company: string;
  /** 分类 */
  category: string;
  /** 分配的归集人 */
  collector: string;
  /** 解析是否成功 */
  parseSuccess: boolean;
  /** 错误信息（如果有） */
  errorMessage?: string;
  /** 文件移动后的路径 */
  movedFilePath?: string;
}

/**
 * 归集人统计信息接口
 * 
 * 验证需求: 7.1 - 计算其分配到的发票总金额
 * 验证需求: 7.2 - 按分类统计各项分类的金额总和
 * 验证需求: 7.3 - 统计分配到的发票数量
 */
export interface CollectorStats {
  /** 归集人名称 */
  collectorName: string;
  /** 公司名称（取第一张发票的公司） */
  companyName: string;
  /** 发票数量 */
  invoiceCount: number;
  /** 总金额 */
  totalAmount: number;
  /** 各分类金额 */
  categoryAmounts: Record<string, number>;
  /** 各分类发票数量 */
  categoryCounts?: Record<string, number>;
  /** 报销单编号 (fapiao-YYYYMMDD-NNNN) */
  reportNumber?: string;
  /** 发票明细列表 */
  invoices: Array<{
    invoiceNumber: string;
    fileName: string;
    company: string;
    category: string;
    amount: number;
    movedFilePath?: string;
  }>;
}

/**
 * 处理结果接口
 */
export interface ProcessResult {
  /** 是否成功 */
  success: boolean;
  /** 总文件数 */
  totalFiles: number;
  /** 成功处理数 */
  successCount: number;
  /** 失败数 */
  errorCount: number;
  /** 发票号码未知数 */
  unknownInvoiceCount: number;
  /** 历史重复数 */
  historyDuplicateCount: number;
  /** 本次重复数 */
  currentDuplicateCount: number;
  /** 统计信息 */
  statistics: CollectorStats[];
  /** 错误列表 */
  errors: string[];
  /** 处理的发票列表 */
  processedInvoices?: Array<{
    invoiceNumber: string;
    fileName: string;
    company: string;
    category: string;
    amount: number;
    collector: string;
  }>;
}

/**
 * 验证结果接口
 */
export interface ValidationResult {
  /** 是否有效 */
  isValid: boolean;
  /** 错误信息列表 */
  errors: string[];
}
