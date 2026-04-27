<template>
  <div class="config-panel">
    <el-form ref="formRef" :model="form" :rules="rules" label-width="120px" label-position="left">
      <el-divider content-position="left">服务器配置</el-divider>

      <el-form-item label="服务器端口" prop="port">
        <el-input-number v-model="form.port" :min="1000" :max="65535" placeholder="8765" />
        <div class="form-tip">默认端口: 8765。修改后需重启后端服务</div>
      </el-form-item>

      <el-divider content-position="left">AI 识别配置</el-divider>

      <el-form-item label="服务商" prop="provider">
        <el-select v-model="form.provider" placeholder="请选择LLM服务商" clearable>
          <el-option label="智谱AI (GLM-4V)" value="zhipu" />
          <el-option label="OpenAI (GPT-4V)" value="openai" />
          <el-option label="其他" value="other" />
        </el-select>
      </el-form-item>

      <el-form-item label="API Key" prop="apiKey">
        <el-input
          v-model="form.apiKey"
          type="password"
          placeholder="请输入API Key"
          clearable
          show-password
        />
      </el-form-item>

      <el-form-item label="Base URL" prop="baseUrl">
        <el-input
          v-model="form.baseUrl"
          placeholder="https://open.bigmodel.cn/api/paas/v4"
          clearable
        />
        <div class="form-tip">智谱AI默认: https://open.bigmodel.cn/api/paas/v4</div>
      </el-form-item>

      <el-form-item label="模型" prop="model">
        <el-input v-model="form.model" placeholder="glm-4v-plus" clearable />
        <div class="form-tip">智谱AI推荐: glm-4v-plus</div>
      </el-form-item>

      <el-form-item>
        <el-button type="primary" :loading="saving" @click="handleSave">保存配置</el-button>
        <el-button @click="handleReset">重置</el-button>
      </el-form-item>
    </el-form>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import { ElMessage, FormInstance, FormRules } from 'element-plus';
import { getConfig, saveConfig } from '../api/config';

const formRef = ref<FormInstance>();
const saving = ref(false);

const form = reactive({
  port: 8765,
  provider: '',
  apiKey: '',
  baseUrl: '',
  model: '',
});

const rules: FormRules = {};

async function loadConfig() {
  try {
    const data = await getConfig();
    form.port = data.port || 8765;
    form.provider = data.llm?.provider || '';
    form.apiKey = data.llm?.apiKey || '';
    form.baseUrl = data.llm?.baseUrl || '';
    form.model = data.llm?.model || '';
  } catch (e) {
    ElMessage.error('加载配置失败');
  }
}

async function handleSave() {
  try {
    saving.value = true;
    const fullConfig = await getConfig();
    const toSave = {
      sourceDir: fullConfig.sourceDir || '',
      collectors: fullConfig.collectors || [],
      companies: fullConfig.companies || [],
      port: form.port,
      llm: {
        provider: form.provider.trim(),
        apiKey: form.apiKey.trim(),
        baseUrl: form.baseUrl.trim(),
        model: form.model.trim(),
      },
    };
    const response = await saveConfig(toSave);
    if (response.success) {
      ElMessage.success('配置保存成功');
    } else {
      ElMessage.error(response.message || '保存失败');
    }
  } catch (e) {
    ElMessage.error('保存失败');
  } finally {
    saving.value = false;
  }
}

function handleReset() {
  loadConfig();
}

onMounted(() => loadConfig());
</script>

<style scoped>
.config-panel {
  width: 100%;
  margin: 4px 0 12px;
  padding: 26px 28px;
  border: 1px solid var(--app-border);
  border-radius: 24px;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.92), rgba(246, 249, 255, 0.84));
  box-shadow: var(--app-shadow);
}

.config-panel :deep(.el-form) {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  column-gap: 24px;
  align-items: start;
}

.config-panel :deep(.el-divider),
.config-panel :deep(.el-form-item:last-child) {
  grid-column: 1 / -1;
}

.config-panel :deep(.el-divider) {
  margin: 6px 0 18px;
}

.config-panel :deep(.el-divider__text) {
  padding: 0 12px;
  font-weight: 700;
  color: #1c2f4d;
  background: rgba(245, 248, 253, 0.92);
}

.config-panel :deep(.el-form-item__label) {
  font-weight: 700;
  color: #24324a;
}

.form-tip {
  font-size: 12px;
  color: var(--app-text-muted);
  margin-top: 6px;
  line-height: 1.5;
}

@media (max-width: 900px) {
  .config-panel {
    padding: 20px 18px;
  }

  .config-panel :deep(.el-form) {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
