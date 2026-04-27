import { Invoice } from '../types';

/**
 * 分配服务
 * 负责将发票随机分配给归集人
 * 
 * 验证需求: 3.1 - 将发票随机分配给配置的归集人
 * 验证需求: 3.2 - 确保每个归集人至少分配到一张发票（当发票数量大于等于归集人数量时）
 * 验证需求: 3.3 - 记录每个归集人分配到的发票列表
 */
export class AllocService {
  /**
   * 随机分配发票给归集人
   * 
   * 验证需求: 3.1 - 将发票随机分配给配置的归集人
   * 验证需求: 3.2 - 确保每个归集人至少分配到一张发票（当发票数量大于等于归集人数量时）
   * 验证需求: 3.3 - 记录每个归集人分配到的发票列表
   * 
   * @param invoices 发票列表
   * @param collectors 归集人列表
   * @returns 归集人到发票列表的映射
   */
  allocateInvoices(
    invoices: Invoice[],
    collectors: string[]
  ): Record<string, Invoice[]> {
    // 初始化结果对象，为每个归集人创建空数组
    const allocation: Record<string, Invoice[]> = {};
    collectors.forEach(collector => {
      allocation[collector] = [];
    });

    // 如果没有发票，直接返回空分配
    if (invoices.length === 0) {
      return allocation;
    }

    // 如果没有归集人，返回空分配
    if (collectors.length === 0) {
      return allocation;
    }

    // 创建发票的副本以避免修改原数组
    const remainingInvoices = [...invoices];

    // 第一阶段：确保每个归集人至少分配一张发票（当发票数 >= 归集人数时）
    if (invoices.length >= collectors.length) {
      for (const collector of collectors) {
        // 随机选择一张发票
        const randomIndex = Math.floor(Math.random() * remainingInvoices.length);
        const selectedInvoice = remainingInvoices.splice(randomIndex, 1)[0];
        
        // 设置发票的归集人
        selectedInvoice.collector = collector;
        allocation[collector].push(selectedInvoice);
      }
    }

    // 第二阶段：随机分配剩余的发票
    while (remainingInvoices.length > 0) {
      // 随机选择一个归集人
      const randomCollectorIndex = Math.floor(Math.random() * collectors.length);
      const selectedCollector = collectors[randomCollectorIndex];

      // 随机选择一张发票
      const randomInvoiceIndex = Math.floor(Math.random() * remainingInvoices.length);
      const selectedInvoice = remainingInvoices.splice(randomInvoiceIndex, 1)[0];

      // 设置发票的归集人
      selectedInvoice.collector = selectedCollector;
      allocation[selectedCollector].push(selectedInvoice);
    }

    return allocation;
  }
}
