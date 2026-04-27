import axios from 'axios';

/**
 * 归集人统计信息接口
 */
export interface InvoiceItem {
  invoiceNumber: string;
  fileName: string;
  company: string;
  category: string;
  amount: number;
}

export interface CollectorStats {
  companyName: string;
  collectorName: string;
  invoiceCount: number;
  totalAmount: number;
  categoryAmounts: Record<string, number>;
  categoryCounts?: Record<string, number>;
  reportNumber?: string;
  invoices: InvoiceItem[];
}

/**
 * 统计API响应接口
 */
export interface StatisticsResponse {
  success: boolean;
  statistics: CollectorStats[];
  generatedAt?: string;
  message?: string;
  error?: string;
}

const API_BASE_URL = '/api';

/**
 * 获取统计报表
 */
export async function getStatistics(): Promise<StatisticsResponse> {
  const response = await axios.get<StatisticsResponse>(`${API_BASE_URL}/statistics`);
  return response.data;
}

export async function exportInvoicesPdf(index: number, perPage: 2 | 4 = 2): Promise<Blob> {
  const response = await axios.get(`${API_BASE_URL}/statistics/export-pdf/${index}`, {
    params: { perPage },
    responseType: 'blob',
  });
  return response.data;
}

export async function exportHistoryInvoicesPdf(
  reportId: string,
  index: number,
  perPage: 2 | 4 = 2,
): Promise<Blob> {
  const response = await axios.get(
    `${API_BASE_URL}/statistics/reports/${reportId}/export-pdf/${index}`,
    { params: { perPage }, responseType: 'blob' },
  );
  return response.data;
}
