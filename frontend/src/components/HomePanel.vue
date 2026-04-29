<template>
  <div class="home-panel">
    <div class="panel-inner">
      <!-- 顶部配置区 -->
      <div class="top-bar">
        <el-form :model="config" label-position="top" size="default">
          <el-form-item label="发票源目录">
            <el-input v-model="config.sourceDir" placeholder="选择或输入目录" clearable>
              <template #append>
                <el-button :loading="selectingDir" @click="handleSelectDir">选择</el-button>
              </template>
            </el-input>
          </el-form-item>

          <el-form-item label="归集人">
            <el-select
              v-model="config.collectors"
              multiple
              filterable
              allow-create
              default-first-option
              placeholder="选择/输入"
            />
            <div class="add-row">
              <el-input
                v-model="newCollector"
                placeholder="新增归集人"
                @keyup.enter="addCollector"
              />
              <el-button @click="addCollector">添加</el-button>
            </div>
          </el-form-item>

          <el-form-item label="公司">
            <el-select
              v-model="config.companies"
              multiple
              filterable
              allow-create
              default-first-option
              placeholder="选择/输入"
            />
            <div class="add-row">
              <el-input v-model="newCompany" placeholder="新增公司" @keyup.enter="addCompany" />
              <el-button @click="addCompany">添加</el-button>
            </div>
          </el-form-item>

          <el-form-item>
            <div class="action-row">
              <el-button
                class="scan-button"
                type="primary"
                :loading="scanning"
                :disabled="scanning"
                @click="handleScan"
              >
                {{ scanning ? '整理中...' : '开始整理报销发票' }}
              </el-button>
              <el-button class="example-button" @click="reportExampleVisible = true">
                查看报销单示例
              </el-button>
              <el-button class="example-button" @click="invoicePrintExampleVisible = true">
                查看发票打印示例
              </el-button>
            </div>
          </el-form-item>
        </el-form>
      </div>

      <!-- 扫描进度 -->
      <div v-if="scanning" class="progress-bar">
        <el-progress :percentage="progress" :status="progress === 100 ? 'success' : undefined" />
      </div>

      <!-- 扫描结果摘要 -->
      <el-alert
        v-if="scanResult && !scanning"
        class="scan-alert"
        :title="scanResult.success ? '处理完成' : '处理完成（有错误）'"
        :type="scanResult.success ? 'success' : 'warning'"
        :closable="true"
        show-icon
      >
        <template #default>
          <span>共 {{ scanResult.totalFiles }} 个文件，成功 {{ scanResult.successCount }} 张</span>
          <span v-if="scanResult.unknownInvoiceCount"
            >，号码未知 {{ scanResult.unknownInvoiceCount }}</span
          >
          <span v-if="scanResult.historyDuplicateCount"
            >，历史重复 {{ scanResult.historyDuplicateCount }}</span
          >
          <span v-if="scanResult.currentDuplicateCount"
            >，本次重复 {{ scanResult.currentDuplicateCount }}</span
          >
          <span v-if="scanResult.errorCount" class="error-text"
            >，错误 {{ scanResult.errorCount }}</span
          >
        </template>
      </el-alert>

      <!-- 分割线 -->
      <div class="divider-spacer"></div>
      <el-divider />

      <!-- 统计报表 -->
      <div v-if="statistics.length" class="stats-section">
        <div class="section-header">
          <div class="section-title">本次统计报表</div>
          <div v-if="generatedAt" class="section-time">{{ formatTime(generatedAt) }}</div>
          <div class="per-page-option">
            <span class="per-page-label">发票排版:</span>
            <el-radio-group v-model="perPage" size="small">
              <el-radio-button :value="2">2张/页</el-radio-button>
              <el-radio-button :value="4">4张/页</el-radio-button>
            </el-radio-group>
          </div>
        </div>
        <el-table :data="statistics" stripe border size="default">
          <el-table-column prop="collectorName" label="报销人" width="80" align="center" />
          <el-table-column prop="companyName" label="公司名称" min-width="140" />
          <el-table-column prop="invoiceCount" label="发票数量" width="80" align="center" />
          <el-table-column prop="totalAmount" label="总金额" width="110" align="center">
            <template #default="scope">
              <span class="amount-text">¥{{ scope.row.totalAmount.toFixed(2) }}</span>
            </template>
          </el-table-column>
          <el-table-column label="费用类别" min-width="180">
            <template #default="scope">
              <div class="category-tags">
                <el-tag
                  v-for="(amount, category) in scope.row.categoryAmounts"
                  :key="category"
                  size="small"
                  type="info"
                >
                  {{ category }}: ¥{{ amount.toFixed(2) }}
                </el-tag>
              </div>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="240" align="center">
            <template #default="scope">
              <el-button
                type="success"
                size="small"
                :icon="DownloadIcon"
                @click="exportSingle(scope.$index)"
                >导出</el-button
              >
              <el-button
                type="primary"
                size="small"
                :icon="ViewIcon"
                @click="previewSingle(scope.$index)"
                >预览</el-button
              >
              <el-button type="warning" size="small" @click="exportPdf(scope.$index)"
                >发票PDF</el-button
              >
            </template>
          </el-table-column>
        </el-table>
      </div>

      <!-- 无数据 -->
      <div v-else-if="!scanning" class="empty-state">
        <el-empty description="暂无统计报表，请先执行发票扫描" />
      </div>
    </div>

    <!-- 预览对话框 -->
    <el-dialog v-model="previewVisible" title="报销表预览" width="90%" top="5vh" destroy-on-close>
      <div class="preview-toolbar">
        <el-select v-model="previewIndex" style="width: 200px">
          <el-option
            v-for="(stat, idx) in statistics"
            :key="idx"
            :label="stat.collectorName"
            :value="idx"
          />
        </el-select>
        <el-button
          type="success"
          size="small"
          :icon="DownloadIcon"
          @click="exportSingle(previewIndex)"
          >导出当前</el-button
        >
      </div>
      <div v-if="statistics[previewIndex]" class="preview-content">
        <pre class="report-preview">{{ formatCollectorReport(statistics[previewIndex]) }}</pre>
      </div>
    </el-dialog>

    <el-dialog
      v-model="reportExampleVisible"
      title="报销单示例"
      width="880px"
      top="6vh"
      destroy-on-close
    >
      <div class="example-intro">
        这是整理完成后生成的报销单样例，实际导出内容会按本次识别结果自动填充。
      </div>
      <div class="preview-content">
        <pre class="report-preview">{{ reportExampleText }}</pre>
      </div>
    </el-dialog>

    <el-dialog
      v-model="invoicePrintExampleVisible"
      title="发票打印示例"
      width="980px"
      top="6vh"
      destroy-on-close
    >
      <div class="example-intro">
        导出发票 PDF 时支持 2 张/页和 4 张/页两种版式，下面是排版示例。
      </div>

      <div class="invoice-example-section">
        <div class="invoice-example-title">2 张 / 页</div>
        <div class="invoice-page invoice-page-two">
          <div
            v-for="invoice in invoicePrintExamples.slice(0, 2)"
            :key="invoice.number"
            class="invoice-card"
          >
            <div class="invoice-card__header">
              <span class="invoice-badge">电子发票</span>
              <span class="invoice-date">{{ invoice.date }}</span>
            </div>
            <div class="invoice-card__body">
              <div class="invoice-company">{{ invoice.company }}</div>
              <div class="invoice-meta">发票号码：{{ invoice.number }}</div>
              <div class="invoice-meta">费用类别：{{ invoice.category }}</div>
              <div class="invoice-meta">开票项目：{{ invoice.item }}</div>
            </div>
            <div class="invoice-card__footer">
              <span>金额</span>
              <strong>¥{{ invoice.amount }}</strong>
            </div>
          </div>
        </div>
      </div>

      <div class="invoice-example-section">
        <div class="invoice-example-title">4 张 / 页</div>
        <div class="invoice-page invoice-page-four">
          <div
            v-for="invoice in invoicePrintExamples"
            :key="`${invoice.number}-small`"
            class="invoice-card compact"
          >
            <div class="invoice-card__header">
              <span class="invoice-badge">电子发票</span>
              <span class="invoice-date">{{ invoice.date }}</span>
            </div>
            <div class="invoice-card__body">
              <div class="invoice-company">{{ invoice.company }}</div>
              <div class="invoice-meta">发票号码：{{ invoice.number }}</div>
              <div class="invoice-meta">费用类别：{{ invoice.category }}</div>
            </div>
            <div class="invoice-card__footer">
              <span>金额</span>
              <strong>¥{{ invoice.amount }}</strong>
            </div>
          </div>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { Download as DownloadIcon, View as ViewIcon } from '@element-plus/icons-vue';
import { Config, getConfig, saveConfig, selectSourceDirectory } from '../api/config';
import { startScan, ProcessResult } from '../api/scan';
import { getStatistics, exportInvoicesPdf, CollectorStats } from '../api/statistics';
import axios from 'axios';

// ========== 配置 ==========
const config = reactive<Config>({
  sourceDir: '',
  collectors: [],
  companies: [],
  port: 8765,
});
const newCollector = ref('');
const newCompany = ref('');
const selectingDir = ref(false);

function normalizeList(values: string[]): string[] {
  const seen = new Set<string>();
  return values.map((v) => v.trim()).filter((v) => v && !seen.has(v) && seen.add(v));
}

function addCollector() {
  const v = newCollector.value.trim();
  if (!v) return;
  config.collectors = normalizeList([...config.collectors, v]);
  newCollector.value = '';
}

function addCompany() {
  const v = newCompany.value.trim();
  if (!v) return;
  config.companies = normalizeList([...config.companies, v]);
  newCompany.value = '';
}

async function handleSelectDir() {
  try {
    selectingDir.value = true;
    const res = await selectSourceDirectory();
    if (res.success && res.directory) {
      config.sourceDir = res.directory;
    }
  } catch (e) {
    ElMessage.error('选择目录失败');
  } finally {
    selectingDir.value = false;
  }
}

async function loadConfig() {
  try {
    const data = await getConfig();
    config.sourceDir = data.sourceDir || '';
    config.collectors = normalizeList(data.collectors || []);
    config.companies = normalizeList(data.companies || []);
    config.port = data.port || 8765;
  } catch (e) {
    console.error('加载配置失败:', e);
  }
}

async function saveCurrentConfig() {
  try {
    const toSave: Config = {
      sourceDir: config.sourceDir.trim(),
      collectors: normalizeList(config.collectors),
      companies: normalizeList(config.companies),
      port: config.port,
    };
    // 保留原有的 llm 配置
    const fullConfig = await getConfig();
    if (fullConfig.llm) toSave.llm = fullConfig.llm;
    await saveConfig(toSave);
  } catch (e) {
    console.error('保存配置失败:', e);
  }
}

// ========== 扫描 ==========
const scanning = ref(false);
const progress = ref(0);
const scanResult = ref<ProcessResult | null>(null);

async function handleScan() {
  if (!config.sourceDir || config.collectors.length === 0 || config.companies.length === 0) {
    ElMessage.warning('请先设置发票源目录、归集人和公司');
    return;
  }

  // 保存配置再扫描
  await saveCurrentConfig();

  try {
    scanning.value = true;
    progress.value = 0;
    scanResult.value = null;

    const interval = setInterval(() => {
      if (progress.value < 90) progress.value += 10;
    }, 300);

    const response = await startScan();
    clearInterval(interval);
    progress.value = 100;

    if (response.result) {
      scanResult.value = response.result;
    }

    if (response.success) {
      ElMessage.success(response.message || '扫描完成');
    } else {
      ElMessage.warning(response.message || '扫描完成（有错误）');
    }

    // 刷新统计
    await loadStatistics();
  } catch (error: unknown) {
    const axiosError = error as { response?: { status?: number; data?: { message?: string } } };
    if (axiosError.response?.status === 409) {
      ElMessage.warning('扫描正在进行中，请稍后');
    } else {
      ElMessage.error(axiosError.response?.data?.message || '扫描失败');
    }
  } finally {
    scanning.value = false;
  }
}

// ========== 统计 ==========
const statistics = ref<CollectorStats[]>([]);
const generatedAt = ref('');
const previewVisible = ref(false);
const previewIndex = ref(0);
const perPage = ref<2 | 4>(2);
const reportExampleVisible = ref(false);
const invoicePrintExampleVisible = ref(false);

const reportExampleData: CollectorStats = {
  collectorName: '张三',
  companyName: '杂草科技有限公司',
  invoiceCount: 4,
  totalAmount: 386.5,
  categoryAmounts: {
    差旅交通: 168.5,
    餐饮招待: 96,
    办公用品: 122,
  },
  categoryCounts: {
    差旅交通: 2,
    餐饮招待: 1,
    办公用品: 1,
  },
  reportNumber: 'fapiao-20260421-0001',
  invoices: [
    {
      invoiceNumber: '31002341321099876123',
      fileName: 'metro.pdf',
      company: '上海地铁电子票据',
      category: '差旅交通',
      amount: 48.5,
    },
    {
      invoiceNumber: '14400231112099881234',
      fileName: 'taxi.pdf',
      company: '上海大众出行信息技术股份有限公司',
      category: '差旅交通',
      amount: 120,
    },
    {
      invoiceNumber: '03300240011199870098',
      fileName: 'meal.pdf',
      company: '静安小馆餐饮管理有限公司',
      category: '餐饮招待',
      amount: 96,
    },
    {
      invoiceNumber: '04400190021199872345',
      fileName: 'office.pdf',
      company: '晨光文具股份有限公司',
      category: '办公用品',
      amount: 122,
    },
  ],
};

const reportExampleText = formatCollectorReport(reportExampleData);

const invoicePrintExamples = [
  {
    company: '上海地铁电子票据',
    number: '31002341321099876123',
    category: '差旅交通',
    item: '轨道交通客运服务',
    amount: '48.50',
    date: '2026-04-12',
  },
  {
    company: '上海大众出行信息技术股份有限公司',
    number: '14400231112099881234',
    category: '差旅交通',
    item: '出租车客运服务',
    amount: '120.00',
    date: '2026-04-14',
  },
  {
    company: '静安小馆餐饮管理有限公司',
    number: '03300240011199870098',
    category: '餐饮招待',
    item: '餐饮服务',
    amount: '96.00',
    date: '2026-04-15',
  },
  {
    company: '晨光文具股份有限公司',
    number: '04400190021199872345',
    category: '办公用品',
    item: '办公用品',
    amount: '122.00',
    date: '2026-04-18',
  },
];

async function loadStatistics() {
  try {
    const response = await getStatistics();
    if (response.success) {
      statistics.value = response.statistics;
      generatedAt.value = response.generatedAt || '';
    }
  } catch (e) {
    console.error('加载统计失败:', e);
  }
}

function formatTime(iso: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function previewSingle(index: number) {
  previewIndex.value = index;
  previewVisible.value = true;
}

async function exportPdf(index: number) {
  try {
    const blob = await exportInvoicesPdf(index, perPage.value);
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const name = statistics.value[index]?.collectorName || 'unknown';
    link.setAttribute('download', `${name}_发票.pdf`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
    ElMessage.success('导出成功');
  } catch {
    ElMessage.error('导出发票PDF失败');
  }
}

async function exportSingle(index: number) {
  try {
    const response = await axios.get(`/api/statistics/export/${index}`, { responseType: 'blob' });

    // 后端可能返回 JSON 错误而非 blob
    const contentType = response.headers['content-type'] || '';
    if (contentType.includes('application/json')) {
      const text = await (response.data as Blob).text();
      const err = JSON.parse(text);
      ElMessage.error(err.message || '导出失败');
      return;
    }

    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    const name = statistics.value[index]?.collectorName || 'unknown';
    link.setAttribute('download', `${name}_报销表.txt`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
    ElMessage.success('导出成功');
  } catch (e: unknown) {
    const err = e as { response?: { data?: Blob } };
    if (err.response?.data instanceof Blob) {
      const text = await err.response.data.text();
      try {
        const json = JSON.parse(text);
        ElMessage.error(json.message || '导出失败');
      } catch {
        ElMessage.error('导出失败');
      }
    } else {
      ElMessage.error('导出失败');
      console.error('导出失败:', e);
    }
  }
}

// ========== 报表格式化 ==========
function displayWidth(str: string): number {
  let w = 0;
  for (const ch of str) w += ch.charCodeAt(0) > 0x7f ? 2 : 1;
  return w;
}
function padEnd(str: string, tw: number): string {
  const d = tw - displayWidth(str);
  return d > 0 ? str + ' '.repeat(d) : str;
}
function truncate(str: string, mw: number): string {
  let w = 0;
  let r = '';
  for (const ch of str) {
    const c = ch.charCodeAt(0) > 0x7f ? 2 : 1;
    if (w + c > mw) break;
    w += c;
    r += ch;
  }
  return r;
}
function truncatePad(s: string, w: number): string {
  return padEnd(truncate(s, w), w);
}
function centerText(s: string, tw: number): string {
  const d = tw - displayWidth(s);
  if (d <= 0) return s;
  return ' '.repeat(Math.floor(d / 2)) + s + ' '.repeat(d - Math.floor(d / 2));
}
function padBoth(l: string, r: string, tw: number): string {
  const g = tw - displayWidth(l) - displayWidth(r);
  return g > 0 ? l + ' '.repeat(g) + r : l + r;
}
function fmtAmt(n: number): string {
  return n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function formatCollectorReport(stats: CollectorStats): string {
  const rn = stats.reportNumber || 'fapiao-00000000-0000';
  const now = new Date();
  const ds = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')}`;
  const W = 80;
  const lines: string[] = [];

  lines.push('┌' + '─'.repeat(W) + '┐');
  lines.push('│' + centerText('发票费用报销表', W) + '│');
  lines.push('│' + ' '.repeat(W) + '│');
  lines.push('│' + padBoth(`  报销人: ${stats.collectorName}`, `报销日期: ${ds}`, W) + '│');
  lines.push('│' + ' '.repeat(W) + '│');

  // 费用类别汇总
  lines.push('├' + '─'.repeat(W) + '┤');
  lines.push('│' + ' '.repeat(W) + '│');
  lines.push('│' + padEnd('  ' + padEnd('费用类别', 20) + padEnd('张数', 10) + '金额', W) + '│');
  lines.push('│  ' + '─'.repeat(W - 4) + '│');
  const cc = stats.categoryCounts || {};
  for (const [cat, amt] of Object.entries(stats.categoryAmounts)) {
    const cnt = cc[cat] || 0;
    lines.push(
      '│' + padEnd('  ' + padEnd(cat, 20) + padEnd(`${cnt}张`, 10) + `¥${fmtAmt(amt)}`, W) + '│'
    );
  }
  lines.push('│  ' + '─'.repeat(W - 4) + '│');
  lines.push(
    '│' +
      padEnd(
        '  ' +
          padEnd('合计', 20) +
          padEnd(`${stats.invoiceCount}张`, 10) +
          `¥${fmtAmt(stats.totalAmount)}`,
        W
      ) +
      '│'
  );
  lines.push('│' + ' '.repeat(W) + '│');

  // 审批人
  lines.push('├' + '─'.repeat(W) + '┤');
  lines.push('│' + ' '.repeat(W) + '│');
  lines.push('│  审批人: __________' + ' '.repeat(W - displayWidth('  审批人: __________')) + '│');
  lines.push('│' + ' '.repeat(W) + '│');
  lines.push(
    '│  日期: ____年__月__日' + ' '.repeat(W - displayWidth('  日期: ____年__月__日')) + '│'
  );
  lines.push('│' + ' '.repeat(W) + '│');

  // 备注
  lines.push('├' + '─'.repeat(W) + '┤');
  lines.push('│' + ' '.repeat(W) + '│');
  lines.push('│  备注:' + ' '.repeat(W - displayWidth('  备注:')) + '│');
  lines.push('│' + padEnd(`  报销单编号: ${rn}`, W) + '│');
  const bl = '  ' + '_'.repeat(Math.max(1, W - 4));
  lines.push('│' + padEnd(bl, W) + '│');
  lines.push('│' + padEnd(bl, W) + '│');
  lines.push('│' + ' '.repeat(W) + '│');

  // 发票明细
  lines.push('├' + '─'.repeat(W) + '┤');
  lines.push('│' + ' '.repeat(W) + '│');
  lines.push('│  发票明细:' + ' '.repeat(W - displayWidth('  发票明细:')) + '│');
  lines.push('│' + ' '.repeat(W) + '│');
  const sorted = [...stats.invoices].sort((a, b) =>
    (a.category || '').localeCompare(b.category || '')
  );
  lines.push(
    '│  ' +
      padEnd(
        padEnd('序号', 6) +
          padEnd('发票号码', 24) +
          padEnd('公司名称', 28) +
          padEnd('分类', 14) +
          '金额',
        W - 2
      ) +
      '│'
  );
  lines.push('│  ' + '─'.repeat(W - 4) + '│');
  sorted.forEach((inv, i) => {
    const row = `${String(i + 1).padEnd(6)}${truncatePad(inv.invoiceNumber, 22)}${truncatePad(inv.company, 26)}${truncatePad(inv.category || '未分类', 12)}¥${fmtAmt(inv.amount)}`;
    lines.push('│  ' + padEnd(row, W - 2) + '│');
  });
  lines.push('│' + ' '.repeat(W) + '│');
  lines.push('└' + '─'.repeat(W) + '┘');
  return lines.join('\n');
}

// ========== 初始化 ==========
onMounted(async () => {
  await loadConfig();
  await loadStatistics();
});
</script>

<style scoped>
.home-panel {
  padding: 4px 0 12px;
  display: flex;
  justify-content: center;
}

.panel-inner {
  width: 100%;
  max-width: 1120px;
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.top-bar {
  padding: 24px 28px 18px;
  border: 1px solid var(--app-border);
  border-radius: 24px;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.9), rgba(247, 250, 255, 0.82));
  box-shadow: var(--app-shadow);
  backdrop-filter: blur(16px);
}

.top-bar :deep(.el-form) {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  column-gap: 20px;
  align-items: start;
}

.top-bar :deep(.el-form-item) {
  margin-bottom: 16px;
}

.top-bar :deep(.el-form-item:last-child) {
  grid-column: 1 / -1;
  margin-bottom: 0;
}

.top-bar :deep(.el-form-item__content) {
  display: flex;
}

.top-bar :deep(.el-form-item__label) {
  font-size: 13px;
  font-weight: 700;
  color: #24324a;
}

.top-bar :deep(.el-input-group__append) {
  border: 0;
  background: rgba(226, 234, 246, 0.88);
}

.add-row {
  display: flex;
  gap: 8px;
  margin-top: 8px;
}

.add-row .el-input {
  flex: 1;
}

.action-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
}

.scan-button {
  min-width: 280px;
  min-height: 52px;
  padding: 0 28px;
  border-radius: 16px;
  font-size: 16px;
  font-weight: 800;
  letter-spacing: 0.04em;
  box-shadow: 0 18px 36px rgba(25, 65, 138, 0.24);
}

.example-button {
  min-height: 44px;
  padding: 0 18px;
  border: 1px solid rgba(33, 93, 198, 0.18);
  color: #1b4fa8;
  background: rgba(238, 244, 255, 0.92);
}

.example-button:hover {
  border-color: rgba(33, 93, 198, 0.28);
  color: #173f88;
  background: rgba(228, 237, 252, 0.96);
}

.divider-spacer {
  display: none;
}

.panel-inner :deep(.el-divider) {
  margin: -4px 0 0;
  border-color: rgba(148, 163, 184, 0.2);
}

.progress-bar {
  padding: 14px 18px;
  border: 1px solid var(--app-border);
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.78);
  box-shadow: var(--app-shadow);
}

.scan-alert {
  box-shadow: var(--app-shadow);
}

.scan-alert :deep(.el-alert__title) {
  font-weight: 700;
}

.error-text {
  color: #f56c6c;
  font-weight: bold;
}

.stats-section {
  padding: 22px 24px 24px;
  border: 1px solid var(--app-border);
  border-radius: 24px;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.92), rgba(245, 249, 255, 0.84));
  box-shadow: var(--app-shadow);
}

.section-header {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 16px;
}

.per-page-option {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border: 1px solid rgba(148, 163, 184, 0.18);
  border-radius: 14px;
  background: rgba(240, 245, 252, 0.9);
}

.per-page-label {
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.06em;
  color: #4a5a73;
}

.section-title {
  font-size: 18px;
  font-weight: 800;
  color: #1d2a3d;
}

.section-time {
  padding: 6px 10px;
  border-radius: 999px;
  font-size: 12px;
  color: #4d5d76;
  background: rgba(227, 235, 248, 0.82);
}

.amount-text {
  font-weight: 700;
  color: #1749a8;
}

.category-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.category-tags :deep(.el-tag) {
  border: 1px solid rgba(23, 73, 168, 0.14);
  background: rgba(23, 73, 168, 0.08);
  color: #1b4fa8;
}

.empty-state {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 280px;
  padding: 40px 16px;
  border: 1px dashed rgba(148, 163, 184, 0.4);
  border-radius: 24px;
  background: rgba(255, 255, 255, 0.68);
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

.example-intro {
  margin-bottom: 16px;
  padding: 12px 14px;
  border: 1px solid rgba(148, 163, 184, 0.18);
  border-radius: 14px;
  background: rgba(244, 247, 252, 0.9);
  color: #516078;
  line-height: 1.6;
}

.invoice-example-section + .invoice-example-section {
  margin-top: 24px;
}

.invoice-example-title {
  margin-bottom: 12px;
  font-size: 15px;
  font-weight: 800;
  color: #20304a;
}

.invoice-page {
  display: grid;
  gap: 16px;
  padding: 18px;
  border: 1px solid #d8e0ed;
  border-radius: 20px;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.96), rgba(242, 246, 252, 0.92));
}

.invoice-page-two {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.invoice-page-four {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.invoice-card {
  display: flex;
  flex-direction: column;
  min-height: 220px;
  padding: 18px;
  border: 1px solid rgba(33, 93, 198, 0.14);
  border-radius: 18px;
  background:
    radial-gradient(circle at top right, rgba(33, 93, 198, 0.08), transparent 30%),
    linear-gradient(180deg, rgba(255, 255, 255, 0.98), rgba(246, 249, 255, 0.96));
  box-shadow: 0 14px 28px rgba(15, 23, 42, 0.06);
}

.invoice-card.compact {
  min-height: 188px;
  padding: 16px;
}

.invoice-card__header,
.invoice-card__footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.invoice-card__body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 8px;
  margin: 18px 0;
}

.invoice-badge {
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
  color: #1a4a99;
  background: rgba(33, 93, 198, 0.1);
}

.invoice-date {
  font-size: 12px;
  color: #718099;
}

.invoice-company {
  font-size: 16px;
  font-weight: 800;
  line-height: 1.5;
  color: #1d2a3d;
}

.invoice-meta {
  font-size: 13px;
  line-height: 1.5;
  color: #4f5d74;
}

.invoice-card__footer {
  padding-top: 14px;
  border-top: 1px dashed rgba(148, 163, 184, 0.34);
  color: #4f5d74;
}

.invoice-card__footer strong {
  font-size: 20px;
  color: #1749a8;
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
  .top-bar {
    padding: 20px 18px 16px;
  }

  .top-bar :deep(.el-form) {
    grid-template-columns: minmax(0, 1fr);
  }

  .section-header {
    align-items: flex-start;
  }

  .per-page-option {
    margin-left: 0;
  }

  .scan-button {
    width: 100%;
    min-width: 0;
  }

  .action-row {
    width: 100%;
    align-items: stretch;
  }

  .example-button {
    width: 100%;
    margin-left: 0;
  }

  .invoice-page-two,
  .invoice-page-four {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
