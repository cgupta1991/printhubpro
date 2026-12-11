  import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../src/app';
import { PDFDocument } from 'pdf-lib';
import sharp from 'sharp';
import { DocumentStudioService } from '../src/services/document_studio.service';
import { PricingService, DEFAULT_RATE_CARD } from '../src/services/pricing.service';
import prisma from '../src/lib/prisma';

describe('Phase 3 — Document Studio & Cyber Cafe Toolkit', () => {
  it('1. PDF Merge should combine two 2-page PDFs into one 4-page PDF', async () => {
    // Generate 2 PDFs with 2 pages each
    const doc1 = await PDFDocument.create();
    doc1.addPage([595, 842]);
    doc1.addPage([595, 842]);
    const pdfBytes1 = await doc1.save();

    const doc2 = await PDFDocument.create();
    doc2.addPage([595, 842]);
    doc2.addPage([595, 842]);
    const pdfBytes2 = await doc2.save();

    const res = await request(app)
      .post('/api/v1/studio/document/pdf/merge')
      .attach('files', Buffer.from(pdfBytes1), 'file1.pdf')
      .attach('files', Buffer.from(pdfBytes2), 'file2.pdf');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    const mergedBuffer = Buffer.from(res.body.data.pdfBase64, 'base64');
    const mergedDoc = await PDFDocument.load(mergedBuffer);
    expect(mergedDoc.getPageCount()).toBe(4);
  });

  it('2. PDF Split should extract specific page from a 3-page PDF', async () => {
    const doc = await PDFDocument.create();
    doc.addPage([595, 842]);
    doc.addPage([595, 842]);
    doc.addPage([595, 842]);
    const pdfBytes = await doc.save();

    const res = await request(app)
      .post('/api/v1/studio/document/pdf/split')
      .attach('file', Buffer.from(pdfBytes), 'document.pdf')
      .field('pages', '1'); // extract 2nd page (index 1)

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    const splitBuffer = Buffer.from(res.body.data.pdfBase64, 'base64');
    const splitDoc = await PDFDocument.load(splitBuffer);
    expect(splitDoc.getPageCount()).toBe(1);
  });

  it('3. PDF Rotate should rotate target page by 90 degrees', async () => {
    const doc = await PDFDocument.create();
    doc.addPage([595, 842]);
    const pdfBytes = await doc.save();

    const res = await request(app)
      .post('/api/v1/studio/document/pdf/rotate')
      .attach('file', Buffer.from(pdfBytes), 'rotate_me.pdf')
      .field('angle', '90');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    const rotatedBuffer = Buffer.from(res.body.data.pdfBase64, 'base64');
    const rotatedDoc = await PDFDocument.load(rotatedBuffer);
    const page = rotatedDoc.getPage(0);
    expect(page.getRotation().angle).toBe(90);
  });

  it('4. Images to PDF should compile 2 images into a 2-page PDF document', async () => {
    // Generate 2 sample PNG buffers
    const img1 = await sharp({
      create: { width: 400, height: 400, channels: 3, background: { r: 255, g: 0, b: 0 } },
    })
      .png()
      .toBuffer();

    const img2 = await sharp({
      create: { width: 400, height: 400, channels: 3, background: { r: 0, g: 255, b: 0 } },
    })
      .png()
      .toBuffer();

    const res = await request(app)
      .post('/api/v1/studio/document/images-to-pdf')
      .attach('images', img1, 'img1.png')
      .attach('images', img2, 'img2.png');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.pageCount).toBe(2);

    const pdfBuffer = Buffer.from(res.body.data.pdfBase64, 'base64');
    const pdfDoc = await PDFDocument.load(pdfBuffer);
    expect(pdfDoc.getPageCount()).toBe(2);
  });

  it('5. Sarkari Exam Resizer should constrain photo to 200x230 px and <= 50KB', async () => {
    const largeImg = await sharp({
      create: { width: 1200, height: 1200, channels: 3, background: { r: 100, g: 150, b: 200 } },
    })
      .jpeg({ quality: 100 })
      .toBuffer();

    const res = await request(app)
      .post('/api/v1/studio/document/resize-exam-asset')
      .attach('image', largeImg, 'passport.jpg')
      .field('preset', 'SSC_PHOTO'); // target: 200x230, max 50KB

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.width).toBe(200);
    expect(res.body.data.height).toBe(230);
    expect(res.body.data.sizeKb).toBeLessThanOrEqual(50);
  });

  it('6. Sarkari Exam Resizer should constrain signature to 140x60 px and <= 20KB', async () => {
    const sigImg = await sharp({
      create: { width: 800, height: 400, channels: 3, background: { r: 255, g: 255, b: 255 } },
    })
      .jpeg()
      .toBuffer();

    const res = await request(app)
      .post('/api/v1/studio/document/resize-exam-asset')
      .attach('image', sigImg, 'signature.jpg')
      .field('preset', 'SSC_SIGNATURE'); // target: 140x60, max 20KB

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.width).toBe(140);
    expect(res.body.data.height).toBe(60);
    expect(res.body.data.sizeKb).toBeLessThanOrEqual(20);
  });

  it('7. Generate Resume should produce valid A4 PDF with structured sections', async () => {
    const res = await request(app)
      .post('/api/v1/studio/document/generate-resume')
      .send({
        fullName: 'Vikram Aditya Sharma',
        phone: '+91 98765 43210',
        email: 'vikram.sharma@example.com',
        address: 'MG Road, Bhopal, MP',
        summary: 'Experienced Accountant with 3 years in GST filing and inventory management.',
        education: [
          { degree: 'B.Com (Honours)', institution: 'Bhopal University', year: '2023' },
        ],
        experience: [
          { role: 'Junior Accountant', company: 'Shree Enterprises', duration: '2023-2025' },
        ],
        skills: ['Tally Prime', 'MS Excel', 'GST Filing', 'Bookkeeping'],
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    const pdfBuffer = Buffer.from(res.body.data.pdfBase64, 'base64');
    const pdfDoc = await PDFDocument.load(pdfBuffer);
    expect(pdfDoc.getPageCount()).toBe(1);

    const page = pdfDoc.getPage(0);
    const { width, height } = page.getSize();
    expect(width).toBeCloseTo(595.28, 1);
    expect(height).toBeCloseTo(841.89, 1);
  });

  it('8. Smart Auto-Crop should strip unwanted brown wooden desk background around a white ID card', async () => {
    // 1000x800 brown desk with a 420x260 white ID card + blue header inside
    const cardSvg = `<svg width="420" height="260" xmlns="http://www.w3.org/2000/svg">
      <rect width="420" height="260" rx="16" fill="#FFFFFF" stroke="#94A3B8" stroke-width="3"/>
      <rect x="20" y="20" width="380" height="36" fill="#F97316"/>
      <rect x="25" y="75" width="90" height="110" fill="#334155"/>
      <rect x="135" y="80" width="240" height="22" fill="#0F172A"/>
      <rect x="135" y="120" width="180" height="18" fill="#475569"/>
      <rect x="290" y="165" width="75" height="75" fill="#0F172A"/>
    </svg>`;
    const cardPng = await sharp(Buffer.from(cardSvg)).png().toBuffer();

    const fullPhoto = await sharp({
      create: { width: 1000, height: 800, channels: 3, background: { r: 126, g: 82, b: 54 } },
    })
      .composite([{ input: cardPng, left: 290, top: 270 }])
      .jpeg({ quality: 92 })
      .toBuffer();

    const cropRes = await DocumentStudioService.autoCropImageBuffer(fullPhoto);
    expect(cropRes.cropped).toBe(true);
    expect(cropRes.removedAreaPercent).toBeGreaterThanOrEqual(50);
    expect(cropRes.width).toBeGreaterThanOrEqual(400);
    expect(cropRes.width).toBeLessThan(520);
    expect(cropRes.height).toBeGreaterThanOrEqual(240);
    expect(cropRes.height).toBeLessThan(350);
  });

  it('9. Smart Auto-Crop should trim huge white scanner padding around a small colored receipt', async () => {
    const receiptPng = await sharp({
      create: { width: 320, height: 480, channels: 3, background: { r: 30, g: 41, b: 59 } },
    })
      .png()
      .toBuffer();

    const scannedPage = await sharp({
      create: { width: 1200, height: 1600, channels: 3, background: { r: 252, g: 252, b: 252 } },
    })
      .composite([{ input: receiptPng, left: 440, top: 560 }])
      .jpeg({ quality: 92 })
      .toBuffer();

    const cropRes = await DocumentStudioService.autoCropImageBuffer(scannedPage);
    expect(cropRes.cropped).toBe(true);
    expect(cropRes.removedAreaPercent).toBeGreaterThanOrEqual(75);
    expect(cropRes.width).toBeGreaterThanOrEqual(310);
    expect(cropRes.width).toBeLessThan(400);
    expect(cropRes.height).toBeGreaterThanOrEqual(470);
    expect(cropRes.height).toBeLessThan(560);
  });

  it('10. Smart Auto-Crop should protect full-bleed textured documents reaching edge-to-edge', async () => {
    // Checkerboard high-detail full-bleed pattern extending cleanly to every border
    const fullSvg = `<svg width="600" height="400" xmlns="http://www.w3.org/2000/svg">
      <rect width="600" height="400" fill="#FFFFFF"/>
      ${Array.from({ length: 20 })
        .map((_, r) =>
          `<rect x="4" y="${r * 20 + 2}" width="592" height="10" fill="${r % 2 === 0 ? '#0F172A' : '#2563EB'}"/>`
        )
        .join('')}
    </svg>`;
    const fullBuf = await sharp(Buffer.from(fullSvg)).jpeg({ quality: 92 }).toBuffer();

    const cropRes = await DocumentStudioService.autoCropImageBuffer(fullBuf);
    expect(cropRes.cropped).toBe(false);
    expect(cropRes.removedAreaPercent).toBe(0);
  });

  it('11. POST /api/v1/public/auto-adjust-file with photo on table should auto-crop and fit to A4 @ 300 DPI', async () => {
    const sheetPng = await sharp({
      create: { width: 500, height: 320, channels: 3, background: { r: 255, g: 255, b: 255 } },
    })
      .png()
      .toBuffer();

    const deskPhoto = await sharp({
      create: { width: 1000, height: 800, channels: 3, background: { r: 65, g: 85, b: 115 } },
    })
      .composite([{ input: sheetPng, left: 250, top: 240 }])
      .jpeg({ quality: 90 })
      .toBuffer();

    const res = await request(app)
      .post('/api/v1/public/auto-adjust-file')
      .attach('file', deskPhoto, 'desk_note.jpg')
      .field('paperSize', 'A4')
      .field('orientation', 'AUTO')
      .field('autoCrop', 'true');

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.autoCropped).toBe(true);
    expect(res.body.data.removedAreaPercent).toBeGreaterThanOrEqual(45);
    // Cropped 500x320 card is landscape, so detected orientation flips to LANDSCAPE!
    expect(res.body.data.detectedOrientation).toBe('LANDSCAPE');

    const dlRes = await request(app).get(
      `/api/v1/public/files/${res.body.data.fileId}/download`
    );
    expect(dlRes.status).toBe(200);
  });

  it('12. POST /api/v1/public/upload?autoCrop=true should auto-crop unwanted background', async () => {
    const innerBox = await sharp({
      create: { width: 300, height: 300, channels: 3, background: { r: 220, g: 38, b: 38 } },
    })
      .png()
      .toBuffer();

    const paddedPhoto = await sharp({
      create: { width: 900, height: 900, channels: 3, background: { r: 20, g: 20, b: 20 } },
    })
      .composite([{ input: innerBox, left: 300, top: 300 }])
      .jpeg({ quality: 92 })
      .toBuffer();

    const res = await request(app)
      .post('/api/v1/public/upload?autoCrop=true')
      .attach('file', paddedPhoto, 'bordered_card.jpg');

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.autoCropped).toBe(true);
    expect(res.body.data.removedAreaPercent).toBeGreaterThanOrEqual(70);
  });

  it('13. Smart Auto-Crop should strip uneven shadowed desk & ignore stray corner dust speck', async () => {
    const deskSvg = `<svg width="1000" height="800" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="deskShadow" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#8A5A3B"/>
          <stop offset="55%" stop-color="#694129"/>
          <stop offset="100%" stop-color="#3F2415"/>
        </linearGradient>
      </defs>
      <rect width="1000" height="800" fill="url(#deskShadow)"/>
      <rect x="25" y="25" width="12" height="12" fill="#E2E8F0"/>
      <rect x="280" y="250" width="440" height="300" rx="8" fill="#F8FAFC"/>
      <rect x="310" y="285" width="260" height="22" fill="#0F172A"/>
      <rect x="310" y="330" width="320" height="14" fill="#334155"/>
      <rect x="310" y="360" width="240" height="14" fill="#334155"/>
      <circle cx="620" cy="465" r="36" fill="#1D4ED8"/>
    </svg>`;
    const buf = await sharp(Buffer.from(deskSvg)).jpeg({ quality: 90 }).toBuffer();

    const cropRes = await DocumentStudioService.autoCropImageBuffer(buf);
    expect(cropRes.cropped).toBe(true);
    expect(cropRes.removedAreaPercent).toBeGreaterThanOrEqual(50);
    expect(cropRes.width).toBeGreaterThanOrEqual(420);
    expect(cropRes.width).toBeLessThan(540);
    expect(cropRes.height).toBeGreaterThanOrEqual(280);
    expect(cropRes.height).toBeLessThan(390);
  });

  it('14. Smart Auto-Crop should detect bright paper note centered on a dark textured bedsheet', async () => {
    const stripes = Array.from({ length: 40 })
      .map(
        (_, i) =>
          `<rect x="${i * 25}" y="0" width="12" height="800" fill="${
            i % 2 === 0 ? '#271E30' : '#4C3D5C'
          }"/>`
      )
      .join('');
    const hStripes = Array.from({ length: 32 })
      .map(
        (_, j) =>
          `<rect x="0" y="${j * 25}" width="1000" height="8" fill="#1F1627" fill-opacity="0.45"/>`
      )
      .join('');

    const bedsheetSvg = `<svg width="1000" height="800" xmlns="http://www.w3.org/2000/svg">
      <rect width="1000" height="800" fill="#372B44"/>
      ${stripes}
      ${hStripes}
      <rect x="270" y="230" width="460" height="340" rx="6" fill="#FAFAF8"/>
      <rect x="305" y="270" width="320" height="20" fill="#111827"/>
      <rect x="305" y="310" width="380" height="14" fill="#374151"/>
      <rect x="305" y="340" width="290" height="14" fill="#374151"/>
      <rect x="305" y="390" width="160" height="90" fill="#DC2626"/>
    </svg>`;
    const buf = await sharp(Buffer.from(bedsheetSvg)).jpeg({ quality: 90 }).toBuffer();

    const cropRes = await DocumentStudioService.autoCropImageBuffer(buf);
    expect(cropRes.cropped).toBe(true);
    expect(cropRes.removedAreaPercent).toBeGreaterThanOrEqual(45);
    expect(cropRes.width).toBeGreaterThanOrEqual(440);
    expect(cropRes.width).toBeLessThan(540);
    expect(cropRes.height).toBeGreaterThanOrEqual(320);
    expect(cropRes.height).toBeLessThan(420);
  });

  it('15. Smart Auto-Crop should isolate colored blue PAN/ID card on light cream wooden desk', async () => {
    const grain = Array.from({ length: 30 })
      .map(
        (_, i) =>
          `<rect x="0" y="${i * 26}" width="1000" height="7" fill="#B5936B" fill-opacity="0.65"/>`
      )
      .join('');
    const panSvg = `<svg width="1000" height="780" xmlns="http://www.w3.org/2000/svg">
      <rect width="1000" height="780" fill="#DCC4A6"/>
      ${grain}
      <rect x="260" y="210" width="480" height="310" rx="14" fill="#7DD3FC"/>
      <rect x="285" y="235" width="430" height="34" fill="#1D4ED8"/>
      <rect x="290" y="295" width="110" height="135" fill="#1E293B"/>
      <rect x="425" y="305" width="230" height="22" fill="#0F172A"/>
      <rect x="425" y="345" width="170" height="16" fill="#334155"/>
    </svg>`;
    const buf = await sharp(Buffer.from(panSvg)).jpeg({ quality: 90 }).toBuffer();

    const cropRes = await DocumentStudioService.autoCropImageBuffer(buf);
    expect(cropRes.cropped).toBe(true);
    expect(cropRes.removedAreaPercent).toBeGreaterThanOrEqual(45);
    expect(cropRes.width).toBeGreaterThanOrEqual(450);
    expect(cropRes.width).toBeLessThan(560);
    expect(cropRes.height).toBeGreaterThanOrEqual(290);
    expect(cropRes.height).toBeLessThan(390);
  });

  it('16. Smart Auto-Crop should strip mobile screenshot status/nav bars & empty letterbox margins', async () => {
    const screenSvg = `<svg width="540" height="1200" xmlns="http://www.w3.org/2000/svg">
      <rect width="540" height="1200" fill="#0F172A"/>
      <!-- Top Android status bar clock/icons -->
      <rect x="24" y="14" width="60" height="16" fill="#E2E8F0"/>
      <rect x="440" y="14" width="76" height="16" fill="#E2E8F0"/>
      <!-- Centered white ID card (width almost spanning screenshot!) -->
      <rect x="20" y="380" width="500" height="320" rx="12" fill="#FFFFFF"/>
      <rect x="45" y="410" width="450" height="32" fill="#F97316"/>
      <rect x="45" y="470" width="110" height="130" fill="#334155"/>
      <rect x="180" y="485" width="240" height="22" fill="#0F172A"/>
      <!-- Bottom gesture bar -->
      <rect x="190" y="1168" width="160" height="10" rx="5" fill="#CBD5E1"/>
    </svg>`;
    const buf = await sharp(Buffer.from(screenSvg)).png().toBuffer();

    const cropRes = await DocumentStudioService.autoCropImageBuffer(buf);
    expect(cropRes.cropped).toBe(true);
    expect(cropRes.removedAreaPercent).toBeGreaterThanOrEqual(55);
    expect(cropRes.height).toBeGreaterThanOrEqual(300);
    expect(cropRes.height).toBeLessThan(430);
  });

  it('17. Smart Auto-Crop + Auto-Deskew should automatically straighten a tilted (-8 deg) ID card on wooden desk and strip background', async () => {
    const tiltedSvg = `<svg width="1000" height="800" xmlns="http://www.w3.org/2000/svg">
      <rect width="1000" height="800" fill="#6F4429"/>
      <g transform="rotate(-8 500 400)">
        <rect x="290" y="270" width="420" height="260" rx="10" fill="#FFFFFF"/>
        <rect x="315" y="295" width="370" height="28" fill="#1D4ED8"/>
        <rect x="315" y="340" width="95" height="115" fill="#1E293B"/>
        <rect x="430" y="348" width="230" height="20" fill="#0F172A"/>
        <rect x="430" y="384" width="180" height="14" fill="#334155"/>
        <rect x="430" y="414" width="210" height="14" fill="#334155"/>
      </g>
    </svg>`;
    const buf = await sharp(Buffer.from(tiltedSvg)).jpeg({ quality: 92 }).toBuffer();

    const cropRes = await DocumentStudioService.autoCropImageBuffer(buf);
    expect(cropRes.cropped).toBe(true);
    expect(cropRes.detectedSkewDeg).toBeGreaterThanOrEqual(6);
    expect(cropRes.detectedSkewDeg).toBeLessThanOrEqual(10);
    expect(cropRes.removedAreaPercent).toBeGreaterThanOrEqual(70);
    // Straightened height (~260px) is strictly tighter than un-straightened tilted height (~315px)
    expect(cropRes.height).toBeGreaterThanOrEqual(240);
    expect(cropRes.height).toBeLessThan(292);
    expect(cropRes.width).toBeGreaterThanOrEqual(400);
    expect(cropRes.width).toBeLessThan(470);
  });

  it('18. Smart Auto-Crop should protect framed portrait / passport photo headroom under blue studio sky', async () => {
    const portraitSvg = `<svg width="600" height="800" xmlns="http://www.w3.org/2000/svg">
      <rect width="600" height="800" fill="#3B82F6"/>
      <circle cx="300" cy="300" r="110" fill="rgb(212,168,140)"/>
      <rect x="130" y="450" width="340" height="350" fill="#1E293B"/>
    </svg>`;
    const buf = await sharp(Buffer.from(portraitSvg)).jpeg({ quality: 92 }).toBuffer();

    const cropRes = await DocumentStudioService.autoCropImageBuffer(buf);
    expect(cropRes.cropped).toBe(false);
    expect(cropRes.removedAreaPercent).toBe(0);
    expect(cropRes.width).toBe(600);
    expect(cropRes.height).toBe(800);
  });

  it('18b. Universal Auto-Crop should extract steeply tilted (+32 deg & -38 deg) cards from striped mats and floral bedsheets', async () => {
    const cardInner = `<rect x="0" y="0" width="420" height="260" rx="12" fill="#FFFFFF" stroke="#94A3B8" stroke-width="2"/><rect x="20" y="20" width="380" height="28" fill="#F97316"/><rect x="25" y="70" width="90" height="110" fill="#334155"/><rect x="135" y="80" width="240" height="20" fill="#0F172A"/>`;
    const buf32 = await sharp(
      Buffer.from(
        `<svg width="1000" height="800" xmlns="http://www.w3.org/2000/svg"><rect width="1000" height="800" fill="#D97706"/>${Array.from({ length: 40 }).map((_, i) => `<rect x="${i * 25}" y="0" width="12" height="800" fill="${i % 2 === 0 ? '#DC2626' : '#1D4ED8'}"/>`).join('')}<circle cx="90" cy="110" r="45" fill="#0F172A"/><g transform="translate(290 270) rotate(32 210 130)">${cardInner}</g></svg>`
      )
    )
      .jpeg({ quality: 92 })
      .toBuffer();
    const res32 = await DocumentStudioService.autoCropImageBuffer(buf32);
    expect(res32.cropped).toBe(true);
    expect(res32.removedAreaPercent).toBeGreaterThanOrEqual(80);
    expect(Math.abs(res32.detectedSkewDeg + 32)).toBeLessThanOrEqual(2);

    const bufNeg38 = await sharp(
      Buffer.from(
        `<svg width="1000" height="800" xmlns="http://www.w3.org/2000/svg"><rect width="1000" height="800" fill="#2E1065"/>${Array.from({ length: 60 }).map((_, i) => `<circle cx="${(i * 157) % 1000}" cy="${(i * 223) % 800}" r="18" fill="${i % 2 === 0 ? '#F43F5E' : '#FACC15'}" fill-opacity="0.65"/>`).join('')}<g transform="translate(290 270) rotate(-38 210 130)">${cardInner}</g></svg>`
      )
    )
      .jpeg({ quality: 92 })
      .toBuffer();
    const resNeg38 = await DocumentStudioService.autoCropImageBuffer(bufNeg38);
    expect(resNeg38.cropped).toBe(true);
    expect(resNeg38.removedAreaPercent).toBeGreaterThanOrEqual(80);
    expect(Math.abs(resNeg38.detectedSkewDeg - 38)).toBeLessThanOrEqual(2);
  });

  it('18c. Universal Auto-Crop should detach a gripping finger + heavy shadow and detect cream-on-cream low-contrast cards & perspective keystones', async () => {
    const cardInner = `<rect x="0" y="0" width="420" height="260" rx="12" fill="#FFFFFF" stroke="#94A3B8" stroke-width="2"/><rect x="20" y="20" width="380" height="28" fill="#F97316"/><rect x="25" y="70" width="90" height="110" fill="#334155"/><rect x="135" y="80" width="240" height="20" fill="#0F172A"/>`;
    const fingerBuf = await sharp(
      Buffer.from(
        `<svg width="1000" height="800" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="sh" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#9A7B56"/><stop offset="100%" stop-color="#2D1D10"/></linearGradient></defs><rect width="1000" height="800" fill="url(#sh)"/><g transform="translate(280 260) rotate(-12 210 130)">${cardInner}</g><rect x="0" y="340" width="320" height="45" rx="22" fill="#C68642"/></svg>`
      )
    )
      .jpeg({ quality: 92 })
      .toBuffer();
    const fingerRes = await DocumentStudioService.autoCropImageBuffer(fingerBuf);
    expect(fingerRes.cropped).toBe(true);
    expect(fingerRes.removedAreaPercent).toBeGreaterThanOrEqual(80);
    expect(Math.abs(fingerRes.detectedSkewDeg - 12)).toBeLessThanOrEqual(2);

    const marbleBuf = await sharp(
      Buffer.from(
        `<svg width="1000" height="800" xmlns="http://www.w3.org/2000/svg"><rect width="1000" height="800" fill="#E6E1D8"/><rect x="275" y="245" width="440" height="280" rx="10" fill="#CFC8BC"/><g transform="translate(270 240)"><rect width="440" height="280" rx="10" fill="#FFFFFF" stroke="#64748B" stroke-width="2"/><rect x="20" y="20" width="400" height="28" fill="#16A34A"/><rect x="25" y="75" width="90" height="110" fill="#334155"/></g></svg>`
      )
    )
      .jpeg({ quality: 92 })
      .toBuffer();
    const marbleRes = await DocumentStudioService.autoCropImageBuffer(marbleBuf);
    expect(marbleRes.cropped).toBe(true);
    expect(marbleRes.removedAreaPercent).toBeGreaterThanOrEqual(75);
  });

  it('19. DocumentStudioService should expose exact physical point sizes including PHOTO_5X7 (360x504 pt)', () => {
    expect(DocumentStudioService.getPaperSizePoints('PHOTO_4X6')).toEqual([288, 432]);
    expect(DocumentStudioService.getPaperSizePoints('PHOTO_5X7')).toEqual([360, 504]);
    expect(DocumentStudioService.getPaperSizePoints('LETTER')).toEqual([612, 792]);
    expect(DocumentStudioService.getPaperSizePoints('LEGAL')).toEqual([612, 1008]);
    expect(DocumentStudioService.getPaperSizePoints('A4')).toEqual([595.28, 841.89]);
    expect(DocumentStudioService.getPaperSizePoints('A3')).toEqual([841.89, 1190.55]);
  });

  it('20. PricingService.calculateQuote should price PASSPORT_SHEET across 4x6, 5x7, A4, Letter, Legal, and A3 sheets', async () => {
    const suffix = `${Date.now()}`;
    const tenant = await prisma.tenant.create({
      data: { name: 'Passport Pricing Tenant', slug: `pass-p-${suffix}` },
    });
    const shop = await prisma.shop.create({
      data: {
        tenantId: tenant.id,
        name: 'Passport Studio Shop',
        shopCode: `PP-${suffix.slice(-5)}`,
      },
    });
    const branch = await prisma.branch.create({
      data: { shopId: shop.id, name: 'Main Branch' },
    });

    const quote = await PricingService.calculateQuote({
      branchId: branch.id,
      items: [
        { fileId: 'f1', originalName: '4x6.jpg', pageCount: 1, copies: 1, colorMode: 'COLOR', duplex: false, paperSize: 'PHOTO_4X6', serviceType: 'PASSPORT_SHEET' },
        { fileId: 'f2', originalName: '5x7.jpg', pageCount: 1, copies: 1, colorMode: 'COLOR', duplex: false, paperSize: 'PHOTO_5X7', serviceType: 'PASSPORT_SHEET' },
        { fileId: 'f3', originalName: 'a4.jpg', pageCount: 1, copies: 1, colorMode: 'COLOR', duplex: false, paperSize: 'A4', serviceType: 'PASSPORT_SHEET' },
        { fileId: 'f4', originalName: 'letter.jpg', pageCount: 1, copies: 1, colorMode: 'COLOR', duplex: false, paperSize: 'LETTER', serviceType: 'PASSPORT_SHEET' },
        { fileId: 'f5', originalName: 'legal.jpg', pageCount: 1, copies: 1, colorMode: 'COLOR', duplex: false, paperSize: 'LEGAL', serviceType: 'PASSPORT_SHEET' },
        { fileId: 'f6', originalName: 'a3.jpg', pageCount: 1, copies: 1, colorMode: 'COLOR', duplex: false, paperSize: 'A3', serviceType: 'PASSPORT_SHEET' },
      ],
    });

    expect(quote.items.map((b) => b.unitPricePerPage)).toEqual([
      DEFAULT_RATE_CARD.passport4x6,
      DEFAULT_RATE_CARD.passport4x6,
      DEFAULT_RATE_CARD.passportA4,
      DEFAULT_RATE_CARD.passportA4,
      DEFAULT_RATE_CARD.passportA4,
      Math.max(DEFAULT_RATE_CARD.passportA4, DEFAULT_RATE_CARD.colorA3),
    ]);
  });
});
