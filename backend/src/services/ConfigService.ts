import * as fs from 'fs';
import * as path from 'path';
import { Config, ValidationResult } from '../types';

/**
 * 配置服务
 * 负责配置信息的读取、保存和验证
 *
 * 验证需求: 1.1 - 允许配置一个本地发票源目录路径
 * 验证需求: 1.2 - 允许配置一个或多个归集人名称
 * 验证需求: 1.3 - 允许配置一个或多个公司名称
 * 验证需求: 1.4 - 持久化保存配置信息
 */
export class ConfigService {
  private configFilePath: string;

  /**
   * 构造函数
   * @param configDir 配置文件目录，默认为项目根目录下的 config 文件夹
   */
  constructor(configDir?: string) {
    const defaultConfigDir = path.join(process.cwd(), 'config');
    this.configFilePath = path.join(configDir || defaultConfigDir, 'config.json');
  }

  /**
   * 加载配置信息
   * 验证需求: 1.4 - 持久化保存配置信息（读取）
   *
   * @returns 配置对象，如果文件不存在则返回默认配置
   */
  loadConfig(): Config {
    try {
      // 确保配置目录存在
      const configDir = path.dirname(this.configFilePath);
      if (!fs.existsSync(configDir)) {
        fs.mkdirSync(configDir, { recursive: true });
      }

      // 如果配置文件不存在，返回默认配置
      if (!fs.existsSync(this.configFilePath)) {
        return this.getDefaultConfig();
      }

      // 读取并解析配置文件
      const configData = fs.readFileSync(this.configFilePath, 'utf-8');
      const config = {
        ...this.getDefaultConfig(),
        ...(JSON.parse(configData) as Config),
      };

      return config;
    } catch (error) {
      console.error('加载配置失败:', error);
      // 如果读取失败，返回默认配置
      return this.getDefaultConfig();
    }
  }

  /**
   * 保存配置信息
   * 验证需求: 1.4 - 持久化保存配置信息（写入）
   *
   * @param config 要保存的配置对象
   * @returns 是否保存成功
   */
  saveConfig(config: Config): boolean {
    try {
      // 确保配置目录存在
      const configDir = path.dirname(this.configFilePath);
      if (!fs.existsSync(configDir)) {
        fs.mkdirSync(configDir, { recursive: true });
      }

      // 将配置对象序列化为JSON并写入文件
      const configData = JSON.stringify(config, null, 2);
      fs.writeFileSync(this.configFilePath, configData, 'utf-8');

      return true;
    } catch (error) {
      console.error('保存配置失败:', error);
      return false;
    }
  }

  /**
   * 验证配置完整性
   * 验证需求: 8.1 - 如果配置信息不完整，则提示用户补全配置
   *
   * @param config 要验证的配置对象
   * @returns 验证结果
   */
  validateConfig(config: Config): ValidationResult {
    const errors: string[] = [];

    // 验证源目录路径
    if (!config.sourceDir || config.sourceDir.trim() === '') {
      errors.push('源目录路径不能为空');
    }

    // 验证归集人列表
    if (!config.collectors || config.collectors.length === 0) {
      errors.push('归集人列表不能为空');
    } else {
      // 检查是否有空字符串
      const emptyCollectors = config.collectors.filter((c) => !c || c.trim() === '');
      if (emptyCollectors.length > 0) {
        errors.push('归集人名称不能为空');
      }
    }

    // 验证公司列表
    if (!config.companies || config.companies.length === 0) {
      errors.push('公司列表不能为空');
    } else {
      // 检查是否有空字符串
      const emptyCompanies = config.companies.filter((c) => !c || c.trim() === '');
      if (emptyCompanies.length > 0) {
        errors.push('公司名称不能为空');
      }
    }

    if (config.port !== undefined) {
      if (!Number.isInteger(config.port) || config.port < 1000 || config.port > 65535) {
        errors.push('服务器端口必须在1000到65535之间');
      }
    }

    // 验证LLM配置（可选）
    if (config.llm) {
      if (!config.llm.provider || config.llm.provider.trim() === '') {
        errors.push('LLM服务商不能为空');
      }
      if (!config.llm.apiKey || config.llm.apiKey.trim() === '') {
        errors.push('LLM API Key不能为空');
      }
      if (!config.llm.baseUrl || config.llm.baseUrl.trim() === '') {
        errors.push('LLM Base URL不能为空');
      }
      if (!config.llm.model || config.llm.model.trim() === '') {
        errors.push('LLM模型名称不能为空');
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * 获取配置文件路径
   * @returns 配置文件的完整路径
   */
  getConfigFilePath(): string {
    return this.configFilePath;
  }

  /**
   * 获取默认配置
   * @returns 默认配置对象
   */
  private getDefaultConfig(): Config {
    return {
      sourceDir: '',
      collectors: [],
      companies: [],
      port: 8765,
    };
  }
}
