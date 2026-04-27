# 测试数据说明

本目录包含用于端到端测试的测试数据和配置。

## 目录结构

```
test-data/
├── README.md                 # 本文件
├── generate-test-pdfs.js     # PDF生成脚本
├── test-config.json          # 测试配置文件
└── invoices/                 # 测试发票PDF文件目录（运行脚本后生成）
    ├── invoice_001.pdf
    ├── invoice_002.pdf
    ├── invoice_003.pdf
    ├── invoice_004.pdf
    ├── invoice_005.pdf
    └── invoice_006.pdf
```

## 生成测试PDF文件

运行以下命令生成测试用的PDF发票文件：

```bash
cd backend
node test-data/generate-test-pdfs.js
```

这将在 `test-data/invoices/` 目录下生成6个测试PDF文件。

## 测试发票说明

生成的测试发票包含以下信息：

| 文件名 | 发票号 | 购买方 | 项目 | 金额 |
|--------|--------|--------|------|------|
| invoice_001.pdf | 001 | 北京科技有限公司 | 办公用品 | 1695.00元 |
| invoice_002.pdf | 002 | 深圳创新有限公司 | 差旅费 | 2968.00元 |
| invoice_003.pdf | 003 | 北京科技有限公司 | 咨询服务 | 5300.00元 |
| invoice_004.pdf | 004 | 上海贸易有限公司 | 办公用品 | 3616.00元 |
| invoice_005.pdf | 005 | 深圳创新有限公司 | 培训费 | 4770.00元 |
| invoice_006.pdf | 006 | 未知公司 | 其他 | 1272.00元 |

## 测试配置

`test-config.json` 包含以下配置：

- **源目录**: `./backend/test-data/invoices`
- **归集人**: 张三、李四、王五
- **公司列表**: 北京科技有限公司、深圳创新有限公司、上海贸易有限公司

## 使用测试数据

### 1. 生成测试PDF文件

```bash
node backend/test-data/generate-test-pdfs.js
```

### 2. 使用测试配置

在系统配置界面中，可以手动输入测试配置，或者通过API直接加载：

```bash
# 使用curl加载测试配置
curl -X POST http://localhost:3000/api/config \
  -H "Content-Type: application/json" \
  -d @backend/test-data/test-config.json
```

### 3. 运行扫描测试

配置完成后，通过Web界面或API触发扫描：

```bash
# 触发扫描
curl -X POST http://localhost:3000/api/scan
```

### 4. 查看统计结果

```bash
# 获取统计数据
curl http://localhost:3000/api/statistics
```

## 预期结果

运行扫描后，系统应该：

1. 将6个发票文件随机分配给3个归集人
2. 在源目录下创建归集人目录（张三、李四、王五）
3. 在每个归集人目录下创建公司子目录和"未分类"目录
4. 将发票移动到对应的归集人/公司目录中
5. invoice_006.pdf（未知公司）应该被移动到"未分类"目录
6. 生成统计报表，显示每个归集人的发票数量和金额

## 清理测试数据

如需重新测试，可以删除生成的目录结构：

```bash
# 删除归集人目录（在invoices目录下）
rm -rf backend/test-data/invoices/张三
rm -rf backend/test-data/invoices/李四
rm -rf backend/test-data/invoices/王五

# 重新生成PDF文件
node backend/test-data/generate-test-pdfs.js
```

## 注意事项

1. 测试PDF文件是简化的PDF格式，包含基本的文本内容
2. PDF解析依赖于 `pdf-parse` 库，解析结果可能需要根据实际格式调整正则表达式
3. 测试数据仅用于开发和测试，不应用于生产环境
4. 确保在运行测试前先生成PDF文件
