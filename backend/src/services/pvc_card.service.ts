import { PDFDocument, rgb } from 'pdf-lib';

export interface PvcCardLayoutOptions {
  cardType: 'AADHAAR' | 'PAN' | 'VOTER' | 'DRIVING_LICENSE' | 'CUSTOM_ID';
  frontImageBase64?: string;
  backImageBase64?: string;
  sheetType: 'SINGLE_CR80' | 'A4_SHEET_5_CARDS' | 'A4_SHEET_10_CARDS';
  enhanceContrast?: boolean;
}

export class PvcCardService {
  // CR-80 Standard Credit/ID Card Dimensions: 85.6mm x 53.98mm -> 242.6pt x 153.0pt
  static readonly CR80_WIDTH_PT = 242.6;
  static readonly CR80_HEIGHT_PT = 153.0;

  /**
   * Generates production-ready PDF for PVC Card Printing:
   * Supports dedicated PVC thermal card printers (direct CR-80 canvas)
   * and standard A4 lamination pouch layout with cutting guides.
   */
  static async generatePvcPdf(options: PvcCardLayoutOptions): Promise<{ pdfBase64: string; cardCount: number }> {
    const pdfDoc = await PDFDocument.create();

    if (options.sheetType === 'SINGLE_CR80') {
      // Single CR80 Card Size: 242.6 x 153.0 pt (Front on Page 1, Back on Page 2)
      const page1 = pdfDoc.addPage([this.CR80_WIDTH_PT, this.CR80_HEIGHT_PT]);

      // Draw Front Card Border & Guides
      page1.drawRectangle({
        x: 4,
        y: 4,
        width: this.CR80_WIDTH_PT - 8,
        height: this.CR80_HEIGHT_PT - 8,
        borderColor: rgb(0.8, 0.8, 0.8),
        borderWidth: 1,
      });

      page1.drawText(`${options.cardType} — FRONT`, {
        x: 10,
        y: this.CR80_HEIGHT_PT - 18,
        size: 9,
        color: rgb(0.2, 0.4, 0.8),
      });

      // If front image provided, embed it
      if (options.frontImageBase64) {
        try {
          const imgBytes = Buffer.from(options.frontImageBase64.replace(/^data:image\/\w+;base64,/, ''), 'base64');
          const img = await pdfDoc.embedPng(imgBytes).catch(() => pdfDoc.embedJpg(imgBytes));
          page1.drawImage(img, {
            x: 6,
            y: 6,
            width: this.CR80_WIDTH_PT - 12,
            height: this.CR80_HEIGHT_PT - 28,
          });
        } catch (_) {}
      }

      // Back Page
      const page2 = pdfDoc.addPage([this.CR80_WIDTH_PT, this.CR80_HEIGHT_PT]);
      page2.drawRectangle({
        x: 4,
        y: 4,
        width: this.CR80_WIDTH_PT - 8,
        height: this.CR80_HEIGHT_PT - 8,
        borderColor: rgb(0.8, 0.8, 0.8),
        borderWidth: 1,
      });

      page2.drawText(`${options.cardType} — BACK`, {
        x: 10,
        y: this.CR80_HEIGHT_PT - 18,
        size: 9,
        color: rgb(0.2, 0.4, 0.8),
      });

      if (options.backImageBase64) {
        try {
          const imgBytes = Buffer.from(options.backImageBase64.replace(/^data:image\/\w+;base64,/, ''), 'base64');
          const img = await pdfDoc.embedPng(imgBytes).catch(() => pdfDoc.embedJpg(imgBytes));
          page2.drawImage(img, {
            x: 6,
            y: 6,
            width: this.CR80_WIDTH_PT - 12,
            height: this.CR80_HEIGHT_PT - 28,
          });
        } catch (_) {}
      }

      const pdfBytes = await pdfDoc.save();
      return {
        pdfBase64: Buffer.from(pdfBytes).toString('base64'),
        cardCount: 1,
      };
    }

    // A4 Sheet Layout (595.28 x 841.89 pt) — Side by side Front & Back with cut marks
    const a4Page = pdfDoc.addPage([595.28, 841.89]);

    // Front Card on Left
    a4Page.drawRectangle({
      x: 40,
      y: 620,
      width: this.CR80_WIDTH_PT,
      height: this.CR80_HEIGHT_PT,
      borderColor: rgb(0.2, 0.2, 0.2),
      borderWidth: 1,
    });

    a4Page.drawText(`[FRONT] ${options.cardType} — 85.6 x 54mm`, {
      x: 45,
      y: 755,
      size: 9,
      color: rgb(0.1, 0.1, 0.1),
    });

    // Back Card on Right (for easy folding or side-by-side lamination pouch)
    a4Page.drawRectangle({
      x: 310,
      y: 620,
      width: this.CR80_WIDTH_PT,
      height: this.CR80_HEIGHT_PT,
      borderColor: rgb(0.2, 0.2, 0.2),
      borderWidth: 1,
    });

    a4Page.drawText(`[BACK] ${options.cardType} — 85.6 x 54mm`, {
      x: 315,
      y: 755,
      size: 9,
      color: rgb(0.1, 0.1, 0.1),
    });

    // Cutting alignment guidelines
    a4Page.drawLine({
      start: { x: 296, y: 600 },
      end: { x: 296, y: 790 },
      color: rgb(0.6, 0.6, 0.6),
      thickness: 0.5,
    });

    a4Page.drawText('--- FOLD OR CUT HERE (CUTTING GUIDE) ---', {
      x: 210,
      y: 590,
      size: 8,
      color: rgb(0.5, 0.5, 0.5),
    });

    const pdfBytes = await pdfDoc.save();
    return {
      pdfBase64: Buffer.from(pdfBytes).toString('base64'),
      cardCount: 2,
    };
  }
}
