# 发票收集整理Web系统

一个自动化工具，用于扫描本地目录中的PDF格式发票，将其按照配置的归集人和公司进行分类整理，并统计各归集人的发票金额信息。

## 环境要求

- **Node.js**: 18.0 或更高版本
- **npm**: 9.0 或更高版本
- **智谱AI API Key**: 用于发票OCR解析 (获取地址: https://open.bigmodel.cn/usercenter/apikeys)

## 项目结构

```
invoice-collection-system/
├── backend/          # 后端服务 (Node.js + Express + TypeScript)
│   ├── src/         # 源代码
│   ├── dist/        # 编译输出
│   ├── config/      # 配置文件目录
│   └── package.json
├── frontend/         # 前端应用 (Vue 3 + Vite + TypeScript)
│   ├── src/         # 源代码
│   ├── dist/        # 构建输出
│   └── package.json
└── README.md
```

## 技术栈

### 后端
- Node.js 18+
- TypeScript
- Express.js
- 智谱AI GLM-4V 模型 (发票OCR解析)
- Jest (测试)

### 前端
- Vue.js 3
- TypeScript
- Vite
- Element Plus (UI组件库)
- Axios (HTTP客户端)

## 快速开始

### 1. 克隆项目

```bash
git clone <repository-url>
cd invoice-collection-system
```

### 2. 安装依赖

```bash
# 安装后端依赖
cd backend
npm install

# 安装前端依赖
cd ../frontend
npm install
```

### 3. 配置环境变量

后端需要配置智谱AI的API Key才能正常工作。

**方式一：使用 .env 文件（推荐）**

```bash
cd backend
cp .env.example .env
```

编辑 `.env` 文件，填入你的 API Key：

```env
ZHIPU_API_KEY=your_actual_api_key_here
ZHIPU_API_URL=https://open.bigmodel.cn/api/paas/v4
ZHIPU_MODEL=glm-4v-plus
PORT=8765
```

**方式二：在 Web 界面配置**

启动后端和前端后，访问 http://localhost:5173，在「配置管理」页面填写 LLM 设置中的 API Key。

### 4. 启动服务

**开发模式：**

```bash
# 终端1：启动后端服务 (端口 8765)
cd backend
npm run dev

# 终端2：启动前端服务 (端口 5173)
cd frontend
npm run dev
```

访问 http://localhost:5173 查看应用

**生产模式：**

```bash
# 构建并启动后端
cd backend
npm run build
npm start

# 构建前端
cd frontend
npm run build
npm run preview
```

## 使用说明

1. **配置管理**：在 Web 界面配置发票源目录、归集人列表、公司列表
2. **发票扫描**：点击「开始扫描」自动扫描指定目录中的PDF发票
3. **查看统计**：扫描完成后查看各归集人的发票金额统计

## 功能特性

- ✅ 配置管理：配置源目录、归集人列表、公司列表
- ✅ 发票扫描：自动扫描指定目录中的PDF发票
- ✅ 智能解析：使用智谱AI GLM-4V模型提取发票信息
- ✅ 智能分配：随机分配发票给归集人
- ✅ 自动分类：根据发票抬头公司自动分类
- ✅ 目录组织：按"归集人/公司"层级结构组织文件
- ✅ 统计报表：按归集人和分类统计发票金额
- ✅ Web界面：友好的用户界面

## 开发指南

### 代码规范

项目使用 ESLint + Prettier 进行代码规范检查：

```bash
# 后端
cd backend
npm run lint
npm run format

# 前端
cd frontend
npm run lint
npm run format
```

### 测试

```bash
# 运行后端测试
cd backend
npm test
```

## 配置说明

### 后端配置文件 (backend/config/config.json)

首次运行时会自动创建默认配置文件。你也可以在 Web 界面进行配置。

```json
{
  "sourceDir": "/path/to/invoices",
  "collectors": ["collector1", "collector2"],
  "companies": ["Company A", "Company B"],
  "port": 8765,
  "llm": {
    "provider": "zhipu",
    "apiKey": "your_api_key",
    "baseUrl": "https://open.bigmodel.cn/api/paas/v4",
    "model": "glm-4-plus"
  }
}
```

### 环境变量

| 变量名 | 说明 | 默认值 |
|--------|------|--------|
| ZHIPU_API_KEY | 智谱AI API Key | - |
| ZHIPU_API_URL | 智谱AI API 地址 | https://open.bigmodel.cn/api/paas/v4 |
| ZHIPU_MODEL | 使用的模型 | glm-4-plus |
| PORT | 后端服务端口 | 8765 |

## 常见问题

### Q: 启动后端报错 "API Key 无效"

A: 请确保已在 `.env` 文件或 Web 界面配置了有效的智谱AI API Key。

### Q: 扫描发票时无响应

A: 请检查：
1. 配置的源目录路径是否正确
2. 源目录中是否有 PDF 文件
3. 后端服务是否正常运行

## 许可证

ISC
