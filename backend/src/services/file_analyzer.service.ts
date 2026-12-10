import fs from 'fs';
import { PDFDocument } from 'pdf-lib';

export interface AnalyzedFile {
  pageCount: number;
  mimeType: string;
  sizeBytes: number;
}

export class FileAnalyzerService {
  /**
   * Analyzes an uploaded file to extract real page counts and metadata
   */
  static async analyzeFile(filePath: string, originalMime: string): Promise<AnalyzedFile> {
    const stats = fs.statSync(filePath);
    const sizeBytes = stats.size;

    if (originalMime === 'application/pdf') {
      try {
        const fileBuffer = fs.readFileSync(filePath);
        const pdfDoc = await PDFDocument.load(fileBuffer, { ignoreEncryption: true });
        const pageCount = pdfDoc.getPageCount();
        return {
          pageCount: Math.max(1, pageCount),
          mimeType: 'application/pdf',
          sizeBytes,
        };
      } catch (err: any) {
        // Fallback: estimate or basic scan
        return {
          pageCount: 1,
          mimeType: 'application/pdf',
          sizeBytes,
        };
      }
    }

    // Images are single-page documents
    if (originalMime.startsWith('image/')) {
      return {
        pageCount: 1,
        mimeType: originalMime,
        sizeBytes,
      };
    }

    // Plain text / CSV page count estimate
    if (originalMime === 'text/plain' || originalMime === 'text/csv') {
      try {
        const text = fs.readFileSync(filePath, 'utf8');
        const lines = text.split(/\r?\n/);
        const pageCount = Math.max(1, Math.ceil(lines.length / 45));
        return {
          pageCount,
          mimeType: originalMime,
          sizeBytes,
        };
      } catch {
        return { pageCount: 1, mimeType: originalMime, sizeBytes };
      }
    }

    // Default fallback
    return {
      pageCount: 1,
      mimeType: originalMime,
      sizeBytes,
    };
  }
}
