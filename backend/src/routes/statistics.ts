import { Router, Request, Response } from 'express';
import * as fs from 'fs/promises';
import * as path from 'path';
import { CollectorStats } from '../types';
import { exportInvoicesPdf } from '../services/PdfExportService';

const router = Router();

// 统计数据文件路径
const STATS_FILE_PATH = path.join(process.cwd(), 'config', 'statistics.json');

// ========== 中文字符宽度感知的文本格式化工具 ==========

/** 计算字符串显示宽度（CJK字符宽度=2） */
function displayWidth(str: string): number {
  let width = 0;
  for (const ch of str) {
    width += ch.charCodeAt(0) > 0x7f ? 2 : 1;
  }
  return width;
}

/** 右侧填充到指定显示宽度 */
function padEnd(str: string, targetWidth: number, padChar = ' '): string {
  const diff = targetWidth - displayWidth(str);
  return diff > 0 ? str + padChar.repeat(diff) : str;
}

/** 截断到指定显示宽度 */
function truncate(str: string, maxWidth: number): string {
  let width = 0;
  let result = '';
  for (const ch of str) {
    const chWidth = ch.charCodeAt(0) > 0x7f ? 2 : 1;
    if (width + chWidth > maxWidth) break;
    width += chWidth;
    result += ch;
  }
  return result;
}

/** 截断并填充到指定显示宽度 */
function truncatePad(str: string, maxWidth: number): string {
  return padEnd(truncate(str, maxWidth), maxWidth);
}

/** 居中文本到指定显示宽度 */
function centerText(str: string, targetWidth: number): string {
  const strWidth = displayWidth(str);
  const diff = targetWidth - strWidth;
  if (diff <= 0) return str;
  const leftPad = Math.floor(diff / 2);
  const rightPad = diff - leftPad;
  return ' '.repeat(leftPad) + str + ' '.repeat(rightPad);
}

/** 两端对齐（左右文本分别在行首和行尾） */
function padBoth(left: string, right: string, totalWidth: number): string {
  const leftWidth = displayWidth(left);
  const rightWidth = displayWidth(right);
  const gap = totalWidth - leftWidth - rightWidth;
  if (gap <= 0) return left + right;
  return left + ' '.repeat(gap) + right;
}

/** 格式化金额（千分位） */
function formatAmount(n: number): string {
  return n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/**
 * 生成单个归集人的报销表 TXT 内容
 */
function generateSingleCollectorReport(stats: CollectorStats): string {
  const reportNumber = stats.reportNumber || 'fapiao-00000000-0000';
  const now = new Date();
  const dateStr = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')}`;
  const INNER = 80;

  const lines: string[] = [];

  // 标题
  lines.push('┌' + '─'.repeat(INNER) + '┐');
  lines.push('│' + centerText('发票费用报销表', INNER) + '│');
  lines.push('│' + ' '.repeat(INNER) + '│');

  // 报销人 + 报销日期
  lines.push('│' + padBoth(`  报销人: ${stats.collectorName}`, `报销日期: ${dateStr}`, INNER) + '│');
  lines.push('│' + ' '.repeat(INNER) + '│');

  // 费用类别汇总
  lines.push('├' + '─'.repeat(INNER) + '┤');
  lines.push('│' + ' '.repeat(INNER) + '│');

  // 表头: 费用类别  张数  金额
  const catHeader = '  ' + padEnd('费用类别', 20) + padEnd('张数', 10) + '金额';
  lines.push('│' + padEnd(catHeader, INNER) + '│');
  lines.push('│  ' + '─'.repeat(INNER - 4) + '│');

  const categoryEntries = Object.entries(stats.categoryAmounts);
  const categoryCounts = stats.categoryCounts || {};

  for (const [cat, amt] of categoryEntries) {
    const count = categoryCounts[cat] || 0;
    const line = '  ' + padEnd(cat, 20) + padEnd(`${count}张`, 10) + `¥${formatAmount(amt)}`;
    lines.push('│' + padEnd(line, INNER) + '│');
  }

  lines.push('│  ' + '─'.repeat(INNER - 4) + '│');
  const totalLine = '  ' + padEnd('合计', 20) + padEnd(`${stats.invoiceCount}张`, 10) + `¥${formatAmount(stats.totalAmount)}`;
  lines.push('│' + padEnd(totalLine, INNER) + '│');
  lines.push('│' + ' '.repeat(INNER) + '│');

  // 审批人
  lines.push('├' + '─'.repeat(INNER) + '┤');
  lines.push('│' + ' '.repeat(INNER) + '│');
  lines.push('│  审批人: __________' + ' '.repeat(INNER - displayWidth('  审批人: __________')) + '│');
  lines.push('│' + ' '.repeat(INNER) + '│');
  lines.push('│  日期: ____年__月__日' + ' '.repeat(INNER - displayWidth('  日期: ____年__月__日')) + '│');
  lines.push('│' + ' '.repeat(INNER) + '│');

  // 备注
  lines.push('├' + '─'.repeat(INNER) + '┤');
  lines.push('│' + ' '.repeat(INNER) + '│');
  lines.push('│  备注:' + ' '.repeat(INNER - displayWidth('  备注:')) + '│');
  const remarkLine1 = `  报销单编号: ${reportNumber}`;
  lines.push('│' + padEnd(remarkLine1, INNER) + '│');
  const blankRemark = '  ' + '_'.repeat(Math.max(1, INNER - 4));
  lines.push('│' + padEnd(blankRemark, INNER) + '│');
  lines.push('│' + padEnd(blankRemark, INNER) + '│');
  lines.push('│' + ' '.repeat(INNER) + '│');

  // 发票明细（最后一栏，简单格式，按类别排序）
  lines.push('├' + '─'.repeat(INNER) + '┤');
  lines.push('│' + ' '.repeat(INNER) + '│');
  lines.push('│  发票明细:' + ' '.repeat(INNER - displayWidth('  发票明细:')) + '│');
  lines.push('│' + ' '.repeat(INNER) + '│');

  // 按类别排序发票
  const sortedInvoices = [...stats.invoices].sort((a, b) =>
    (a.category || '').localeCompare(b.category || '')
  );

  // 表头
  const invHeader = padEnd('序号', 6) + padEnd('发票号码', 24) + padEnd('公司名称', 28) + padEnd('分类', 14) + '金额';
  lines.push('│  ' + padEnd(invHeader, INNER - 2) + '│');
  lines.push('│  ' + '─'.repeat(INNER - 4) + '│');

  sortedInvoices.forEach((invoice, index) => {
    const no = `${index + 1}.`.padEnd(6);
    const invNum = truncatePad(invoice.invoiceNumber, 22);
    const company = truncatePad(invoice.company, 26);
    const category = truncatePad(invoice.category || '未分类', 12);
    const amount = `¥${formatAmount(invoice.amount)}`;
    const row = no + invNum + company + category + amount;
    lines.push('│  ' + padEnd(row, INNER - 2) + '│');
  });

  lines.push('│' + ' '.repeat(INNER) + '│');
  lines.push('└' + '─'.repeat(INNER) + '┘');

  return lines.join('\n');
}

/**
 * 读取当前统计数据
 */
async function readStatistics(): Promise<CollectorStats[]> {
  try {
    const statsData = await fs.readFile(STATS_FILE_PATH, 'utf-8');
    return JSON.parse(statsData);
  } catch {
    return [];
  }
}

/**
 * GET /api/statistics
 * 获取统计报表
 */
router.get('/', async (_req: Request, res: Response): Promise<void> => {
  try {
    const statistics = await readStatistics();

    if (statistics.length === 0) {
      res.json({
        success: true,
        statistics: [],
        message: '暂无统计数据，请先执行发票扫描'
      });
      return;
    }

    // 读取统计文件修改时间作为报表生成时间
    let generatedAt: string | null = null;
    try {
      const stat = await fs.stat(STATS_FILE_PATH);
      generatedAt = stat.mtime.toISOString();
    } catch { /* ignore */ }

    res.json({
      success: true,
      statistics,
      generatedAt
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    res.status(500).json({
      success: false,
      message: '获取统计信息失败',
      error: errorMessage
    });
  }
});

/**
 * GET /api/statistics/export
 * 导出第一个归集人的报销表（向后兼容）
 */
router.get('/export', async (_req: Request, res: Response): Promise<void> => {
  try {
    const statistics = await readStatistics();

    if (statistics.length === 0) {
      res.status(404).json({ success: false, message: '暂无统计数据' });
      return;
    }

    const txtContent = generateSingleCollectorReport(statistics[0]);
    const collectorName = statistics[0].collectorName || 'unknown';

    const encodedName = encodeURIComponent(`${collectorName}_报销表.txt`);
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename*=UTF-8''${encodedName}`
    );
    res.send(txtContent);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    res.status(500).json({
      success: false,
      message: '导出统计数据失败',
      error: errorMessage
    });
  }
});

/**
 * GET /api/statistics/export/:index
 * 导出指定归集人的报销表
 */
router.get('/export/:index', async (req: Request, res: Response): Promise<void> => {
  try {
    const index = parseInt(req.params.index, 10);
    const statistics = await readStatistics();

    if (statistics.length === 0) {
      res.status(404).json({ success: false, message: '暂无统计数据' });
      return;
    }

    if (isNaN(index) || index < 0 || index >= statistics.length) {
      res.status(400).json({ success: false, message: '无效的归集人索引' });
      return;
    }

    const txtContent = generateSingleCollectorReport(statistics[index]);
    const collectorName = statistics[index].collectorName || 'unknown';

    const encodedName = encodeURIComponent(`${collectorName}_报销表.txt`);
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename*=UTF-8''${encodedName}`
    );
    res.send(txtContent);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    res.status(500).json({
      success: false,
      message: '导出统计数据失败',
      error: errorMessage
    });
  }
});

/**
 * GET /api/statistics/export-pdf/:index
 * 导出指定归集人的发票合并PDF
 */
router.get('/export-pdf/:index', async (req: Request, res: Response): Promise<void> => {
  try {
    const index = parseInt(req.params.index, 10);
    const perPage = req.query.perPage === '4' ? 4 : 2;
    const statistics = await readStatistics();

    if (statistics.length === 0) {
      res.status(404).json({ success: false, message: '暂无统计数据' });
      return;
    }

    if (isNaN(index) || index < 0 || index >= statistics.length) {
      res.status(400).json({ success: false, message: '无效的归集人索引' });
      return;
    }

    const stat = statistics[index];
    const paths = stat.invoices
      .map(inv => inv.movedFilePath)
      .filter((p): p is string => !!p);

    if (paths.length === 0) {
      res.status(404).json({ success: false, message: '未找到发票文件路径' });
      return;
    }

    const pdfBuffer = await exportInvoicesPdf(paths, perPage);
    const collectorName = stat.collectorName || 'unknown';

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename*=UTF-8''${encodeURIComponent(`${collectorName}_发票.pdf`)}`
    );
    res.send(pdfBuffer);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    res.status(500).json({
      success: false,
      message: '导出发票PDF失败',
      error: errorMessage
    });
  }
});

/**
 * GET /api/statistics/history
 * 获取历史发票记录
 */
router.get('/history', async (_req: Request, res: Response): Promise<void> => {
  try {
    const historyFilePath = path.join(process.cwd(), 'config', 'invoice_history.json');

    try {
      const historyData = await fs.readFile(historyFilePath, 'utf-8');
      const history = JSON.parse(historyData);

      res.json({
        success: true,
        history: history.invoices || [],
        totalCount: history.totalCount || 0,
        lastUpdated: history.lastUpdated
      });
    } catch {
      res.json({
        success: true,
        history: [],
        totalCount: 0,
        message: '暂无历史记录'
      });
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    res.status(500).json({
      success: false,
      message: '获取历史记录失败',
      error: errorMessage
    });
  }
});

/**
 * GET /api/statistics/reports
 * 获取统计报表历史记录列表
 */
router.get('/reports', async (_req: Request, res: Response): Promise<void> => {
  try {
    const historyStatsDir = path.join(process.cwd(), 'config', 'statistics_history');

    try {
      const files = await fs.readdir(historyStatsDir);
      const statsFiles = files.filter(f => f.startsWith('statistics_') && f.endsWith('.json'));

      const reports = await Promise.all(
        statsFiles.map(async (filename) => {
          const filePath = path.join(historyStatsDir, filename);
          const content = await fs.readFile(filePath, 'utf-8');
          const data = JSON.parse(content);
          const timestamp = filename.replace('statistics_', '').replace('.json', '');

          return {
            id: timestamp,
            timestamp: data.timestamp,
            filename,
            statistics: data.statistics
          };
        })
      );

      reports.sort((a, b) => parseInt(b.id) - parseInt(a.id));

      res.json({
        success: true,
        reports
      });
    } catch {
      res.json({
        success: true,
        reports: [],
        message: '暂无历史报表'
      });
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    res.status(500).json({
      success: false,
      message: '获取历史报表失败',
      error: errorMessage
    });
  }
});

/**
 * GET /api/statistics/reports/:id/export
 * 导出指定历史报表（第一个归集人，向后兼容）
 */
router.get('/reports/:id/export', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const historyStatsDir = path.join(process.cwd(), 'config', 'statistics_history');
    const filename = `statistics_${id}.json`;
    const filePath = path.join(historyStatsDir, filename);

    const statsData = await fs.readFile(filePath, 'utf-8');
    const reportData = JSON.parse(statsData);
    const statistics: CollectorStats[] = reportData.statistics;

    if (statistics.length === 0) {
      res.status(404).json({ success: false, message: '报表无数据' });
      return;
    }

    const txtContent = generateSingleCollectorReport(statistics[0]);
    const collectorName = statistics[0].collectorName || 'unknown';

    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename*=UTF-8''${encodeURIComponent(`${collectorName}_报销表_${id}.txt`)}`
    );
    res.send(txtContent);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    res.status(500).json({
      success: false,
      message: '导出历史报表失败',
      error: errorMessage
    });
  }
});

/**
 * GET /api/statistics/reports/:id/export/:index
 * 导出指定历史报表中指定归集人的报销表
 */
router.get('/reports/:id/export/:index', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const index = parseInt(req.params.index, 10);
    const historyStatsDir = path.join(process.cwd(), 'config', 'statistics_history');
    const filename = `statistics_${id}.json`;
    const filePath = path.join(historyStatsDir, filename);

    const statsData = await fs.readFile(filePath, 'utf-8');
    const reportData = JSON.parse(statsData);
    const statistics: CollectorStats[] = reportData.statistics;

    if (statistics.length === 0) {
      res.status(404).json({ success: false, message: '报表无数据' });
      return;
    }

    if (isNaN(index) || index < 0 || index >= statistics.length) {
      res.status(400).json({ success: false, message: '无效的归集人索引' });
      return;
    }

    const txtContent = generateSingleCollectorReport(statistics[index]);
    const collectorName = statistics[index].collectorName || 'unknown';

    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename*=UTF-8''${encodeURIComponent(`${collectorName}_报销表_${id}.txt`)}`
    );
    res.send(txtContent);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    res.status(500).json({
      success: false,
      message: '导出历史报表失败',
      error: errorMessage
    });
  }
});

/**
 * GET /api/statistics/reports/:id/export-pdf/:index
 * 导出指定历史报表中指定归集人的发票合并PDF
 */
router.get('/reports/:id/export-pdf/:index', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const index = parseInt(req.params.index, 10);
    const perPage = req.query.perPage === '4' ? 4 : 2;
    const historyStatsDir = path.join(process.cwd(), 'config', 'statistics_history');
    const filename = `statistics_${id}.json`;
    const filePath = path.join(historyStatsDir, filename);

    const statsData = await fs.readFile(filePath, 'utf-8');
    const reportData = JSON.parse(statsData);
    const statistics: CollectorStats[] = reportData.statistics;

    if (statistics.length === 0) {
      res.status(404).json({ success: false, message: '报表无数据' });
      return;
    }

    if (isNaN(index) || index < 0 || index >= statistics.length) {
      res.status(400).json({ success: false, message: '无效的归集人索引' });
      return;
    }

    const stat = statistics[index];
    const paths = stat.invoices
      .map((inv: { movedFilePath?: string }) => inv.movedFilePath)
      .filter((p: string | undefined): p is string => !!p);

    if (paths.length === 0) {
      res.status(404).json({ success: false, message: '未找到发票文件路径' });
      return;
    }

    const pdfBuffer = await exportInvoicesPdf(paths, perPage);
    const collectorName = stat.collectorName || 'unknown';

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename*=UTF-8''${encodeURIComponent(`${collectorName}_发票_${id}.pdf`)}`
    );
    res.send(pdfBuffer);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    res.status(500).json({
      success: false,
      message: '导出历史发票PDF失败',
      error: errorMessage
    });
  }
});

export default router;
