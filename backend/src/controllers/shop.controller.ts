import { Request, Response } from 'express';
import prisma from '../lib/prisma';
import { buildShopRateCard, DEFAULT_RATE_CARD } from '../services/pricing.service';
import { SaasService } from '../services/saas.service';

export class ShopController {
  /**
   * Helper to resolve shop by shopCode param/query or authenticated user
   */
  private static async resolveShop(req: Request) {
    let shopCode = (req.params.shopCode || req.query.shopCode || req.body?.shopCode || '').toString().trim().toUpperCase();

    if (!shopCode && (req as any).user) {
      const user = await prisma.user.findUnique({
        where: { id: (req as any).user.id },
        include: {
          branch: { include: { shop: true } },
          tenant: { include: { shops: true } },
        },
      });
      shopCode = user?.branch?.shop?.shopCode || user?.tenant?.shops?.[0]?.shopCode || '';
    }

    if (!shopCode) {
      shopCode = 'CHAN-12'; // Fallback default demo shop
    }

    let shop = await prisma.shop.findUnique({
      where: { shopCode },
      include: {
        branches: {
          include: {
            pricing: true,
          },
        },
      },
    });

    if (!shop) {
      shop = await prisma.shop.findFirst({
        where: {
          shopCode: { equals: shopCode },
        },
        include: {
          branches: {
            include: {
              pricing: true,
            },
          },
        },
      });
    }

    return shop;
  }

  /**
   * GET /api/v1/shop/:shopCode/payment-setup
   * GET /api/v1/shop/payment-setup
   */
  static async getPaymentSetup(req: Request, res: Response) {
    try {
      const shop = await ShopController.resolveShop(req);
      if (!shop) {
        return res.status(404).json({ success: false, error: 'Shop not found' });
      }

      let parsedSettings: any = {};
      try {
        if (shop.settings) parsedSettings = JSON.parse(shop.settings);
      } catch {}

      const sub = shop.tenantId ? await SaasService.checkTenantSubscription(shop.tenantId) : null;

      return res.json({
        success: true,
        data: {
          shopId: shop.id,
          shopCode: shop.shopCode,
          shopName: shop.name,
          accountName: shop.name,
          upiId: shop.upiId || `${shop.shopCode.toLowerCase()}@upi`,
          payoutSchedule: parsedSettings.payoutSchedule || 'instant',
          tagline: shop.tagline || '',
          accentColor: shop.accentColor || '#2563EB',
          logoUrl: shop.logoUrl || '',
          customDomain: parsedSettings.customDomain || '',
          plan: sub?.plan || 'TRIAL',
          capabilities: sub?.capabilities,
        },
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  /**
   * PATCH /api/v1/shop/payment-setup
   * PATCH /api/v1/shop/:shopCode/payment-setup
   */
  static async updatePaymentSetup(req: Request, res: Response) {
    try {
      const shop = await ShopController.resolveShop(req);
      if (!shop) {
        return res.status(404).json({ success: false, error: 'Shop not found' });
      }

      const { upiId, accountName, payoutSchedule, tagline, accentColor, logoUrl, customDomain } = req.body;

      if (!upiId || typeof upiId !== 'string' || !upiId.trim()) {
        return res.status(400).json({ success: false, error: 'Valid UPI ID is required' });
      }

      const cleanUpiId = upiId.trim();
      const cleanAccountName = accountName?.trim() || shop.name;

      let parsedSettings: any = {};
      try {
        if (shop.settings) parsedSettings = JSON.parse(shop.settings);
      } catch {}

      const brandingChanged =
        (tagline !== undefined && tagline !== (shop.tagline || '')) ||
        (accentColor !== undefined && accentColor !== (shop.accentColor || '#2563EB')) ||
        (logoUrl !== undefined && logoUrl !== (shop.logoUrl || '')) ||
        (customDomain !== undefined && customDomain !== (parsedSettings.customDomain || ''));

      if (brandingChanged && shop.tenantId) {
        const cap = await SaasService.checkTenantCapability(shop.tenantId, 'customBranding');
        if (!cap.allowed) {
          return res.status(403).json({
            success: false,
            upgradeRequired: true,
            requiredCapability: 'customBranding',
            plan: cap.plan,
            error: `Custom Shop Logo, Theme & Domain branding is locked on "${cap.planName}" plan. Upgrade plan to unlock.`,
          });
        }
      }

      if (payoutSchedule) {
        parsedSettings.payoutSchedule = payoutSchedule;
      }
      if (customDomain !== undefined) {
        parsedSettings.customDomain = String(customDomain || '').trim();
      }

      const updatedShop = await prisma.shop.update({
        where: { id: shop.id },
        data: {
          upiId: cleanUpiId,
          name: cleanAccountName,
          tagline: tagline !== undefined ? tagline : shop.tagline,
          accentColor: accentColor || shop.accentColor,
          logoUrl: logoUrl !== undefined ? logoUrl : shop.logoUrl,
          settings: JSON.stringify(parsedSettings),
        },
      });

      // Also update tenant name if this is primary shop
      try {
        await prisma.tenant.update({
          where: { id: shop.tenantId },
          data: { name: cleanAccountName },
        });
      } catch {}

      return res.json({
        success: true,
        message: 'Payment Setup & UPI ID updated successfully in database',
        data: {
          shopId: updatedShop.id,
          shopCode: updatedShop.shopCode,
          shopName: updatedShop.name,
          accountName: updatedShop.name,
          upiId: updatedShop.upiId,
          payoutSchedule: parsedSettings.payoutSchedule || 'instant',
        },
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  /**
   * GET /api/v1/shop/:shopCode/pricing-rules
   * GET /api/v1/shop/pricing-rules
   */
  static async getPricingRules(req: Request, res: Response) {
    try {
      const shop = await ShopController.resolveShop(req);
      if (!shop) {
        return res.status(404).json({ success: false, error: 'Shop not found' });
      }

      const branch = shop.branches[0];
      if (!branch) {
        return res.status(404).json({ success: false, error: 'Branch not found for shop' });
      }

      const rules = await prisma.pricingRule.findMany({
        where: { branchId: branch.id },
      });

      const rates = buildShopRateCard(rules, shop.settings);

      return res.json({
        success: true,
        data: {
          shopCode: shop.shopCode,
          branchId: branch.id,
          rates,
          rules,
        },
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  /**
   * POST /api/v1/shop/:shopCode/pricing-rules
   * POST /api/v1/shop/pricing-rules
   */
  static async updatePricingRules(req: Request, res: Response) {
    try {
      const shop = await ShopController.resolveShop(req);
      if (!shop) {
        return res.status(404).json({ success: false, error: 'Shop not found' });
      }

      const branch = shop.branches[0];
      if (!branch) {
        return res.status(404).json({ success: false, error: 'Branch not found for shop' });
      }

      const { rates } = req.body;
      if (!rates || typeof rates !== 'object') {
        return res.status(400).json({ success: false, error: 'Rates object is required' });
      }

      const parseNum = (val: any, fb: number) => {
        const n = Number(val);
        return !isNaN(n) && n >= 0 ? n : fb;
      };

      const existingCard = buildShopRateCard([], shop.settings);

      const nextRateCard = {
        bwSingle: parseNum(rates.bwSingle, existingCard.bwSingle ?? DEFAULT_RATE_CARD.bwSingle),
        bwBackToBack: parseNum(rates.bwBackToBack, existingCard.bwBackToBack ?? DEFAULT_RATE_CARD.bwBackToBack),
        colorA4: parseNum(rates.colorA4, existingCard.colorA4 ?? DEFAULT_RATE_CARD.colorA4),
        colorBackToBack: parseNum(rates.colorBackToBack, existingCard.colorBackToBack ?? DEFAULT_RATE_CARD.colorBackToBack),
        bwLegal: parseNum(rates.bwLegal, existingCard.bwLegal ?? DEFAULT_RATE_CARD.bwLegal),
        bwLegalBackToBack: parseNum(rates.bwLegalBackToBack, existingCard.bwLegalBackToBack ?? DEFAULT_RATE_CARD.bwLegalBackToBack),
        colorLegal: parseNum(rates.colorLegal, existingCard.colorLegal ?? DEFAULT_RATE_CARD.colorLegal),
        colorLegalBackToBack: parseNum(rates.colorLegalBackToBack, existingCard.colorLegalBackToBack ?? DEFAULT_RATE_CARD.colorLegalBackToBack),
        bwA3: parseNum(rates.bwA3, existingCard.bwA3 ?? DEFAULT_RATE_CARD.bwA3),
        bwA3BackToBack: parseNum(rates.bwA3BackToBack, existingCard.bwA3BackToBack ?? DEFAULT_RATE_CARD.bwA3BackToBack),
        colorA3: parseNum(rates.colorA3, existingCard.colorA3 ?? DEFAULT_RATE_CARD.colorA3),
        colorA3BackToBack: parseNum(rates.colorA3BackToBack, existingCard.colorA3BackToBack ?? DEFAULT_RATE_CARD.colorA3BackToBack),
        idCard2in1Bw: parseNum(rates.idCard2in1Bw, existingCard.idCard2in1Bw ?? DEFAULT_RATE_CARD.idCard2in1Bw),
        idCard2in1Color: parseNum(rates.idCard2in1Color, existingCard.idCard2in1Color ?? DEFAULT_RATE_CARD.idCard2in1Color),
        pvcCard: parseNum(rates.pvcCard, existingCard.pvcCard ?? DEFAULT_RATE_CARD.pvcCard),
        photo4x6: parseNum(rates.photo4x6, existingCard.photo4x6 ?? DEFAULT_RATE_CARD.photo4x6),
        passport4x6: parseNum(rates.passport4x6, existingCard.passport4x6 ?? DEFAULT_RATE_CARD.passport4x6),
        passportA4: parseNum(rates.passportA4, existingCard.passportA4 ?? DEFAULT_RATE_CARD.passportA4),
        printOutBw: parseNum(rates.printOutBw, existingCard.printOutBw ?? DEFAULT_RATE_CARD.printOutBw),
        printOutColor: parseNum(rates.printOutColor, existingCard.printOutColor ?? DEFAULT_RATE_CARD.printOutColor),
        laminationA4: parseNum(rates.laminationA4, existingCard.laminationA4 ?? DEFAULT_RATE_CARD.laminationA4),
        spiralBinding: parseNum(rates.spiralBinding, existingCard.spiralBinding ?? DEFAULT_RATE_CARD.spiralBinding),
        cornerStaple: parseNum(rates.cornerStaple, existingCard.cornerStaple ?? DEFAULT_RATE_CARD.cornerStaple),
        bulkMinPages: Math.max(1, parseNum(rates.bulkMinPages, existingCard.bulkMinPages ?? DEFAULT_RATE_CARD.bulkMinPages)),
        bulkDiscountPercent: Math.min(90, parseNum(rates.bulkDiscountPercent, existingCard.bulkDiscountPercent ?? DEFAULT_RATE_CARD.bulkDiscountPercent)),
      };

      // Upsert helper for pricing rules matrix
      const upsertRule = async (paperSize: string, colorMode: string, isDuplex: boolean, pricePerPage: number) => {
        const existing = await prisma.pricingRule.findFirst({
          where: {
            branchId: branch.id,
            paperSize,
            colorMode,
            isDuplex,
          },
        });

        const discountRate =
          nextRateCard.bulkDiscountPercent > 0
            ? Math.round(pricePerPage * (1 - nextRateCard.bulkDiscountPercent / 100) * 100) / 100
            : null;

        if (existing) {
          return prisma.pricingRule.update({
            where: { id: existing.id },
            data: {
              pricePerPage,
              minPagesForDiscount: nextRateCard.bulkMinPages,
              discountPricePerPage: discountRate,
              bindingPrice: nextRateCard.spiralBinding,
            },
          });
        } else {
          return prisma.pricingRule.create({
            data: {
              branchId: branch.id,
              paperSize,
              colorMode,
              isDuplex,
              pricePerPage,
              minPagesForDiscount: nextRateCard.bulkMinPages,
              discountPricePerPage: discountRate,
              bindingPrice: nextRateCard.spiralBinding,
            },
          });
        }
      };

      await Promise.all([
        upsertRule('A4', 'BW', false, nextRateCard.bwSingle),
        upsertRule('A4', 'BW', true, nextRateCard.bwBackToBack),
        upsertRule('A4', 'COLOR', false, nextRateCard.colorA4),
        upsertRule('A4', 'COLOR', true, nextRateCard.colorBackToBack),
        upsertRule('LEGAL', 'BW', false, nextRateCard.bwLegal),
        upsertRule('LEGAL', 'BW', true, nextRateCard.bwLegalBackToBack),
        upsertRule('LEGAL', 'COLOR', false, nextRateCard.colorLegal),
        upsertRule('LEGAL', 'COLOR', true, nextRateCard.colorLegalBackToBack),
        upsertRule('A3', 'BW', false, nextRateCard.bwA3),
        upsertRule('A3', 'BW', true, nextRateCard.bwA3BackToBack),
        upsertRule('A3', 'COLOR', false, nextRateCard.colorA3),
        upsertRule('A3', 'COLOR', true, nextRateCard.colorA3BackToBack),
        upsertRule('PHOTO_4X6', 'COLOR', false, nextRateCard.photo4x6),
        upsertRule('PVC_CARD', 'COLOR', false, nextRateCard.pvcCard),
      ]);

      // Save full structured rateCard + legacy laminationA4 in shop settings
      let parsedSettings: any = {};
      try {
        if (shop.settings) parsedSettings = JSON.parse(shop.settings);
      } catch {}
      parsedSettings.laminationA4 = nextRateCard.laminationA4;
      parsedSettings.rateCard = nextRateCard;

      await prisma.shop.update({
        where: { id: shop.id },
        data: { settings: JSON.stringify(parsedSettings) },
      });

      return res.json({
        success: true,
        message: 'Complete Shop Rate Card updated and persisted successfully in database',
        data: {
          rates: nextRateCard,
        },
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  /**
   * GET /api/v1/shop/:shopCode/settings
   * GET /api/v1/shop/settings
   */
  static async getSettings(req: Request, res: Response) {
    try {
      const shop = await ShopController.resolveShop(req);
      if (!shop) {
        return res.status(404).json({ success: false, error: 'Shop not found' });
      }

      let parsedSettings: any = {};
      try {
        if (shop.settings) parsedSettings = JSON.parse(shop.settings);
      } catch {}

      const settings = {
        autoSpool: parsedSettings.autoSpool !== undefined ? parsedSettings.autoSpool : true,
        soundNotification: parsedSettings.soundNotification !== undefined ? parsedSettings.soundNotification : true,
        maxFileSizeMb: parsedSettings.maxFileSizeMb || 50,
        aiBlankRemoval: parsedSettings.aiBlankRemoval !== undefined ? parsedSettings.aiBlankRemoval : true,
        idCard2SideMerge: parsedSettings.idCard2SideMerge !== undefined ? parsedSettings.idCard2SideMerge : true,
        autoDeskew: parsedSettings.autoDeskew !== undefined ? parsedSettings.autoDeskew : true,
        customerLanguage: parsedSettings.customerLanguage || 'both',
        payoutSchedule: parsedSettings.payoutSchedule || 'instant',
      };

      return res.json({
        success: true,
        data: settings,
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  /**
   * PATCH /api/v1/shop/:shopCode/settings
   * PATCH /api/v1/shop/settings
   */
  static async updateSettings(req: Request, res: Response) {
    try {
      const shop = await ShopController.resolveShop(req);
      if (!shop) {
        return res.status(404).json({ success: false, error: 'Shop not found' });
      }

      let parsedSettings: any = {};
      try {
        if (shop.settings) parsedSettings = JSON.parse(shop.settings);
      } catch {}

      // Merge new settings
      const allowedKeys = [
        'autoSpool',
        'soundNotification',
        'maxFileSizeMb',
        'aiBlankRemoval',
        'idCard2SideMerge',
        'autoDeskew',
        'customerLanguage',
        'payoutSchedule',
      ];

      for (const key of allowedKeys) {
        if (req.body[key] !== undefined) {
          parsedSettings[key] = req.body[key];
        }
      }

      const updated = await prisma.shop.update({
        where: { id: shop.id },
        data: { settings: JSON.stringify(parsedSettings) },
      });

      return res.json({
        success: true,
        message: 'Shop settings saved successfully in database',
        data: parsedSettings,
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }
}
