# 贡献指南

感谢你对本项目的关注！欢迎提交 Issue 和 Pull Request。

## 开发环境准备

1. Node.js >= 18.0, npm >= 9.0
2. 获取智谱AI API Key（用于发票OCR功能测试）

```bash
# 安装依赖
cd backend && npm install
cd ../frontend && npm install
```

## 开发流程

1. Fork 本仓库
2. 创建功能分支：`git checkout -b feature/your-feature`
3. 提交代码前确保通过检查：
   ```bash
   # 后端
   cd backend && npm run lint && npm test

   # 前端
   cd frontend && npm run lint
   ```
4. 提交 Pull Request，描述清楚改动内容和目的

## 提交信息规范

使用简洁的中文或英文描述即可，例如：

- `fix: 修复发票解析失败时未正确返回错误信息`
- `feat: 支持自定义报销单编号前缀`
- `docs: 更新配置说明`

## 报告问题

提交 Issue 时请包含：

- 问题描述和复现步骤
- 期望行为和实际行为
- Node.js 版本和操作系统
- 相关的错误日志（注意不要包含 API Key 等敏感信息）

## 代码规范

- 后端：TypeScript strict 模式，ESLint + Prettier
- 前端：Vue 3 Composition API (`<script setup>`)，Element Plus 组件库
- 测试：后端使用 Jest，测试文件与源文件同级，命名为 `*.test.ts`
