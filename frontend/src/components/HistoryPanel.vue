<template>
  <div class="history-panel">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>历史发票记录</span>
          <el-button
            type="primary"
            size="small"
            :loading="loading"
            :icon="RefreshIcon"
            @click="loadHistory"
          >
            刷新
          </el-button>
        </div>
      </template>

      <div v-if="loading && !history.length" class="loading-container">
        <el-skeleton :rows="5" animated />
      </div>

      <div v-else-if="!history.length" class="empty-container">
        <el-empty description="暂无历史记录" />
      </div>

      <div v-else>
        <div class="summary-info">
          <el-tag type="info" size="large">总计: {{ totalCount }} 张发票</el-tag>
          <el-tag v-if="lastUpdated" type="success" size="large">
            最后更新: {{ formatDate(lastUpdated) }}
          </el-tag>
        </div>

        <el-table :data="history" stripe border style="margin-top: 20px">
          <el-table-column type="index" label="序号" width="60" align="center" />
          <el-table-column prop="invoiceNumber" label="发票号码" width="200" />
          <el-table-column prop="company" label="公司名称" min-width="200" />
          <el-table-column prop="category" label="分类" width="150" />
          <el-table-column prop="amount" label="金额" width="120" align="right">
            <template #default="scope">
              <span class="amount-text">¥{{ scope.row.amount.toFixed(2) }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="processedDate" label="处理日期" width="180">
            <template #default="scope">
              {{ formatDate(scope.row.processedDate) }}
            </template>
          </el-table-column>
        </el-table>
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { ElMessage } from 'element-plus';
import { Refresh as RefreshIcon } from '@element-plus/icons-vue';
import axios from 'axios';

interface HistoryInvoice {
  invoiceNumber: string;
  amount: number;
  category: string;
  company: string;
  fileName: string;
  processedDate: string;
}

// 历史记录数据
const history = ref<HistoryInvoice[]>([]);
const totalCount = ref(0);
const lastUpdated = ref('');
const loading = ref(false);

/**
 * 加载历史记录
 */
async function loadHistory() {
  try {
    loading.value = true;
    const response = await axios.get('/api/statistics/history');

    if (response.data.success) {
      history.value = response.data.history || [];
      totalCount.value = response.data.totalCount || 0;
      lastUpdated.value = response.data.lastUpdated || '';

      if (history.value.length === 0) {
        ElMessage.info(response.data.message || '暂无历史记录');
      }
    } else {
      ElMessage.error(response.data.message || '获取历史记录失败');
    }
  } catch (error) {
    ElMessage.error('加载历史记录失败');
    console.error('加载历史记录失败:', error);
  } finally {
    loading.value = false;
  }
}

/**
 * 格式化日期
 */
function formatDate(dateString: string): string {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

// 组件挂载时加载历史记录
onMounted(() => {
  loadHistory();
});
</script>

<style scoped>
.history-panel {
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

.summary-info {
  display: flex;
  flex-wrap: wrap;
  gap: 15px;
  align-items: center;
  margin-bottom: 16px;
}

.summary-info :deep(.el-tag) {
  padding: 0 14px;
  border: 1px solid rgba(23, 73, 168, 0.14);
  background: rgba(23, 73, 168, 0.08);
  color: #1b4fa8;
}

.amount-text {
  font-weight: 700;
  color: #1749a8;
}

@media (max-width: 900px) {
  .card-header {
    align-items: flex-start;
    flex-direction: column;
  }
}
</style>
