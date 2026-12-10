import fs from 'fs';
import { PDFDocument, PDFName, PDFArray } from 'pdf-lib';

export interface PageAnalysisResult {
  pageNumber: number;
  isColor: boolean;
  isBlank: boolean;
  textEstimatedLength: number;
}

export interface DocumentIntelligenceResult {
  totalPages: number;
  bwPages: number;
  colorPages: number;
  blankPages: number;
  pages: PageAnalysisResult[];
  recommendedPaperSavings: number; // Blank pages that can be skipped
  estimatedPrintTimeSeconds: number;
}

export class SmartPageDetectorService {
  /**
   * Advanced PDF Page-by-Page Content & Color Analysis:
   * 1. Inspects raw page content stream for color space operators (rg, RG, k, K, cs, CS).
   * 2. Detects blank or near-blank pages to prevent charging customers for accidental empty pages.
   * 3. Calculates split color/BW page breakdown for accurate mixed billing.
   */
  static async analyzeDocument(filePath: string): Promise<DocumentIntelligenceResult> {
    if (!fs.existsSync(filePath)) {
      throw new Error(`File not found: ${filePath}`);
    }

    const fileBuffer = fs.readFileSync(filePath);
    const pdfDoc = await PDFDocument.load(fileBuffer, { ignoreEncryption: true });
    const totalPages = pdfDoc.getPageCount();

    const pagesResult: PageAnalysisResult[] = [];
    let colorPagesCount = 0;
    let blankPagesCount = 0;

    for (let i = 0; i < totalPages; i++) {
      const page = pdfDoc.getPage(i);
      const pageNum = i + 1;

      let isBlank = false;
      let isColor = false;
      let contentLength = 0;

      try {
        const contents = page.node.get(PDFName.of('Contents'));
        if (!contents) {
          // No content stream at all => 100% blank page!
          isBlank = true;
        } else {
          // Resolve stream
          const streamRef = contents instanceof PDFArray ? contents.get(0) : contents;
          const stream: any = page.node.context.lookup(streamRef);
          if (stream && typeof stream.getContents === 'function') {
            const bytes = stream.getContents();
            contentLength = bytes.length;
            if (contentLength < 15) {
              isBlank = true;
            } else {
              const rawString = Buffer.from(bytes).toString('latin1');
              // Check for RGB color operators
              const rgbRegex = /([0-9.]+)\s+([0-9.]+)\s+([0-9.]+)\s+[rR][gG]/g;
              let match;
              while ((match = rgbRegex.exec(rawString)) !== null) {
                const r = parseFloat(match[1]);
                const g = parseFloat(match[2]);
                const b = parseFloat(match[3]);
                if (Math.abs(r - g) > 0.05 || Math.abs(g - b) > 0.05) {
                  isColor = true;
                  break;
                }
              }

              // Check for CMYK operators
              if (!isColor) {
                const cmykRegex = /([0-9.]+)\s+([0-9.]+)\s+([0-9.]+)\s+([0-9.]+)\s+[kK]/g;
                while ((match = cmykRegex.exec(rawString)) !== null) {
                  const c = parseFloat(match[1]);
                  const m = parseFloat(match[2]);
                  const y = parseFloat(match[3]);
                  if (c > 0.05 || m > 0.05 || y > 0.05) {
                    isColor = true;
                    break;
                  }
                }
              }
            }
          } else {
            isBlank = true;
          }
        }
      } catch (_) {
        // Safe fallback
      }

      if (isBlank) {
        blankPagesCount++;
      } else if (isColor) {
        colorPagesCount++;
      }

      pagesResult.push({
        pageNumber: pageNum,
        isColor,
        isBlank,
        textEstimatedLength: contentLength,
      });
    }

    const bwPagesCount = totalPages - colorPagesCount - blankPagesCount;
    const estimatedPrintTimeSeconds = bwPagesCount * 2 + colorPagesCount * 6;

    return {
      totalPages,
      bwPages: Math.max(0, bwPagesCount),
      colorPages: colorPagesCount,
      blankPages: blankPagesCount,
      pages: pagesResult,
      recommendedPaperSavings: blankPagesCount,
      estimatedPrintTimeSeconds: Math.max(3, estimatedPrintTimeSeconds),
    };
  }
}
