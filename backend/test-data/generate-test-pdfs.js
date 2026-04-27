/**
 * Script to generate test PDF invoice files using jsPDF
 * Run with: node backend/test-data/generate-test-pdfs.js
 */

const fs = require('fs');
const path = require('path');
const { jsPDF } = require('jspdf');

// Invoice data
const invoices = [
  {
    filename: 'invoice_001.pdf',
    invoiceNo: '001',
    date: '2024-01-15',
    buyer: 'Beijing Tech Co Ltd',
    seller: 'Shanghai Supplier Co Ltd',
    item: 'Office Supplies',
    amount: 1500.00,
    tax: 195.00,
    total: 1695.00
  },
  {
    filename: 'invoice_002.pdf',
    invoiceNo: '002',
    date: '2024-01-16',
    buyer: 'Shenzhen Innovation Co Ltd',
    seller: 'Guangzhou Supplier Co Ltd',
    item: 'Travel Expenses',
    amount: 2800.00,
    tax: 168.00,
    total: 2968.00
  },
  {
    filename: 'invoice_003.pdf',
    invoiceNo: '003',
    date: '2024-01-17',
    buyer: 'Beijing Tech Co Ltd',
    seller: 'Hangzhou Supplier Co Ltd',
    item: 'Consulting Services',
    amount: 5000.00,
    tax: 300.00,
    total: 5300.00
  },
  {
    filename: 'invoice_004.pdf',
    invoiceNo: '004',
    date: '2024-01-18',
    buyer: 'Shanghai Trade Co Ltd',
    seller: 'Beijing Supplier Co Ltd',
    item: 'Office Supplies',
    amount: 3200.00,
    tax: 416.00,
    total: 3616.00
  },
  {
    filename: 'invoice_005.pdf',
    invoiceNo: '005',
    date: '2024-01-19',
    buyer: 'Shenzhen Innovation Co Ltd',
    seller: 'Chengdu Supplier Co Ltd',
    item: 'Training Fees',
    amount: 4500.00,
    tax: 270.00,
    total: 4770.00
  },
  {
    filename: 'invoice_006.pdf',
    invoiceNo: '006',
    date: '2024-01-20',
    buyer: 'Unknown Company',
    seller: 'Wuhan Supplier Co Ltd',
    item: 'Other',
    amount: 1200.00,
    tax: 72.00,
    total: 1272.00
  }
];

// Create invoices directory
const invoicesDir = path.join(__dirname, 'invoices');
if (!fs.existsSync(invoicesDir)) {
  fs.mkdirSync(invoicesDir, { recursive: true });
}

// Generate each PDF
invoices.forEach(invoice => {
  const doc = new jsPDF();
  
  let y = 20;
  const lineHeight = 10;
  
  // Title
  doc.setFontSize(20);
  doc.text('VAT Invoice', 105, y, { align: 'center' });
  y += lineHeight * 2;
  
  // Invoice details
  doc.setFontSize(12);
  doc.text(`Invoice No: ${invoice.invoiceNo}`, 20, y);
  y += lineHeight;
  doc.text(`Date: ${invoice.date}`, 20, y);
  y += lineHeight * 2;
  
  doc.text(`Buyer: ${invoice.buyer}`, 20, y);
  y += lineHeight;
  doc.text(`Seller: ${invoice.seller}`, 20, y);
  y += lineHeight * 2;
  
  doc.text(`Item: ${invoice.item}`, 20, y);
  y += lineHeight;
  doc.text(`Amount: ${invoice.amount.toFixed(2)} CNY`, 20, y);
  y += lineHeight;
  doc.text(`Tax: ${invoice.tax.toFixed(2)} CNY`, 20, y);
  y += lineHeight;
  doc.text(`Total: ${invoice.total.toFixed(2)} CNY`, 20, y);
  
  // Save PDF
  const pdfBuffer = Buffer.from(doc.output('arraybuffer'));
  const filePath = path.join(invoicesDir, invoice.filename);
  fs.writeFileSync(filePath, pdfBuffer);
  console.log(`Created: ${invoice.filename}`);
});

console.log(`\nGenerated ${invoices.length} test PDF invoice files in ${invoicesDir}`);




