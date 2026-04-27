import { Router, Request, Response } from 'express';
import { ScanService } from '../services/ScanService';

const router = Router();
const scanService = new ScanService();

// 用于跟踪扫描状态
let scanStatus = {
  isScanning: false,
  progress: 0,
  currentFile: '',
  lastResult: null as any
};

/**
 * POST /api/scan
 * 触发发票扫描和处理
 * 
 * 验证需求: 2.1 - 读取配置的源目录中的所有PDF文件
 * 验证需求: 9.2 - 提供Web界面用于触发发票扫描和处理
 * 验证需求: 9.4 - 在Web界面显示处理进度
 * 验证需求: 9.5 - 在Web界面显示操作结果和错误信息
 */
router.post('/', async (_req: Request, res: Response): Promise<void> => {
  try {
    // 检查是否已经在扫描中
    if (scanStatus.isScanning) {
      res.status(409).json({
        success: false,
        message: '扫描正在进行中，请稍后再试'
      });
      return;
    }

    // 设置扫描状态
    scanStatus.isScanning = true;
    scanStatus.progress = 0;
    scanStatus.currentFile = '';
    scanStatus.lastResult = null;

    // 执行扫描和处理
    const result = await scanService.scanAndProcess();

    // 更新状态
    scanStatus.isScanning = false;
    scanStatus.progress = 100;
    scanStatus.lastResult = result;

    // 返回结果
    res.json({
      success: result.success,
      message: result.success ? '处理完成' : '处理完成，但存在错误',
      result
    });
  } catch (error) {
    // 重置扫描状态
    scanStatus.isScanning = false;
    
    const errorMessage = error instanceof Error ? error.message : String(error);
    res.status(500).json({
      success: false,
      message: '扫描处理失败',
      error: errorMessage
    });
  }
});

/**
 * GET /api/scan/status
 * 获取处理进度
 * 
 * 验证需求: 9.4 - 在Web界面显示处理进度
 */
router.get('/status', (_req: Request, res: Response) => {
  try {
    res.json({
      status: scanStatus.isScanning ? 'scanning' : 'idle',
      progress: scanStatus.progress,
      currentFile: scanStatus.currentFile,
      lastResult: scanStatus.lastResult
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    res.status(500).json({
      success: false,
      message: '获取状态失败',
      error: errorMessage
    });
  }
});

export default router;
