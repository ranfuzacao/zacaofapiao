import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ScanService } from './ScanService';
import { ConfigService } from './ConfigService';
import { ParseService } from './ParseService';
import { AllocService } from './AllocService';
import { FileService } from './FileService';
import { StatService } from './StatService';
import { Config, Invoice, ProcessResult } from '../types';
import * as fs from 'fs/promises';

// Mock fs module
vi.mock('fs/promises');

describe('ScanService', () => {
  let scanService: ScanService;
  let mockConfigService: ConfigService;
  let mockParseService: ParseService;
  let mockAllocService: AllocService;
  let mockFileService: FileService;
  let mockStatService: StatService;

  beforeEach(() => {
    // Create mock services
    mockConfigService = new ConfigService();
    mockParseService = new ParseService();
    mockAllocService = new AllocService();
    mockFileService = new FileService();
    mockStatService = new StatService();

    // Create ScanService with mocked dependencies
    scanService = new ScanService(
      mockConfigService,
      mockParseService,
      mockAllocService,
      mockFileService,
      mockStatService
    );

    // Clear all mocks
    vi.clearAllMocks();
  });

  describe('getPdfFiles', () => {
    it('应该返回目录中的所有PDF文件', async () => {
      // Mock directory exists and is a directory
      vi.mocked(fs.stat).mockResolvedValue({
        isDirectory: () => true
      } as any);

      // Mock readdir to return files
      vi.mocked(fs.readdir).mockResolvedValue([
        'invoice1.pdf',
        'invoice2.PDF',
        'document.txt',
        'invoice3.pdf'
      ] as any);

      const result = await scanService.getPdfFiles('/test/dir');

      expect(result).toHaveLength(3);
      expect(result).toContain('/test/dir/invoice1.pdf');
      expect(result).toContain('/test/dir/invoice2.PDF');
      expect(result).toContain('/test/dir/invoice3.pdf');
      expect(result).not.toContain('/test/dir/document.txt');
    });

    it('应该在目录不存在时抛出错误', async () => {
      // Mock directory does not exist
      const error: any = new Error('ENOENT');
      error.code = 'ENOENT';
      vi.mocked(fs.stat).mockRejectedValue(error);

      await expect(scanService.getPdfFiles('/nonexistent')).rejects.toThrow('源目录不存在');
    });

    it('应该在无法访问目录时抛出错误', async () => {
      // Mock access denied
      const error: any = new Error('EACCES');
      error.code = 'EACCES';
      vi.mocked(fs.stat).mockRejectedValue(error);

      await expect(scanService.getPdfFiles('/forbidden')).rejects.toThrow('无法访问源目录');
    });

    it('应该在路径不是目录时抛出错误', async () => {
      // Mock path is a file, not a directory
      vi.mocked(fs.stat).mockResolvedValue({
        isDirectory: () => false
      } as any);

      await expect(scanService.getPdfFiles('/test/file.pdf')).rejects.toThrow('路径不是目录');
    });

    it('应该返回空数组当目录中没有PDF文件时', async () => {
      vi.mocked(fs.stat).mockResolvedValue({
        isDirectory: () => true
      } as any);

      vi.mocked(fs.readdir).mockResolvedValue([
        'document.txt',
        'image.jpg'
      ] as any);

      const result = await scanService.getPdfFiles('/test/dir');

      expect(result).toHaveLength(0);
    });
  });

  describe('scanAndProcess', () => {
    it('应该在配置无效时返回错误', async () => {
      // Mock invalid config
      vi.spyOn(mockConfigService, 'loadConfig').mockReturnValue({
        sourceDir: '',
        collectors: [],
        companies: []
      });

      vi.spyOn(mockConfigService, 'validateConfig').mockReturnValue({
        isValid: false,
        errors: ['源目录路径不能为空', '归集人列表不能为空']
      });

      const result = await scanService.scanAndProcess();

      expect(result.success).toBe(false);
      expect(result.errors).toContain('源目录路径不能为空');
      expect(result.errors).toContain('归集人列表不能为空');
    });

    it('应该在源目录不存在时返回错误', async () => {
      // Mock valid config
      const config: Config = {
        sourceDir: '/test/invoices',
        collectors: ['张三', '李四'],
        companies: ['公司A', '公司B']
      };

      vi.spyOn(mockConfigService, 'loadConfig').mockReturnValue(config);
      vi.spyOn(mockConfigService, 'validateConfig').mockReturnValue({
        isValid: true,
        errors: []
      });

      // Mock directory does not exist
      const error: any = new Error('ENOENT');
      error.code = 'ENOENT';
      vi.mocked(fs.stat).mockRejectedValue(error);

      const result = await scanService.scanAndProcess();

      expect(result.success).toBe(false);
      expect(result.errors[0]).toContain('源目录不存在');
    });

    it('应该在没有PDF文件时返回成功但无文件的结果', async () => {
      // Mock valid config
      const config: Config = {
        sourceDir: '/test/invoices',
        collectors: ['张三', '李四'],
        companies: ['公司A', '公司B']
      };

      vi.spyOn(mockConfigService, 'loadConfig').mockReturnValue(config);
      vi.spyOn(mockConfigService, 'validateConfig').mockReturnValue({
        isValid: true,
        errors: []
      });

      // Mock empty directory
      vi.mocked(fs.stat).mockResolvedValue({
        isDirectory: () => true
      } as any);
      vi.mocked(fs.readdir).mockResolvedValue([] as any);

      const result = await scanService.scanAndProcess();

      expect(result.success).toBe(true);
      expect(result.totalFiles).toBe(0);
      expect(result.successCount).toBe(0);
      expect(result.errorCount).toBe(0);
    });

    it('应该成功处理完整的扫描流程', async () => {
      // Mock valid config
      const config: Config = {
        sourceDir: '/test/invoices',
        collectors: ['张三', '李四'],
        companies: ['公司A', '公司B']
      };

      vi.spyOn(mockConfigService, 'loadConfig').mockReturnValue(config);
      vi.spyOn(mockConfigService, 'validateConfig').mockReturnValue({
        isValid: true,
        errors: []
      });

      // Mock PDF files
      vi.mocked(fs.stat).mockResolvedValue({
        isDirectory: () => true
      } as any);
      vi.mocked(fs.readdir).mockResolvedValue([
        'invoice1.pdf',
        'invoice2.pdf'
      ] as any);

      // Mock parse service
      const mockInvoice1: Omit<Invoice, 'collector'> = {
        filePath: '/test/invoices/invoice1.pdf',
        fileName: 'invoice1.pdf',
        amount: 1000,
        company: '公司A',
        category: '办公用品',
        parseSuccess: true
      };

      const mockInvoice2: Omit<Invoice, 'collector'> = {
        filePath: '/test/invoices/invoice2.pdf',
        fileName: 'invoice2.pdf',
        amount: 2000,
        company: '公司B',
        category: '差旅费',
        parseSuccess: true
      };

      vi.spyOn(mockParseService, 'parseInvoice')
        .mockResolvedValueOnce(mockInvoice1)
        .mockResolvedValueOnce(mockInvoice2);

      // Mock allocation
      const mockAllocation = {
        '张三': [{ ...mockInvoice1, collector: '张三' }],
        '李四': [{ ...mockInvoice2, collector: '李四' }]
      };

      vi.spyOn(mockAllocService, 'allocateInvoices').mockReturnValue(mockAllocation);

      // Mock file service
      vi.spyOn(mockFileService, 'createDirectoryStructure').mockResolvedValue(true);
      vi.spyOn(mockFileService, 'moveInvoice').mockResolvedValue(true);

      // Mock stat service
      vi.spyOn(mockStatService, 'generateStatistics').mockReturnValue([
        {
          collectorName: '张三',
          invoiceCount: 1,
          totalAmount: 1000,
          categoryAmounts: { '办公用品': 1000 }
        },
        {
          collectorName: '李四',
          invoiceCount: 1,
          totalAmount: 2000,
          categoryAmounts: { '差旅费': 2000 }
        }
      ]);

      const result = await scanService.scanAndProcess();

      expect(result.success).toBe(true);
      expect(result.totalFiles).toBe(2);
      expect(result.successCount).toBe(2);
      expect(result.errorCount).toBe(0);
      expect(result.statistics).toHaveLength(2);
    });

    it('应该在部分文件解析失败时继续处理其他文件', async () => {
      // Mock valid config
      const config: Config = {
        sourceDir: '/test/invoices',
        collectors: ['张三'],
        companies: ['公司A']
      };

      vi.spyOn(mockConfigService, 'loadConfig').mockReturnValue(config);
      vi.spyOn(mockConfigService, 'validateConfig').mockReturnValue({
        isValid: true,
        errors: []
      });

      // Mock PDF files
      vi.mocked(fs.stat).mockResolvedValue({
        isDirectory: () => true
      } as any);
      vi.mocked(fs.readdir).mockResolvedValue([
        'invoice1.pdf',
        'invoice2.pdf'
      ] as any);

      // Mock parse service - one success, one failure
      const mockInvoice1: Omit<Invoice, 'collector'> = {
        filePath: '/test/invoices/invoice1.pdf',
        fileName: 'invoice1.pdf',
        amount: 1000,
        company: '公司A',
        category: '办公用品',
        parseSuccess: true
      };

      const mockInvoice2: Omit<Invoice, 'collector'> = {
        filePath: '/test/invoices/invoice2.pdf',
        fileName: 'invoice2.pdf',
        amount: 0,
        company: '未知',
        category: '未分类',
        parseSuccess: false,
        errorMessage: 'PDF格式错误'
      };

      vi.spyOn(mockParseService, 'parseInvoice')
        .mockResolvedValueOnce(mockInvoice1)
        .mockResolvedValueOnce(mockInvoice2);

      // Mock allocation
      const mockAllocation = {
        '张三': [
          { ...mockInvoice1, collector: '张三' },
          { ...mockInvoice2, collector: '张三' }
        ]
      };

      vi.spyOn(mockAllocService, 'allocateInvoices').mockReturnValue(mockAllocation);

      // Mock file service
      vi.spyOn(mockFileService, 'createDirectoryStructure').mockResolvedValue(true);
      vi.spyOn(mockFileService, 'moveInvoice').mockResolvedValue(true);

      // Mock stat service
      vi.spyOn(mockStatService, 'generateStatistics').mockReturnValue([
        {
          collectorName: '张三',
          invoiceCount: 2,
          totalAmount: 1000,
          categoryAmounts: { '办公用品': 1000, '未分类': 0 }
        }
      ]);

      const result = await scanService.scanAndProcess();

      expect(result.totalFiles).toBe(2);
      expect(result.successCount).toBe(2); // Both files moved successfully
      expect(result.errorCount).toBe(1); // One parse error
      expect(result.errors).toContain('解析失败: invoice2.pdf - PDF格式错误');
    });

    it('应该在目录创建失败时返回错误', async () => {
      // Mock valid config
      const config: Config = {
        sourceDir: '/test/invoices',
        collectors: ['张三'],
        companies: ['公司A']
      };

      vi.spyOn(mockConfigService, 'loadConfig').mockReturnValue(config);
      vi.spyOn(mockConfigService, 'validateConfig').mockReturnValue({
        isValid: true,
        errors: []
      });

      // Mock PDF files
      vi.mocked(fs.stat).mockResolvedValue({
        isDirectory: () => true
      } as any);
      vi.mocked(fs.readdir).mockResolvedValue(['invoice1.pdf'] as any);

      // Mock parse service
      vi.spyOn(mockParseService, 'parseInvoice').mockResolvedValue({
        filePath: '/test/invoices/invoice1.pdf',
        fileName: 'invoice1.pdf',
        amount: 1000,
        company: '公司A',
        category: '办公用品',
        parseSuccess: true
      });

      // Mock allocation
      vi.spyOn(mockAllocService, 'allocateInvoices').mockReturnValue({
        '张三': [{
          filePath: '/test/invoices/invoice1.pdf',
          fileName: 'invoice1.pdf',
          amount: 1000,
          company: '公司A',
          category: '办公用品',
          collector: '张三',
          parseSuccess: true
        }]
      });

      // Mock directory creation failure
      vi.spyOn(mockFileService, 'createDirectoryStructure').mockResolvedValue(false);

      const result = await scanService.scanAndProcess();

      expect(result.success).toBe(false);
      expect(result.errors).toContain('创建目录结构失败');
    });
  });
});
