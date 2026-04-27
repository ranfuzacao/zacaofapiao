<template>
  <div id="app">
    <el-container class="app-layout">
      <el-header class="app-header">
        <div class="header-shell">
          <div class="header-content">
            <div class="brand-lockup">
              <div class="logo-shell">
                <img src="/logo.jpeg" alt="Logo" class="logo" />
              </div>
              <div class="brand-copy">
                <span class="eyebrow">Invoice Workspace</span>
                <h1>杂草发票收集整理系统</h1>
              </div>
            </div>
            <div class="header-pill">扫描 · 汇总 · 归档</div>
          </div>
        </div>
      </el-header>
      <el-main class="app-main">
        <div class="main-shell">
          <el-tabs v-model="activeTab" type="border-card" class="main-tabs">
            <el-tab-pane label="首页" name="home">
              <HomePanel />
            </el-tab-pane>
            <el-tab-pane label="服务配置" name="settings">
              <ConfigPanel />
            </el-tab-pane>
            <el-tab-pane label="历史记录" name="history">
              <el-tabs v-model="historySubTab" type="card" class="history-tabs">
                <el-tab-pane label="报表历史" name="reports">
                  <ReportsHistoryPanel ref="reportsHistoryPanel" />
                </el-tab-pane>
                <el-tab-pane label="发票记录" name="invoices">
                  <HistoryPanel />
                </el-tab-pane>
              </el-tabs>
            </el-tab-pane>
          </el-tabs>
        </div>
      </el-main>
    </el-container>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import HomePanel from './components/HomePanel.vue';
import ConfigPanel from './components/ConfigPanel.vue';
import ReportsHistoryPanel from './components/ReportsHistoryPanel.vue';
import HistoryPanel from './components/HistoryPanel.vue';

const activeTab = ref('home');
const historySubTab = ref('reports');
const reportsHistoryPanel = ref<InstanceType<typeof ReportsHistoryPanel> | null>(null);
</script>

<style>
/* 全局：让 el-container 撑满视口 */
html,
body,
#app {
  margin: 0;
  padding: 0;
  height: 100%;
}
</style>

<style scoped>
#app {
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  height: 100%;
}

.app-layout {
  min-height: 100%;
}

.app-header {
  height: auto !important;
  padding: 18px 28px 20px;
}

.header-shell {
  width: 100%;
  max-width: var(--app-shell-width);
  margin: 0 auto;
}

.header-content {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 18px 22px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 26px;
  background: linear-gradient(135deg, #173a74, #1e4fa8 56%, #157a6e);
  box-shadow: 0 22px 48px rgba(15, 23, 42, 0.16);
}

.brand-lockup {
  display: flex;
  align-items: center;
  gap: 16px;
}

.logo-shell {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 56px;
  height: 56px;
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.16);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.24);
}

.logo {
  width: 40px;
  height: 40px;
  border-radius: 12px;
  object-fit: cover;
}

.brand-copy {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.eyebrow {
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.22em;
  text-transform: uppercase;
  color: rgba(255, 255, 255, 0.72);
}

.brand-copy h1 {
  margin: 0;
  font-size: 26px;
  color: #fff;
  letter-spacing: 0.01em;
}

.header-pill {
  padding: 10px 14px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.12);
  color: #f7fbff;
  font-size: 13px;
  font-weight: 600;
  backdrop-filter: blur(12px);
}

.app-main {
  padding: 0 28px 28px;
  overflow: auto;
  flex: 1;
}

.main-shell {
  width: 100%;
  max-width: var(--app-shell-width);
  margin: 0 auto;
}

@media (max-width: 900px) {
  .app-header {
    padding: 16px 16px 18px;
  }

  .header-content {
    flex-direction: column;
    align-items: flex-start;
    padding: 16px 18px;
  }

  .brand-copy h1 {
    font-size: 22px;
  }

  .header-pill {
    align-self: stretch;
    text-align: center;
  }

  .app-main {
    padding: 0 16px 20px;
  }
}
</style>
