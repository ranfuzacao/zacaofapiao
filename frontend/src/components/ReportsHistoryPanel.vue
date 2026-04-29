<template>
  <div class="reports-history-panel">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>统计报表历史</span>
          <el-button
            type="primary"
            size="small"
            :loading="loading"
            :icon="RefreshIcon"
            @click="loadReports"
          >
            刷新
          </el-button>
        </div>
      </template>

      <div v-if="loading && !reports.length" class="loading-container">
        <el-skeleton :rows="5" animated />
      </div>

      <div v-else-if="!reports.length" class="empty-container">
        <el-empty description="暂无历史报表" />
      </div>

      <div v-else>
        <el-table :data="reports" stripe border>
          <el-table-column type="index" label="序号" width="60" align="center" />
          <el-table-column prop="timestamp" label="生成时间" width="180">
            <template #default="scope">
              {{ formatDate(scope.row.timestamp) }}
            </template>
          </el-table-column>
          <el-table-column label="统计摘要" min-width="320">
            <template #default="scope">
              <div class="summary-text">
                共 {{ getTotalInvoices(scope.row.statistics) }} 张发票， 总金额 ¥{{
                  getTotalAmount(scope.row.statistics).toFixed(2)
                }}， 涉及 {{ scope.row.statistics.length }} 位报销人
              </div>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="100" align="center">
            <template #default="scope">
              <el-button
                type="primary"
                size="small"
                :icon="ViewIcon"
                @click="openPreview(scope.row)"
              >
                预览
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </div>
    </el-card>

    <el-dialog v-model="previewVisible" title="历史报表预览" width="90%" top="5vh" destroy-on-close>
      <template v-if="previewReport">
        <div class="preview-header">
          <div class="preview-meta">
            <div class="preview-title">{{ formatDate(previewReport.timestamp) }}</div>
            <div class="preview-subtitle">{{ previewReport.filename }}</div>
          </div>
        </div>

        <div class="preview-toolbar">
          <el-select v-model="previewCollectorIndex" placeholder="选择报销人" style="width: 200px">
            <el-option
              v-for="(stat, idx) in previewReport.statistics"
              :key="idx"
              :label="stat.collectorName"
              :value="idx"
            />
          </el-select>
          <el-button
            type="success"
            size="small"
            :icon="DownloadIcon"
            @click="exportCollector(previewReport.id, previewCollectorIndex)"
          >
            导出当前
          </el-button>
        </div>

        <div v-if="previewReport.statistics[previewCollectorIndex]" class="preview-content">
          <pre class="report-preview">{{
            formatCollectorReport(previewReport.statistics[previewCollectorIndex])
          }}</pre>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { ElMessage } from 'element-plus';
import {
  Download as DownloadIcon,
  Refresh as RefreshIcon,
  View as ViewIcon,
} from '@element-plus/icons-vue';
import axios from 'axios';

interface InvoiceItem {
  invoiceNumber: string;
  fileName: string;
  company: string;
  category: string;
  amount: number;
}

interface ReportStatistic {
  collectorName: string;
  companyName: string;
  invoiceCount: number;
  totalAmount: number;
  categoryAmounts: Record<string, number>;
  categoryCounts?: Record<string, number>;
  reportNumber?: string;
  invoices: InvoiceItem[];
}

interface Report {
  id: string;
  timestamp: string;
  filename: string;
  statistics: ReportStatistic[];
}

const reports = ref<Report[]>([]);
const loading = ref(false);
const previewVisible = ref(false);
const previewReport = ref<Report | null>(null);
const previewCollectorIndex = ref(0);

async function loadReports() {
  try {
    loading.value = true;
    const response = await axios.get('/api/statistics/reports');

    if (response.data.success) {
      reports.value = response.data.reports || [];
      if (reports.value.length === 0) {
        ElMessage.info(response.data.message || '暂无历史报表');
      }
    } else {
      ElMessage.error(response.data.message || '获取历史报表失败');
    }
  } catch (error) {
    ElMessage.error('加载历史报表失败');
    console.error('加载历史报表失败:', error);
  } finally {
    loading.value = false;
  }
}

function openPreview(report: Report) {
  previewReport.value = report;
  previewCollectorIndex.value = 0;
  previewVisible.value = true;
}

async function exportCollector(reportId: string, collectorIndex: number) {
  try {
    const response = await axios.get(
      `/api/statistics/reports/${reportId}/export/${collectorIndex}`,
      {
        responseType: 'blob',
      }
    );

    const collectorName =
      previewReport.value?.statistics[collectorIndex]?.collectorName || 'unknown';
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${collectorName}_报销表_${reportId}.txt`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);

    ElMessage.success('导出成功');
  } catch (error) {
    ElMessage.error('导出失败');
    console.error('导出报表失败:', error);
  }
}

function getTotalInvoices(statistics: ReportStatistic[]): number {
  return statistics.reduce((sum, stat) => sum + stat.invoiceCount, 0);
}

function getTotalAmount(statistics: ReportStatistic[]): number {
  return statistics.reduce((sum, stat) => sum + stat.totalAmount, 0);
}

function formatDate(dateString: string): string {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

// ========== 前端报表格式化 ==========

function displayWidth(str: string): number {
  let width = 0;
  for (const ch of str) {
    width += ch.charCodeAt(0) > 0x7f ? 2 : 1;
  }
  return width;
}

function padEnd(str: string, targetWidth: number): string {
  const diff = targetWidth - displayWidth(str);
  return diff > 0 ? str + ' '.repeat(diff) : str;
}

function padStart(str: string, targetWidth: number): string {
  const diff = targetWidth - displayWidth(str);
  return diff > 0 ? ' '.repeat(diff) + str : str;
}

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

function truncatePad(str: string, maxWidth: number): string {
  return padEnd(truncate(str, maxWidth), maxWidth);
}

function centerText(str: string, targetWidth: number): string {
  const strWidth = displayWidth(str);
  const diff = targetWidth - strWidth;
  if (diff <= 0) return str;
  const leftPad = Math.floor(diff / 2);
  const rightPad = diff - leftPad;
  return ' '.repeat(leftPad) + str + ' '.repeat(rightPad);
}

function padBoth(left: string, right: string, totalWidth: number): string {
  const leftWidth = displayWidth(left);
  const rightWidth = displayWidth(right);
  const gap = totalWidth - leftWidth - rightWidth;
  if (gap <= 0) return left + right;
  return left + ' '.repeat(gap) + right;
}

function formatAmount(n: number): string {
  return n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function formatCollectorReport(stats: ReportStatistic): string {
  const reportNumber = stats.reportNumber || 'fapiao-00000000-0000';
  const now = new Date();
  const dateStr = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')}`;
  const INNER = 80;

  const lines: string[] = [];

  lines.push('┌' + '─'.repeat(INNER) + '┐');
  lines.push('│' + centerText('发票费用报销表', INNER) + '│');
  lines.push('│' + ' '.repeat(INNER) + '│');
  lines.push(
    '│' + padBoth(`  报销人: ${stats.collectorName}`, `报销日期: ${dateStr}`, INNER) + '│'
  );
  lines.push('│' + ' '.repeat(INNER) + '│');

  // 费用类别汇总
  lines.push('├' + '─'.repeat(INNER) + '┤');
  lines.push('│' + ' '.repeat(INNER) + '│');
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
  const totalLine =
    '  ' +
    padEnd('合计', 20) +
    padEnd(`${stats.invoiceCount}张`, 10) +
    `¥${formatAmount(stats.totalAmount)}`;
  lines.push('│' + padEnd(totalLine, INNER) + '│');
  lines.push('│' + ' '.repeat(INNER) + '│');

  // 审批人
  lines.push('├' + '─'.repeat(INNER) + '┤');
  lines.push('│' + ' '.repeat(INNER) + '│');
  lines.push(
    '│  审批人: __________' + ' '.repeat(INNER - displayWidth('  审批人: __________')) + '│'
  );
  lines.push('│' + ' '.repeat(INNER) + '│');
  lines.push(
    '│  日期: ____年__月__日' + ' '.repeat(INNER - displayWidth('  日期: ____年__月__日')) + '│'
  );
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

  const sortedInvoices = [...stats.invoices].sort((a, b) =>
    (a.category || '').localeCompare(b.category || '')
  );

  const invHeader =
    padEnd('序号', 6) +
    padEnd('发票号码', 24) +
    padEnd('公司名称', 28) +
    padEnd('分类', 14) +
    '金额';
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

onMounted(() => {
  loadReports();
});

defineExpose({
  loadReports,
});
</script>

<style scoped>
.reports-history-panel {
  width: 100%;
  margin: 4px 0 12px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  font-size: 20px;
  font-weight: 800;
  color: #1d2a3d;
}

.loading-container {
  padding: 8px 0;
}

.empty-container {
  padding: 48px 20px;
}

.summary-text {
  color: #4f5d74;
  font-size: 14px;
  line-height: 1.6;
}

.preview-header {
  margin-bottom: 18px;
}

.preview-title {
  font-size: 20px;
  font-weight: 700;
  color: #20304a;
}

.preview-subtitle {
  margin-top: 6px;
  font-size: 13px;
  color: #73819a;
}

.preview-toolbar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 18px;
}

.preview-content {
  max-height: 70vh;
  overflow-y: auto;
}

.report-preview {
  font-family: 'Menlo', 'Monaco', 'Courier New', 'Noto Sans Mono CJK SC', monospace;
  font-size: 13px;
  line-height: 1.4;
  white-space: pre;
  margin: 0;
  padding: 22px;
  background: #f3f6fb;
  border: 1px solid #d6dfec;
  border-radius: 18px;
  color: #223048;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.8);
}

@media (max-width: 900px) {
  .card-header {
    align-items: flex-start;
    flex-direction: column;
  }
}
</style>
