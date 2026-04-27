import { StatService } from './StatService';
import { Invoice, CollectorStats } from '../types';

describe('StatService', () => {
  let statService: StatService;

  beforeEach(() => {
    statService = new StatService();
  });

  describe('generateStatistics', () => {
    it('should generate statistics for multiple collectors', () => {
      const allocation: Record<string, Invoice[]> = {
        '张三': [
          {
            filePath: '/path/invoice1.pdf',
            fileName: 'invoice1.pdf',
            amount: 1000,
            company: '公司A',
            category: '办公用品',
            collector: '张三',
            parseSuccess: true
          },
          {
            filePath: '/path/invoice2.pdf',
            fileName: 'invoice2.pdf',
            amount: 2000,
            company: '公司B',
            category: '差旅费',
            collector: '张三',
            parseSuccess: true
          }
        ],
        '李四': [
          {
            filePath: '/path/invoice3.pdf',
            fileName: 'invoice3.pdf',
            amount: 1500,
            company: '公司A',
            category: '办公用品',
            collector: '李四',
            parseSuccess: true
          }
        ]
      };

      const statistics = statService.generateStatistics(allocation);

      expect(statistics).toHaveLength(2);
      
      const zhangSanStats = statistics.find(s => s.collectorName === '张三');
      expect(zhangSanStats).toBeDefined();
      expect(zhangSanStats?.invoiceCount).toBe(2);
      expect(zhangSanStats?.totalAmount).toBe(3000);
      expect(zhangSanStats?.categoryAmounts).toEqual({
        '办公用品': 1000,
        '差旅费': 2000
      });

      const liSiStats = statistics.find(s => s.collectorName === '李四');
      expect(liSiStats).toBeDefined();
      expect(liSiStats?.invoiceCount).toBe(1);
      expect(liSiStats?.totalAmount).toBe(1500);
      expect(liSiStats?.categoryAmounts).toEqual({
        '办公用品': 1500
      });
    });

    it('should handle empty allocation', () => {
      const allocation: Record<string, Invoice[]> = {};

      const statistics = statService.generateStatistics(allocation);

      expect(statistics).toHaveLength(0);
    });

    it('should handle collectors with no invoices', () => {
      const allocation: Record<string, Invoice[]> = {
        '张三': [],
        '李四': []
      };

      const statistics = statService.generateStatistics(allocation);

      expect(statistics).toHaveLength(2);
      
      statistics.forEach(stats => {
        expect(stats.invoiceCount).toBe(0);
        expect(stats.totalAmount).toBe(0);
        expect(stats.categoryAmounts).toEqual({});
      });
    });
  });

  describe('calculateCollectorStats', () => {
    it('should calculate stats for a collector with multiple invoices', () => {
      const invoices: Invoice[] = [
        {
          filePath: '/path/invoice1.pdf',
          fileName: 'invoice1.pdf',
          amount: 1000,
          company: '公司A',
          category: '办公用品',
          collector: '张三',
          parseSuccess: true
        },
        {
          filePath: '/path/invoice2.pdf',
          fileName: 'invoice2.pdf',
          amount: 2000,
          company: '公司B',
          category: '差旅费',
          collector: '张三',
          parseSuccess: true
        },
        {
          filePath: '/path/invoice3.pdf',
          fileName: 'invoice3.pdf',
          amount: 1500,
          company: '公司A',
          category: '办公用品',
          collector: '张三',
          parseSuccess: true
        }
      ];

      const stats = statService.calculateCollectorStats('张三', invoices);

      expect(stats.collectorName).toBe('张三');
      expect(stats.invoiceCount).toBe(3);
      expect(stats.totalAmount).toBe(4500);
      expect(stats.categoryAmounts).toEqual({
        '办公用品': 2500,
        '差旅费': 2000
      });
    });

    it('should calculate stats for a collector with no invoices', () => {
      const invoices: Invoice[] = [];

      const stats = statService.calculateCollectorStats('张三', invoices);

      expect(stats.collectorName).toBe('张三');
      expect(stats.invoiceCount).toBe(0);
      expect(stats.totalAmount).toBe(0);
      expect(stats.categoryAmounts).toEqual({});
    });

    it('should handle invoices with zero amount', () => {
      const invoices: Invoice[] = [
        {
          filePath: '/path/invoice1.pdf',
          fileName: 'invoice1.pdf',
          amount: 0,
          company: '公司A',
          category: '办公用品',
          collector: '张三',
          parseSuccess: false,
          errorMessage: '解析失败'
        },
        {
          filePath: '/path/invoice2.pdf',
          fileName: 'invoice2.pdf',
          amount: 1000,
          company: '公司B',
          category: '差旅费',
          collector: '张三',
          parseSuccess: true
        }
      ];

      const stats = statService.calculateCollectorStats('张三', invoices);

      expect(stats.collectorName).toBe('张三');
      expect(stats.invoiceCount).toBe(2);
      expect(stats.totalAmount).toBe(1000);
      expect(stats.categoryAmounts).toEqual({
        '办公用品': 0,
        '差旅费': 1000
      });
    });

    it('should handle invoices with empty category', () => {
      const invoices: Invoice[] = [
        {
          filePath: '/path/invoice1.pdf',
          fileName: 'invoice1.pdf',
          amount: 1000,
          company: '公司A',
          category: '',
          collector: '张三',
          parseSuccess: true
        }
      ];

      const stats = statService.calculateCollectorStats('张三', invoices);

      expect(stats.collectorName).toBe('张三');
      expect(stats.invoiceCount).toBe(1);
      expect(stats.totalAmount).toBe(1000);
      expect(stats.categoryAmounts).toEqual({
        '未分类': 1000
      });
    });

    it('should aggregate amounts for same category', () => {
      const invoices: Invoice[] = [
        {
          filePath: '/path/invoice1.pdf',
          fileName: 'invoice1.pdf',
          amount: 1000,
          company: '公司A',
          category: '办公用品',
          collector: '张三',
          parseSuccess: true
        },
        {
          filePath: '/path/invoice2.pdf',
          fileName: 'invoice2.pdf',
          amount: 500,
          company: '公司B',
          category: '办公用品',
          collector: '张三',
          parseSuccess: true
        },
        {
          filePath: '/path/invoice3.pdf',
          fileName: 'invoice3.pdf',
          amount: 2000,
          company: '公司A',
          category: '办公用品',
          collector: '张三',
          parseSuccess: true
        }
      ];

      const stats = statService.calculateCollectorStats('张三', invoices);

      expect(stats.collectorName).toBe('张三');
      expect(stats.invoiceCount).toBe(3);
      expect(stats.totalAmount).toBe(3500);
      expect(stats.categoryAmounts).toEqual({
        '办公用品': 3500
      });
    });

    it('should handle multiple categories correctly', () => {
      const invoices: Invoice[] = [
        {
          filePath: '/path/invoice1.pdf',
          fileName: 'invoice1.pdf',
          amount: 1000,
          company: '公司A',
          category: '办公用品',
          collector: '张三',
          parseSuccess: true
        },
        {
          filePath: '/path/invoice2.pdf',
          fileName: 'invoice2.pdf',
          amount: 2000,
          company: '公司B',
          category: '差旅费',
          collector: '张三',
          parseSuccess: true
        },
        {
          filePath: '/path/invoice3.pdf',
          fileName: 'invoice3.pdf',
          amount: 1500,
          company: '公司C',
          category: '餐饮费',
          collector: '张三',
          parseSuccess: true
        },
        {
          filePath: '/path/invoice4.pdf',
          fileName: 'invoice4.pdf',
          amount: 500,
          company: '公司A',
          category: '办公用品',
          collector: '张三',
          parseSuccess: true
        }
      ];

      const stats = statService.calculateCollectorStats('张三', invoices);

      expect(stats.collectorName).toBe('张三');
      expect(stats.invoiceCount).toBe(4);
      expect(stats.totalAmount).toBe(5000);
      expect(stats.categoryAmounts).toEqual({
        '办公用品': 1500,
        '差旅费': 2000,
        '餐饮费': 1500
      });
    });
  });
});
