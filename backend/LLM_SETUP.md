# LLM发票识别配置指南

系统现在使用智谱AI的GLM-4V视觉模型来识别发票，准确率更高。

## 1. 获取智谱AI API Key

1. 访问智谱AI开放平台：https://open.bigmodel.cn/
2. 注册/登录账号
3. 进入控制台：https://open.bigmodel.cn/usercenter/apikeys
4. 创建新的API Key并复制

## 2. 配置环境变量

在 `backend` 目录下创建 `.env` 文件：

```bash
cp .env.example .env
```

编辑 `.env` 文件，填入你的API Key：

```env
ZHIPU_API_KEY=your_actual_api_key_here
ZHIPU_API_URL=https://open.bigmodel.cn/api/paas/v4/chat/completions
ZHIPU_MODEL=glm-4v-plus
```

## 3. 重启后端服务

```bash
npm run dev
```

## 4. 工作原理

1. 系统直接读取PDF文件并转换为base64编码
2. 调用智谱AI GLM-4V模型（支持直接读取PDF）
3. LLM识别发票中的关键信息：
   - 价税合计金额
   - 购买方公司名称
   - 发票项目/类别
4. 返回结构化的JSON数据

## 5. 费用说明

智谱AI GLM-4V模型按调用次数计费：
- 新用户通常有免费额度
- 具体价格请查看：https://open.bigmodel.cn/pricing

## 6. 故障排查

如果识别失败，检查：

1. API Key是否正确配置
2. 网络是否能访问 open.bigmodel.cn
3. 查看后端日志中的错误信息
4. 确认账户余额是否充足

## 7. 支持的模型

- `glm-4v-plus` (推荐) - 最新的视觉模型，识别准确率最高
- `glm-4v` - 标准版本
- `glm-4v-flash` - 快速版本，成本更低

可以在 `.env` 文件中修改 `ZHIPU_MODEL` 来切换模型。
