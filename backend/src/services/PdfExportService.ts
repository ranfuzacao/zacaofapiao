import { PDFDocument, PageSizes } from 'pdf-lib';
import * as fs from 'fs/promises';

interface Slot {
  x: number;
  y: number;
  width: number;
  height: number;
}

const MARGIN = 20;
const GAP = 10;

function getSlots(perPage: 2 | 4, pageWidth: number, pageHeight: number): Slot[] {
  if (perPage === 2) {
    const slotW = pageWidth - MARGIN * 2;
    const slotH = (pageHeight - MARGIN * 2 - GAP) / 2;
    return [
      { x: MARGIN, y: pageHeight - MARGIN - slotH, width: slotW, height: slotH },
      { x: MARGIN, y: MARGIN, width: slotW, height: slotH },
    ];
  }
  // 4 per page: 2x2 grid
  const slotW = (pageWidth - MARGIN * 2 - GAP) / 2;
  const slotH = (pageHeight - MARGIN * 2 - GAP) / 2;
  return [
    { x: MARGIN, y: pageHeight - MARGIN - slotH, width: slotW, height: slotH },
    { x: MARGIN + slotW + GAP, y: pageHeight - MARGIN - slotH, width: slotW, height: slotH },
    { x: MARGIN, y: MARGIN, width: slotW, height: slotH },
    { x: MARGIN + slotW + GAP, y: MARGIN, width: slotW, height: slotH },
  ];
}

export async function exportInvoicesPdf(
  invoicePaths: string[],
  perPage: 2 | 4 = 2,
): Promise<Buffer> {
  const outputDoc = await PDFDocument.create();
  const [a4Width, a4Height] = PageSizes.A4;
  const slots = getSlots(perPage, a4Width, a4Height);

  for (let i = 0; i < invoicePaths.length; i += perPage) {
    const batch = invoicePaths.slice(i, i + perPage);
    const page = outputDoc.addPage([a4Width, a4Height]);

    for (let j = 0; j < batch.length; j++) {
      const filePath = batch[j];
      try {
        const srcBytes = await fs.readFile(filePath);
        const srcDoc = await PDFDocument.load(srcBytes);
        const srcPages = srcDoc.getPages();
        if (srcPages.length === 0) continue;

        const embeddedPages = await outputDoc.embedPages(srcPages);
        const slot = slots[j];

        for (const ep of embeddedPages) {
          const epWidth = ep.width;
          const epHeight = ep.height;
          const scaleX = slot.width / epWidth;
          const scaleY = slot.height / epHeight;
          const scale = Math.min(scaleX, scaleY);

          const drawW = epWidth * scale;
          const drawH = epHeight * scale;
          const offsetX = slot.x + (slot.width - drawW) / 2;
          const offsetY = slot.y + (slot.height - drawH) / 2;

          page.drawPage(ep, {
            x: offsetX,
            y: offsetY,
            width: drawW,
            height: drawH,
          });
        }
      } catch (err) {
        console.error(`嵌入发票PDF失败: ${filePath}`, err);
      }
    }
  }

  const pdfBytes = await outputDoc.save();
  return Buffer.from(pdfBytes);
}
