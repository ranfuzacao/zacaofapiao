import { ParseService } from './ParseService';

describe('ParseService', () => {
  let parseService: ParseService;

  beforeEach(() => {
    parseService = new ParseService();
  });

  describe('extractAmount', () => {
    it('should extract amount with ¥ symbol', () => {
      const text = '金额：¥1,234.56';
      const amount = parseService.extractAmount(text);
      expect(amount).toBe(1234.56);
    });

    it('should extract amount from "价税合计"', () => {
      const text = '价税合计：2,500.00';
      const amount = parseService.extractAmount(text);
      expect(amount).toBe(2500.00);
    });

    it('should return 0 when no amount found', () => {
      const text = 'No amount here';
      const amount = parseService.extractAmount(text);
      expect(amount).toBe(0);
    });

    it('should handle amount without comma', () => {
      const text = '总金额：999.99';
      const amount = parseService.extractAmount(text);
      expect(amount).toBe(999.99);
    });
  });

  describe('extractCompany', () => {
    it('should extract company from "购买方"', () => {
      const text = '购买方：测试科技有限公司';
      const company = parseService.extractCompany(text);
      expect(company).toBe('测试科技有限公司');
    });

    it('should extract company from "名称"', () => {
      const text = '名称：示例企业集团';
      const company = parseService.extractCompany(text);
      expect(company).toBe('示例企业集团');
    });

    it('should return "未知" when no company found', () => {
      const text = 'No company information';
      const company = parseService.extractCompany(text);
      expect(company).toBe('未知');
    });
  });

  describe('extractCategory', () => {
    it('should extract category from "项目"', () => {
      const text = '项目：办公用品';
      const category = parseService.extractCategory(text);
      expect(category).toBe('办公用品');
    });

    it('should extract category from "类别"', () => {
      const text = '类别：差旅费';
      const category = parseService.extractCategory(text);
      expect(category).toBe('差旅费');
    });

    it('should return "未分类" when no category found', () => {
      const text = 'No category information';
      const category = parseService.extractCategory(text);
      expect(category).toBe('未分类');
    });
  });

  describe('parseInvoice', () => {
    it('should return default values when file does not exist', async () => {
      const result = await parseService.parseInvoice('/nonexistent/file.pdf');
      
      expect(result.parseSuccess).toBe(false);
      expect(result.amount).toBe(0);
      expect(result.company).toBe('未知');
      expect(result.category).toBe('未分类');
      expect(result.errorMessage).toBeDefined();
    });
  });
});
