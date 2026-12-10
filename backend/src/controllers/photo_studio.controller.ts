import { Request, Response } from 'express';
import {
  PhotoStudioService,
  PHOTO_PRESETS,
  SHEET_TEMPLATES,
} from '../services/photo_studio.service';
import fs from 'fs';
import jwt from 'jsonwebtoken';
import prisma from '../lib/prisma';
import { config } from '../config';
import { SaasService } from '../services/saas.service';

export class PhotoStudioController {
  /**
   * Get all supported photo presets and sheet templates
   */
  static getPresets(req: Request, res: Response) {
    return res.json({
      success: true,
      data: {
        presets: Object.values(PHOTO_PRESETS),
        sheetTemplates: Object.values(SHEET_TEMPLATES),
      },
    });
  }

  /**
   * Render packed print-ready PDF
   */
  static async renderSheet(req: Request, res: Response) {
    try {
      // If called with Shop Owner JWT or explicit shopCode, enforce Photo Studio plan capability
      let scopedTenantId = (req as any).user?.tenantId as string | undefined;
      if (!scopedTenantId) {
        const authHeader = req.headers.authorization;
        if (authHeader?.startsWith('Bearer ')) {
          try {
            const decoded: any = jwt.verify(authHeader.split(' ')[1], config.jwtSecret);
            scopedTenantId = decoded?.tenantId;
          } catch {}
        }
      }
      if (!scopedTenantId) {
        const rawCode = (req.body?.shopCode || req.query?.shopCode || '').toString().trim().toUpperCase();
        if (rawCode) {
          const shop = await prisma.shop.findFirst({ where: { shopCode: rawCode }, select: { tenantId: true } });
          scopedTenantId = shop?.tenantId;
        }
      }
      if (scopedTenantId) {
        const cap = await SaasService.checkTenantCapability(scopedTenantId, 'photoStudio');
        if (!cap.allowed) {
          return res.status(403).json({
            success: false,
            upgradeRequired: true,
            requiredCapability: 'photoStudio',
            plan: cap.plan,
            error: `Photo Studio is locked on "${cap.planName}" plan. Upgrade plan to unlock.`,
          });
        }
      }

      const {
        presetId = 'INDIAN_PASSPORT',
        sheetTemplateId = 'SHEET_4X6_8_PHOTOS',
        copies = 8,
        addCutGuides = true,
        imageBase64,
      } = req.body;

      let imageBuffer: Buffer;
      let mimeType: 'image/jpeg' | 'image/png' = 'image/jpeg';

      if (req.file) {
        imageBuffer = fs.readFileSync(req.file.path);
        mimeType = req.file.mimetype === 'image/png' ? 'image/png' : 'image/jpeg';
      } else if (imageBase64) {
        // Strip data:image/...;base64, prefix if present
        const cleanBase64 = imageBase64.replace(/^data:image\/\w+;base64,/, '');
        imageBuffer = Buffer.from(cleanBase64, 'base64');
        if (imageBase64.includes('image/png')) {
          mimeType = 'image/png';
        }
      } else {
        return res.status(400).json({
          success: false,
          error: 'Either uploaded file or imageBase64 string is required',
        });
      }

      const result = await PhotoStudioService.renderPhotoSheet({
        imageBuffer,
        imageMime: mimeType,
        presetId,
        sheetTemplateId,
        copies: Number(copies),
        addCutGuides: Boolean(addCutGuides),
      });

      // If client requests raw PDF download
      if (req.query.format === 'pdf') {
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader(
          'Content-Disposition',
          'attachment; filename=print_ready_photo_sheet.pdf'
        );
        return res.send(Buffer.from(result.pdfBytes));
      }

      // Default JSON response with base64 PDF
      return res.json({
        success: true,
        data: {
          pageWidthPt: result.pageWidthPt,
          pageHeightPt: result.pageHeightPt,
          photoWidthPt: result.photoWidthPt,
          photoHeightPt: result.photoHeightPt,
          photosPlaced: result.photosPlaced,
          pdfBase64: Buffer.from(result.pdfBytes).toString('base64'),
        },
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }
}
