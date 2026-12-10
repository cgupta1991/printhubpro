import { Request, Response } from 'express';
import { DocumentStudioService } from '../services/document_studio.service';
import fs from 'fs';

export class DocumentStudioController {
  /**
   * 1. Merge multiple PDFs
   */
  static async mergePdfs(req: Request, res: Response) {
    try {
      const files = req.files as Express.Multer.File[];
      if (!files || files.length < 2) {
        return res.status(400).json({
          success: false,
          error: 'Please upload at least 2 PDF files to merge',
        });
      }

      const buffers = files.map((f) => fs.readFileSync(f.path));
      const mergedPdfBytes = await DocumentStudioService.mergePdfs(buffers);

      if (req.query.format === 'pdf') {
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', 'attachment; filename=merged_document.pdf');
        return res.send(Buffer.from(mergedPdfBytes));
      }

      return res.json({
        success: true,
        data: {
          fileSizeBytes: mergedPdfBytes.length,
          pdfBase64: Buffer.from(mergedPdfBytes).toString('base64'),
        },
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  /**
   * 2. Split or Extract Pages from PDF
   */
  static async splitPdf(req: Request, res: Response) {
    try {
      const file = req.file;
      if (!file) {
        return res.status(400).json({ success: false, error: 'PDF file is required' });
      }

      const pagesStr = req.body.pages || '0'; // comma separated or 0-indexed
      const pageIndices = pagesStr
        .split(',')
        .map((p: string) => parseInt(p.trim(), 10))
        .filter((n: number) => !isNaN(n));

      const fileBuffer = fs.readFileSync(file.path);
      const splitPdfBytes = await DocumentStudioService.splitPdf(fileBuffer, pageIndices);

      if (req.query.format === 'pdf') {
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', 'attachment; filename=extracted_pages.pdf');
        return res.send(Buffer.from(splitPdfBytes));
      }

      return res.json({
        success: true,
        data: {
          fileSizeBytes: splitPdfBytes.length,
          pdfBase64: Buffer.from(splitPdfBytes).toString('base64'),
        },
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  /**
   * 3. Rotate PDF Pages
   */
  static async rotatePdf(req: Request, res: Response) {
    try {
      const file = req.file;
      if (!file) {
        return res.status(400).json({ success: false, error: 'PDF file is required' });
      }

      const angle = parseInt(req.body.angle || '90', 10);
      const fileBuffer = fs.readFileSync(file.path);
      const rotatedBytes = await DocumentStudioService.rotatePdfPages(fileBuffer, angle);

      if (req.query.format === 'pdf') {
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', 'attachment; filename=rotated_document.pdf');
        return res.send(Buffer.from(rotatedBytes));
      }

      return res.json({
        success: true,
        data: {
          fileSizeBytes: rotatedBytes.length,
          pdfBase64: Buffer.from(rotatedBytes).toString('base64'),
        },
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  /**
   * 4. Images to PDF
   */
  static async imagesToPdf(req: Request, res: Response) {
    try {
      const files = req.files as Express.Multer.File[];
      if (!files || files.length === 0) {
        return res.status(400).json({ success: false, error: 'At least one image is required' });
      }

      const images = files.map((f) => ({
        buffer: fs.readFileSync(f.path),
        mime: f.mimetype,
      }));

      const pdfBytes = await DocumentStudioService.imagesToPdf(images);

      if (req.query.format === 'pdf') {
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', 'attachment; filename=images_document.pdf');
        return res.send(Buffer.from(pdfBytes));
      }

      return res.json({
        success: true,
        data: {
          pageCount: images.length,
          fileSizeBytes: pdfBytes.length,
          pdfBase64: Buffer.from(pdfBytes).toString('base64'),
        },
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  /**
   * 5. Sarkari Exam Photo & Signature Resizer
   */
  static async resizeExamAsset(req: Request, res: Response) {
    try {
      const file = req.file;
      const {
        preset,
        targetWidth = 200,
        targetHeight = 230,
        maxKb = 50,
        minKb = 20,
      } = req.body;

      let buffer: Buffer;
      if (file) {
        buffer = fs.readFileSync(file.path);
      } else if (req.body.imageBase64) {
        const clean = req.body.imageBase64.replace(/^data:image\/\w+;base64,/, '');
        buffer = Buffer.from(clean, 'base64');
      } else {
        return res.status(400).json({
          success: false,
          error: 'Image file or imageBase64 is required',
        });
      }

      // Check presets
      let w = Number(targetWidth);
      let h = Number(targetHeight);
      let maxK = Number(maxKb);
      let minK = Number(minKb);

      if (preset === 'SSC_PHOTO' || preset === 'UPSC_PHOTO') {
        w = 200;
        h = 230;
        maxK = 50;
        minK = 20;
      } else if (preset === 'SSC_SIGNATURE' || preset === 'UPSC_SIGNATURE') {
        w = 140;
        h = 60;
        maxK = 20;
        minK = 10;
      }

      const result = await DocumentStudioService.resizeExamAsset({
        buffer,
        targetWidth: w,
        targetHeight: h,
        maxKb: maxK,
        minKb: minK,
      });

      return res.json({
        success: true,
        data: {
          width: result.width,
          height: result.height,
          sizeKb: result.sizeKb,
          format: result.format,
          imageBase64: `data:image/jpeg;base64,${result.buffer.toString('base64')}`,
        },
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  /**
   * 6. Generate Resume / Biodata PDF
   */
  static async generateResume(req: Request, res: Response) {
    try {
      const resumeData = req.body;
      if (!resumeData || !resumeData.fullName) {
        return res.status(400).json({
          success: false,
          error: 'fullName and resume details are required',
        });
      }

      const pdfBytes = await DocumentStudioService.generateResumePdf(resumeData);

      if (req.query.format === 'pdf') {
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', 'attachment; filename=Resume.pdf');
        return res.send(Buffer.from(pdfBytes));
      }

      return res.json({
        success: true,
        data: {
          pdfBase64: Buffer.from(pdfBytes).toString('base64'),
        },
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }
}
