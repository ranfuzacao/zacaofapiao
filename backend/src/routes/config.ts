import { Router, Request, Response } from 'express';
import { ConfigService } from '../services/ConfigService';
import { DirectoryPickerService } from '../services/DirectoryPickerService';
import { Config } from '../types';

const router = Router();
const configService = new ConfigService();
const directoryPickerService = new DirectoryPickerService();

/**
 * GET /api/config
 * 获取当前配置
 *
 * 验证需求: 1.5 - 提供配置信息的查看和修改功能
 * 验证需求: 9.1 - 提供Web界面用于配置管理
 */
router.get('/', (_req: Request, res: Response) => {
  try {
    const config = configService.loadConfig();
    res.json(config);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    res.status(500).json({
      success: false,
      message: '加载配置失败',
      error: errorMessage,
    });
  }
});

/**
 * POST /api/config/select-source-directory
 * 打开本机目录选择器并返回选中的绝对路径
 */
router.post('/select-source-directory', async (_req: Request, res: Response): Promise<void> => {
  try {
    const directory = await directoryPickerService.selectDirectory();

    if (!directory) {
      res.json({
        success: false,
        cancelled: true,
        message: '已取消目录选择',
      });
      return;
    }

    res.json({
      success: true,
      directory,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    res.status(500).json({
      success: false,
      message: errorMessage,
    });
  }
});

/**
 * POST /api/config
 * 保存配置
 *
 * 验证需求: 1.5 - 提供配置信息的查看和修改功能
 * 验证需求: 9.1 - 提供Web界面用于配置管理
 */
router.post('/', (req: Request, res: Response): void => {
  try {
    const config: Config = req.body;

    // 验证配置
    const validation = configService.validateConfig(config);
    if (!validation.isValid) {
      res.status(400).json({
        success: false,
        message: '配置验证失败',
        errors: validation.errors,
      });
      return;
    }

    // 保存配置
    const saved = configService.saveConfig(config);
    if (saved) {
      res.json({
        success: true,
        message: '配置保存成功',
      });
    } else {
      res.status(500).json({
        success: false,
        message: '配置保存失败',
      });
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    res.status(500).json({
      success: false,
      message: '保存配置时发生错误',
      error: errorMessage,
    });
  }
});

export default router;
