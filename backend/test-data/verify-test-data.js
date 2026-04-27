/**
 * Script to verify test data is set up correctly
 * Run with: node backend/test-data/verify-test-data.js
 */

const fs = require('fs');
const path = require('path');
const pdfParse = require('pdf-parse');

const testDataDir = __dirname;
const invoicesDir = path.join(testDataDir, 'invoices');
const configFile = path.join(testDataDir, 'test-config.json');

async function main() {
  console.log('=== 测试数据验证 ===\n');

// 1. Check config file
console.log('1. 检查配置文件...');
if (fs.existsSync(configFile)) {
  const config = JSON.parse(fs.readFileSync(configFile, 'utf8'));
  console.log('   ✓ 配置文件存在');
  console.log(`   - 源目录: ${config.sourceDir}`);
  console.log(`   - 归集人: ${config.collectors.join(', ')}`);
  console.log(`   - 公司: ${config.companies.join(', ')}`);
} else {
  console.log('   ✗ 配置文件不存在');
}
console.log('');

// 2. Check invoices directory
console.log('2. 检查发票目录...');
if (fs.existsSync(invoicesDir)) {
  console.log('   ✓ 发票目录存在');
  
  const files = fs.readdirSync(invoicesDir).filter(f => f.endsWith('.pdf'));
  console.log(`   - 找到 ${files.length} 个PDF文件`);
  
  if (files.length > 0) {
    console.log('\n3. 验证PDF文件内容...');
    
    // Test parsing each PDF
    let successCount = 0;
    let failCount = 0;
    
    for (const file of files) {
      const filePath = path.join(invoicesDir, file);
      try {
        const dataBuffer = fs.readFileSync(filePath);
        const data = await pdfParse(dataBuffer);
        
        // Check if we can extract text
        if (data.text && data.text.length > 0) {
          console.log(`   ✓ ${file} - 解析成功`);
          
          // Try to extract key information
          const text = data.text;
          const amountMatch = text.match(/Total[:\s]+([\d,]+\.?\d*)/);
          const companyMatch = text.match(/Buyer[:\s]+([^\n]+)/);
          const categoryMatch = text.match(/Item[:\s]+([^\n]+)/);
          
          if (amountMatch) {
            console.log(`     - Amount: ${amountMatch[1]} CNY`);
          }
          if (companyMatch) {
            console.log(`     - Company: ${companyMatch[1].trim()}`);
          }
          if (categoryMatch) {
            console.log(`     - Category: ${categoryMatch[1].trim()}`);
          }
          
          successCount++;
        } else {
          console.log(`   ⚠ ${file} - 解析成功但无文本内容`);
          failCount++;
        }
      } catch (error) {
        console.log(`   ✗ ${file} - 解析失败: ${error.message}`);
        failCount++;
      }
    }
    
    console.log(`\n   总计: ${successCount} 成功, ${failCount} 失败`);
  }
} else {
  console.log('   ✗ 发票目录不存在');
  console.log('   提示: 运行 node backend/test-data/generate-test-pdfs.js 生成测试文件');
}

console.log('\n=== 验证完成 ===');
}

main().catch(error => {
  console.error('验证过程出错:', error);
  process.exit(1);
});
