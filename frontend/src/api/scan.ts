import axios from 'axios';

/**
 * 归集人统计信息接口
 */
export interface CollectorStats {
  collectorName: string;
  invoiceCount: number;
  totalAmount: number;
  categoryAmounts: Record<string, number>;
}

/**
 * 处理结果接口
 */
export interface ProcessResult {
  success: boolean;
  totalFiles: number;
  successCount: number;
  errorCount: number;
  unknownInvoiceCount: number;
  historyDuplicateCount: number;
  currentDuplicateCount: number;
  statistics: CollectorStats[];
  errors: string[];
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
 * 扫描API响应接口
 */
export interface ScanResponse {
  success: boolean;
  message: string;
  result?: ProcessResult;
  error?: string;
}

/**
 * 扫描状态接口
 */
export interface ScanStatus {
  status: 'scanning' | 'idle';
  progress: number;
  currentFile: string;
  lastResult: ProcessResult | null;
}

const API_BASE_URL = '/api';

/**
 * 触发发票扫描和处理
 */
export async function startScan(): Promise<ScanResponse> {
  const response = await axios.post<ScanResponse>(`${API_BASE_URL}/scan`);
  return response.data;
}

/**
 * 获取扫描状态
 */
export async function getScanStatus(): Promise<ScanStatus> {
  const response = await axios.get<ScanStatus>(`${API_BASE_URL}/scan/status`);
  return response.data;
}
