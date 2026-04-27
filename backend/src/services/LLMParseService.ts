import * as fs from 'fs';
import axios from 'axios';
import FormData from 'form-data';
import { Invoice, LLMConfig } from '../types';
import { ConfigService } from './ConfigService';
import { normalizeCategory } from '../utils/normalizeCategory';

/**
 * LLM PDF解析服务
 * 使用智谱AI文件解析API识别发票信息
 */
export class LLMParseService {
  private config: LLMConfig | null;
  private configService: ConfigService;

  constructor() {
    this.configService = new ConfigService();
    this.config = this.loadLLMConfig();

    if (!this.config) {
      console.warn('LLM解析服务未启用: 未配置LLM参数');
    }
  }

  /**
   * 从配置文件加载LLM配置
   */
  private loadLLMConfig(): LLMConfig | null {
    try {
      const systemConfig = this.configService.loadConfig();
      
      // 优先使用配置文件中的LLM配置
      if (systemConfig.llm && systemConfig.llm.apiKey) {
        return systemConfig.llm;
      }

      // 回退到环境变量（向后兼容）
      const envApiKey = process.env.ZHIPU_API_KEY;
      if (envApiKey) {
        return {
          provider: 'zhipu',
          apiKey: envApiKey,
          baseUrl: process.env.ZHIPU_API_URL || 'https://open.bigmodel.cn/api/paas/v4',
          model: process.env.ZHIPU_MODEL || 'glm-4v-plus'
        };
      }

      return null;
    } catch (error) {
      console.error('加载LLM配置失败:', error);
      return null;
    }
  }

  /**
   * 检查LLM服务是否可用
   */
  isEnabled(): boolean {
    return this.config !== null && !!this.config.apiKey;
  }

  /**
   * 使用LLM解析发票PDF
   * 
   * @param pdfPath - PDF文件路径
   * @returns 发票信息（不包含collector字段）
   */
  async parseInvoice(pdfPath: string): Promise<Omit<Invoice, 'collector'>> {
    const fileName = pdfPath.split('/').pop() || pdfPath.split('\\').pop() || '';

    if (!this.config) {
      throw new Error('LLM解析服务未启用');
    }

    try {
      // 步骤1: 创建文件解析任务
      const taskId = await this.createParseTask(pdfPath);

      // 步骤2: 轮询获取解析结果
      const pdfText = await this.getParseResult(taskId);

      // 步骤3: 使用GLM模型分析文本并提取发票信息
      const result = await this.extractInvoiceInfo(pdfText);

      return {
        filePath: pdfPath,
        fileName,
        invoiceNumber: result.invoiceNumber,
        amount: result.amount,
        company: result.company,
        category: normalizeCategory(result.category),
        parseSuccess: true
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      console.error(`LLM解析PDF失败 ${pdfPath}:`, errorMessage);

      return {
        filePath: pdfPath,
        fileName,
        invoiceNumber: '未知',
        amount: 0,
        company: '未知',
        category: '未分类',
        parseSuccess: false,
        errorMessage
      };
    }
  }

  /**
   * 创建文件解析任务（使用lite服务）
   */
  private async createParseTask(pdfPath: string): Promise<string> {
    if (!this.config) {
      throw new Error('LLM配置未初始化');
    }

    try {
      // 创建FormData
      const formData = new FormData();
      formData.append('file', fs.createReadStream(pdfPath));
      formData.append('tool_type', 'lite');
      formData.append('file_type', 'PDF');

      // 调用文件解析创建API
      console.log('创建文件解析任务:', `${this.config.baseUrl}/files/parser/create`);
      const response = await axios.post(
        `${this.config.baseUrl}/files/parser/create`,
        formData,
        {
          headers: {
            'Authorization': `Bearer ${this.config.apiKey}`,
            ...formData.getHeaders()
          },
          timeout: this.config.createTaskTimeout || 60000
        }
      );

      console.log('创建任务响应:', JSON.stringify(response.data, null, 2));

      // 检查是否有task_id（API返回格式：{"message": "任务创建成功", "task_id": "xxx"}）
      if (!response.data.task_id) {
        throw new Error(`创建解析任务失败: ${response.data.message || '未知错误'}`);
      }

      const taskId = response.data.task_id;
      console.log('任务创建成功，task_id:', taskId);
      return taskId;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const errorMsg = error.response?.data?.error?.message || error.message;
        throw new Error(`创建解析任务失败: ${errorMsg}`);
      }
      throw error;
    }
  }

  /**
   * 轮询获取解析结果
   */
  private async getParseResult(taskId: string): Promise<string> {
    if (!this.config) {
      throw new Error('LLM配置未初始化');
    }

    const maxRetries = this.config.maxPollRetries || 30; // 最多轮询次数，默认30次
    const interval = this.config.pollInterval || 2000; // 每次间隔，默认2秒
    const timeout = this.config.pollResultTimeout || 30000; // 超时时间，默认30秒

    for (let i = 0; i < maxRetries; i++) {
      try {
        console.log(`轮询解析结果 (${i + 1}/${maxRetries})...`);
        
        const response = await axios.get(
          `${this.config.baseUrl}/files/parser/result/${taskId}/text`,
          {
            headers: {
              'Authorization': `Bearer ${this.config.apiKey}`
            },
            timeout
          }
        );

        console.log('解析结果响应:', JSON.stringify(response.data, null, 2));

        const status = response.data.status;

        if (status === 'succeeded') {
          const content = response.data.content || '';
          console.log('解析成功，文本长度:', content.length);
          console.log('文本前500字符:', content.substring(0, 500));
          return content;
        } else if (status === 'processing') {
          console.log(`解析进行中，等待${interval / 1000}秒后重试...`);
          await new Promise(resolve => setTimeout(resolve, interval));
        } else if (status === 'failed') {
          throw new Error(`文件解析失败: ${response.data.message || '未知错误'}`);
        } else {
          throw new Error(`未知的解析状态: ${status}`);
        }
      } catch (error) {
        if (axios.isAxiosError(error)) {
          const errorMsg = error.response?.data?.error?.message || error.message;
          throw new Error(`获取解析结果失败: ${errorMsg}`);
        }
        throw error;
      }
    }

    throw new Error('解析超时，请稍后重试');
  }

  /**
   * 使用GLM模型从文本中提取发票信息
   */
  private async extractInvoiceInfo(text: string): Promise<{
    invoiceNumber: string;
    amount: number;
    company: string;
    category: string;
  }> {
    if (!this.config) {
      throw new Error('LLM配置未初始化');
    }

    const prompt = `你是一个专业的发票信息提取助手。请从以下发票文本中提取关键信息。

发票文本：
${text.substring(0, 2000)}

请严格按照以下JSON格式返回，不要添加任何其他文字：
{
  "invoiceNumber": "发票号码",
  "amount": 数字,
  "company": "公司名称",
  "category": "类别"
}

提取规则：
1. invoiceNumber: 
   - 必须提取"发票号码"字段，不要提取"发票代码"
   - 发票号码通常是20位数字或8位数字
   - 优先级：如果有20位数字的编号，优先选择；其次选择8位数字的编号
   - 不要提取"发票代码"（通常是10-12位）、"校验码"、"验证码"、"机器编号"等
   - 常见标识：发票号码、Invoice No、No.、号码
   - 如果找不到20位或8位的编号，再根据上下文判断
   - 如果找不到明确的发票号码，返回"未知"
2. amount: 提取"价税合计"的数字，如果没有就用"合计金额"或"总金额"或"Total"，只返回数字，不要货币符号
3. company: 
   - 必须提取"购买方"的公司名称，不要提取"销售方"
   - 常见标识：购买方、买方、Buyer、购货单位、客户名称
   - 购买方通常在发票上方或左侧区域
   - 如果找不到明确的购买方，返回"未知"
4. category: 根据发票项目内容归类到以下固定类别之一：
   - "餐饮服务": 餐饮、食品、外卖、聚餐等
   - "交通服务": 出租车、网约车、公交、地铁、加油、过路费、停车费等
   - "差旅服务": 机票、火车票、酒店、住宿等
   - "技术服务": 技术开发、技术服务、软件开发、信息系统、信息技术等
   - "咨询服务": 法律咨询、管理咨询、财务咨询、审计等
   - "广告服务": 广告、推广、宣传、营销等
   - "办公费用": 办公用品、耗材、文具、打印、快递等
   - "租赁服务": 房屋租赁、设备租赁、场地租赁等
   - "维修服务": 设备维修、车辆维修、IT运维等
   - "会议服务": 会议费、培训费、场地费等
   - "通讯服务": 通信费、网络费、电话费等
   - "金融服务": 银行手续费、利息、保险等
   - "其他服务": 不属于以上类别的
   请根据发票项目名称判断归属哪个类别，只返回类别名称，不要返回原始项目名称

如果某个字段找不到，使用以下默认值：
- invoiceNumber找不到时返回: "未知"
- amount找不到时返回: 0
- company找不到时返回: "未知"
- category找不到时返回: "未分类"`;

    try {
      console.log('调用GLM API:', `${this.config.baseUrl}/chat/completions`);
      console.log('使用模型:', this.config.model);
      console.log('文本长度:', text.length);
      
      const response = await axios.post(
        `${this.config.baseUrl}/chat/completions`,
        {
          model: this.config.model,
          messages: [
            {
              role: 'user',
              content: prompt
            }
          ],
          temperature: 0.1,
          max_tokens: 500
        },
        {
          headers: {
            'Authorization': `Bearer ${this.config.apiKey}`,
            'Content-Type': 'application/json'
          },
          timeout: this.config.analysisTimeout || 30000
        }
      );

      // 添加详细日志
      console.log('GLM完整响应:', JSON.stringify(response.data, null, 2));
      
      // 检查响应结构
      if (!response.data.choices || !response.data.choices[0]) {
        throw new Error('GLM返回格式错误: 缺少choices字段');
      }
      
      if (!response.data.choices[0].message) {
        throw new Error('GLM返回格式错误: 缺少message字段');
      }
      
      const content = response.data.choices[0].message.content;
      console.log('GLM返回内容:', content);
      
      // 尝试提取JSON
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        console.error('无法从返回内容中提取JSON:', content);
        throw new Error('LLM返回格式错误，未找到JSON');
      }

      const result = JSON.parse(jsonMatch[0]);

      return {
        invoiceNumber: result.invoiceNumber || '未知',
        amount: parseFloat(result.amount) || 0,
        company: result.company || '未知',
        category: result.category || '未分类'
      };
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const errorMsg = error.response?.data?.error?.message || error.message;
        console.error('GLM API错误详情:', error.response?.data);
        throw new Error(`GLM API调用失败: ${errorMsg}`);
      }
      throw error;
    }
  }
}
