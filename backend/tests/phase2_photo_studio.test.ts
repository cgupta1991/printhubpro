import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../src/app';
import { MM_TO_PT, PHOTO_PRESETS, SHEET_TEMPLATES } from '../src/services/photo_studio.service';
import { PDFDocument } from 'pdf-lib';

// Minimal 1x1 transparent PNG buffer
const samplePngBase64 =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

describe('Phase 2 — Professional Photo Studio & Sheet Packing Engine', () => {
  it('1. Millimeter to Point conversion should be mathematically exact (72 / 25.4)', () => {
    // 25.4 mm must equal exactly 72 points (1 inch)
    expect(25.4 * MM_TO_PT).toBeCloseTo(72.0, 5);

    // Indian Passport: 35mm x 45mm
    const passportWidthPt = PHOTO_PRESETS.INDIAN_PASSPORT.widthMm * MM_TO_PT;
    const passportHeightPt = PHOTO_PRESETS.INDIAN_PASSPORT.heightMm * MM_TO_PT;
    expect(passportWidthPt).toBeCloseTo(99.21, 1);
    expect(passportHeightPt).toBeCloseTo(127.56, 1);
  });

  it('2. GET /api/v1/studio/photo/presets should return presets and sheet templates', async () => {
    const res = await request(app).get('/api/v1/studio/photo/presets');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    const presetIds = res.body.data.presets.map((p: any) => p.id);
    expect(presetIds).toContain('INDIAN_PASSPORT');
    expect(presetIds).toContain('US_VISA');
    expect(presetIds).toContain('STAMP_SIZE');

    const templateIds = res.body.data.sheetTemplates.map((t: any) => t.id);
    expect(templateIds).toContain('SHEET_4X6_8_PHOTOS');
    expect(templateIds).toContain('SHEET_A4_16_PHOTOS');
  });

  it('3. POST /api/v1/studio/photo/render-sheet should pack 8 passport photos on 4x6 inch paper', async () => {
    const res = await request(app).post('/api/v1/studio/photo/render-sheet').send({
      presetId: 'INDIAN_PASSPORT',
      sheetTemplateId: 'SHEET_4X6_8_PHOTOS',
      copies: 8,
      addCutGuides: true,
      imageBase64: samplePngBase64,
    });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.photosPlaced).toBe(8);

    // 4x6 inch in points: 288 x 432 pt
    expect(res.body.data.pageWidthPt).toBe(288);
    expect(res.body.data.pageHeightPt).toBe(432);

    // Inspect actual generated PDF bytes
    const pdfBuffer = Buffer.from(res.body.data.pdfBase64, 'base64');
    const pdfDoc = await PDFDocument.load(pdfBuffer);
    expect(pdfDoc.getPageCount()).toBe(1);

    const page = pdfDoc.getPage(0);
    const { width, height } = page.getSize();
    expect(width).toBe(288);
    expect(height).toBe(432);
  });

  it('4. POST /api/v1/studio/photo/render-sheet should pack 16 photos on standard A4 paper', async () => {
    const res = await request(app).post('/api/v1/studio/photo/render-sheet').send({
      presetId: 'INDIAN_PASSPORT',
      sheetTemplateId: 'SHEET_A4_16_PHOTOS',
      copies: 16,
      imageBase64: samplePngBase64,
    });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.photosPlaced).toBe(16);

    // Verify A4 dimensions
    const pdfBuffer = Buffer.from(res.body.data.pdfBase64, 'base64');
    const pdfDoc = await PDFDocument.load(pdfBuffer);
    const page = pdfDoc.getPage(0);
    const { width, height } = page.getSize();
    expect(width).toBeCloseTo(595.28, 1);
    expect(height).toBeCloseTo(841.89, 1);
  });

  it('5. Render Sheet should reject missing image data with 400 Bad Request', async () => {
    const res = await request(app)
      .post('/api/v1/studio/photo/render-sheet')
      .send({ presetId: 'INDIAN_PASSPORT' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('6. Render Sheet should prevent physical overflow for 2x2 inch US Visa on 4x6 paper and support 1-photo 4x6 Postcard mode', async () => {
    const visaRes = await request(app).post('/api/v1/studio/photo/render-sheet').send({
      presetId: 'US_VISA',
      sheetTemplateId: 'SHEET_4X6_8_PHOTOS',
      copies: 8,
      imageBase64: samplePngBase64,
    });
    expect(visaRes.status).toBe(200);
    expect(visaRes.body.data.photosPlaced).toBe(6);

    const postcardRes = await request(app).post('/api/v1/studio/photo/render-sheet').send({
      presetId: 'PHOTO_4X6',
      sheetTemplateId: 'SHEET_4X6_SINGLE',
      copies: 1,
      imageBase64: samplePngBase64,
    });
    expect(postcardRes.status).toBe(200);
    expect(postcardRes.body.data.photosPlaced).toBe(1);
    expect(postcardRes.body.data.pageWidthPt).toBe(288);
    expect(postcardRes.body.data.pageHeightPt).toBe(432);
  });
});
