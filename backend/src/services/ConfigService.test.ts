import * as fs from 'fs';
import * as path from 'path';
import { ConfigService } from './ConfigService';
import { Config } from '../types';

describe('ConfigService', () => {
  let configService: ConfigService;
  let testConfigDir: string;
  let testConfigPath: string;

  beforeEach(() => {
    // 使用临时测试目录
    testConfigDir = path.join(process.cwd(), 'test-config-temp');
    testConfigPath = path.join(testConfigDir, 'config.json');

    // 清理测试目录
    if (fs.existsSync(testConfigDir)) {
      fs.rmSync(testConfigDir, { recursive: true, force: true });
    }

    configService = new ConfigService(testConfigDir);
  });

  afterEach(() => {
    // 清理测试目录
    if (fs.existsSync(testConfigDir)) {
      fs.rmSync(testConfigDir, { recursive: true, force: true });
    }
  });

  describe('loadConfig', () => {
    it('should return default config when file does not exist', () => {
      const config = configService.loadConfig();

      expect(config).toEqual({
        sourceDir: '',
        collectors: [],
        companies: [],
        port: 8765,
      });
    });

    it('should load config from existing file', () => {
      // 准备测试数据
      const testConfig: Config = {
        sourceDir: '/test/invoices',
        collectors: ['张三', '李四'],
        companies: ['公司A', '公司B'],
      };

      // 创建配置文件
      fs.mkdirSync(testConfigDir, { recursive: true });
      fs.writeFileSync(testConfigPath, JSON.stringify(testConfig), 'utf-8');

      // 加载配置
      const config = configService.loadConfig();

      expect(config).toEqual({
        ...testConfig,
        port: 8765,
      });
    });

    it('should return default config when file is corrupted', () => {
      // 创建损坏的配置文件
      fs.mkdirSync(testConfigDir, { recursive: true });
      fs.writeFileSync(testConfigPath, 'invalid json', 'utf-8');

      // 加载配置应返回默认值
      const config = configService.loadConfig();

      expect(config).toEqual({
        sourceDir: '',
        collectors: [],
        companies: [],
        port: 8765,
      });
    });
  });

  describe('saveConfig', () => {
    it('should save config to file successfully', () => {
      const testConfig: Config = {
        sourceDir: '/test/invoices',
        collectors: ['张三', '李四'],
        companies: ['公司A', '公司B'],
      };

      const result = configService.saveConfig(testConfig);

      expect(result).toBe(true);
      expect(fs.existsSync(testConfigPath)).toBe(true);

      // 验证文件内容
      const savedData = fs.readFileSync(testConfigPath, 'utf-8');
      const savedConfig = JSON.parse(savedData);
      expect(savedConfig).toEqual(testConfig);
    });

    it('should create config directory if it does not exist', () => {
      const testConfig: Config = {
        sourceDir: '/test/invoices',
        collectors: ['张三'],
        companies: ['公司A'],
      };

      // 确保目录不存在
      expect(fs.existsSync(testConfigDir)).toBe(false);

      const result = configService.saveConfig(testConfig);

      expect(result).toBe(true);
      expect(fs.existsSync(testConfigDir)).toBe(true);
      expect(fs.existsSync(testConfigPath)).toBe(true);
    });

    it('should overwrite existing config file', () => {
      const initialConfig: Config = {
        sourceDir: '/old/path',
        collectors: ['旧归集人'],
        companies: ['旧公司'],
      };

      const newConfig: Config = {
        sourceDir: '/new/path',
        collectors: ['新归集人'],
        companies: ['新公司'],
      };

      // 保存初始配置
      configService.saveConfig(initialConfig);

      // 保存新配置
      const result = configService.saveConfig(newConfig);

      expect(result).toBe(true);

      // 验证新配置已保存
      const savedData = fs.readFileSync(testConfigPath, 'utf-8');
      const savedConfig = JSON.parse(savedData);
      expect(savedConfig).toEqual(newConfig);
    });
  });

  describe('validateConfig', () => {
    it('should validate a complete config as valid', () => {
      const validConfig: Config = {
        sourceDir: '/test/invoices',
        collectors: ['张三', '李四'],
        companies: ['公司A', '公司B'],
        port: 8765,
      };

      const result = configService.validateConfig(validConfig);

      expect(result.isValid).toBe(true);
      expect(result.errors).toEqual([]);
    });

    it('should reject config with empty sourceDir', () => {
      const invalidConfig: Config = {
        sourceDir: '',
        collectors: ['张三'],
        companies: ['公司A'],
      };

      const result = configService.validateConfig(invalidConfig);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('源目录路径不能为空');
    });

    it('should reject config with empty collectors array', () => {
      const invalidConfig: Config = {
        sourceDir: '/test/invoices',
        collectors: [],
        companies: ['公司A'],
      };

      const result = configService.validateConfig(invalidConfig);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('归集人列表不能为空');
    });

    it('should reject config with empty companies array', () => {
      const invalidConfig: Config = {
        sourceDir: '/test/invoices',
        collectors: ['张三'],
        companies: [],
      };

      const result = configService.validateConfig(invalidConfig);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('公司列表不能为空');
    });

    it('should reject config with empty string in collectors', () => {
      const invalidConfig: Config = {
        sourceDir: '/test/invoices',
        collectors: ['张三', '', '李四'],
        companies: ['公司A'],
      };

      const result = configService.validateConfig(invalidConfig);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('归集人名称不能为空');
    });

    it('should reject config with empty string in companies', () => {
      const invalidConfig: Config = {
        sourceDir: '/test/invoices',
        collectors: ['张三'],
        companies: ['公司A', '', '公司B'],
      };

      const result = configService.validateConfig(invalidConfig);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('公司名称不能为空');
    });

    it('should return multiple errors for multiple issues', () => {
      const invalidConfig: Config = {
        sourceDir: '',
        collectors: [],
        companies: [],
      };

      const result = configService.validateConfig(invalidConfig);

      expect(result.isValid).toBe(false);
      expect(result.errors.length).toBe(3);
      expect(result.errors).toContain('源目录路径不能为空');
      expect(result.errors).toContain('归集人列表不能为空');
      expect(result.errors).toContain('公司列表不能为空');
    });

    it('should reject invalid server port', () => {
      const invalidConfig: Config = {
        sourceDir: '/test/invoices',
        collectors: ['张三'],
        companies: ['公司A'],
        port: 999,
      };

      const result = configService.validateConfig(invalidConfig);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('服务器端口必须在1000到65535之间');
    });
  });

  describe('getConfigFilePath', () => {
    it('should return the correct config file path', () => {
      const expectedPath = path.join(testConfigDir, 'config.json');
      const actualPath = configService.getConfigFilePath();

      expect(actualPath).toBe(expectedPath);
    });
  });
});
