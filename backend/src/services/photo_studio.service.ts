import { PDFDocument, rgb } from 'pdf-lib';

export interface PhotoPreset {
  id: string;
  name: string;
  nameHi: string;
  widthMm: number;
  heightMm: number;
  dpi: number;
}

export interface SheetTemplate {
  id: string;
  name: string;
  paperSize: 'PHOTO_4X6' | 'A4';
  widthPt: number;
  heightPt: number;
  maxPhotos: number;
  grid: { rows: number; cols: number };
}

// 1 mm in PDF points (72 points per inch, 25.4 mm per inch)
export const MM_TO_PT = 72 / 25.4;

export const PHOTO_PRESETS: Record<string, PhotoPreset> = {
  INDIAN_PASSPORT: {
    id: 'INDIAN_PASSPORT',
    name: 'Indian Passport / PAN Card (35x45mm)',
    nameHi: 'भारतीय पासपोर्ट / पैन कार्ड (35x45mm)',
    widthMm: 35,
    heightMm: 45,
    dpi: 300,
  },
  US_VISA: {
    id: 'US_VISA',
    name: 'US / International Visa (2x2 inch)',
    nameHi: 'यूएस / विदेशी वीज़ा (2x2 इंच)',
    widthMm: 50.8,
    heightMm: 50.8,
    dpi: 300,
  },
  STAMP_SIZE: {
    id: 'STAMP_SIZE',
    name: 'Stamp Size Photo (20x25mm)',
    nameHi: 'स्टाम्प साइज फोटो (20x25mm)',
    widthMm: 20,
    heightMm: 25,
    dpi: 300,
  },
  PHOTO_4X6: {
    id: 'PHOTO_4X6',
    name: '4x6 Postcard Photo (102x152mm)',
    nameHi: '4x6 पोस्टकार्ड फोटो (102x152mm)',
    widthMm: 101.6,
    heightMm: 152.4,
    dpi: 300,
  },
};

export const SHEET_TEMPLATES: Record<string, SheetTemplate> = {
  SHEET_4X6_8_PHOTOS: {
    id: 'SHEET_4X6_8_PHOTOS',
    name: '4x6 Sheet (8 Passport Photos - 2x4 Grid)',
    paperSize: 'PHOTO_4X6',
    widthPt: 4 * 72, // 288 pt
    heightPt: 6 * 72, // 432 pt
    maxPhotos: 8,
    grid: { rows: 4, cols: 2 },
  },
  SHEET_A4_16_PHOTOS: {
    id: 'SHEET_A4_16_PHOTOS',
    name: 'A4 Sheet (16 Passport Photos - 4x4 Grid)',
    paperSize: 'A4',
    widthPt: 595.28,
    heightPt: 841.89,
    maxPhotos: 16,
    grid: { rows: 4, cols: 4 },
  },
  SHEET_A4_32_PHOTOS: {
    id: 'SHEET_A4_32_PHOTOS',
    name: 'A4 Sheet (32 Stamp Photos - 8x4 Grid)',
    paperSize: 'A4',
    widthPt: 595.28,
    heightPt: 841.89,
    maxPhotos: 32,
    grid: { rows: 8, cols: 4 },
  },
};

export interface RenderSheetOptions {
  imageBuffer: Buffer;
  imageMime: 'image/jpeg' | 'image/png';
  presetId: string;
  sheetTemplateId: string;
  copies?: number;
  addCutGuides?: boolean;
}

export class PhotoStudioService {
  /**
   * Generates a physical print-ready PDF with exact millimeter dimensions and cut guides
   */
  static async renderPhotoSheet(options: RenderSheetOptions): Promise<{
    pdfBytes: Uint8Array;
    pageWidthPt: number;
    pageHeightPt: number;
    photoWidthPt: number;
    photoHeightPt: number;
    photosPlaced: number;
  }> {
    const preset = PHOTO_PRESETS[options.presetId] || PHOTO_PRESETS.INDIAN_PASSPORT;
    const template = SHEET_TEMPLATES[options.sheetTemplateId] || SHEET_TEMPLATES.SHEET_4X6_8_PHOTOS;

    const pdfDoc = await PDFDocument.create();

    // Embed the photo (JPEG or PNG)
    let embeddedImage;
    if (options.imageMime === 'image/png') {
      embeddedImage = await pdfDoc.embedPng(options.imageBuffer);
    } else {
      embeddedImage = await pdfDoc.embedJpg(options.imageBuffer);
    }

    // Exact photo dimensions in points
    const photoWidthPt = preset.widthMm * MM_TO_PT;
    const photoHeightPt = preset.heightMm * MM_TO_PT;

    // Create page with exact template dimensions
    const page = pdfDoc.addPage([template.widthPt, template.heightPt]);

    const { rows, cols } = template.grid;
    const totalCount = Math.min(options.copies || template.maxPhotos, template.maxPhotos);

    // Compute margins and spacing
    const availableWidth = template.widthPt;
    const availableHeight = template.heightPt;

    const totalGridWidth = cols * photoWidthPt;
    const totalGridHeight = rows * photoHeightPt;

    const horizontalMargin = Math.max(10, (availableWidth - totalGridWidth) / (cols + 1));
    const verticalMargin = Math.max(10, (availableHeight - totalGridHeight) / (rows + 1));

    let photosPlaced = 0;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (photosPlaced >= totalCount) break;

        const x = horizontalMargin + c * (photoWidthPt + horizontalMargin);
        // PDF coordinates originate at bottom-left
        const y = availableHeight - (verticalMargin + (r + 1) * photoHeightPt + r * verticalMargin);

        // Draw image
        page.drawImage(embeddedImage, {
          x,
          y,
          width: photoWidthPt,
          height: photoHeightPt,
        });

        // Optional cutting guides (subtle 0.5pt light border around each photo)
        if (options.addCutGuides !== false) {
          page.drawRectangle({
            x: x - 0.5,
            y: y - 0.5,
            width: photoWidthPt + 1,
            height: photoHeightPt + 1,
            borderColor: rgb(0.8, 0.8, 0.8),
            borderWidth: 0.5,
          });
        }

        photosPlaced++;
      }
    }

    const pdfBytes = await pdfDoc.save();

    return {
      pdfBytes,
      pageWidthPt: template.widthPt,
      pageHeightPt: template.heightPt,
      photoWidthPt,
      photoHeightPt,
      photosPlaced,
    };
  }
}
