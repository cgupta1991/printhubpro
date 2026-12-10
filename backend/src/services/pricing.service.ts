import prisma from '../lib/prisma';
import { v4 as uuidv4 } from 'uuid';

export type QuoteServiceType =
  | 'DOCUMENT'
  | 'ID_2_IN_1'
  | 'PASSPORT_SHEET'
  | 'PRINT_OUT'
  | 'SARKARI_FORM';

export interface ShopRateCard {
  // Document Rates (1 Side per page, 2 Side Back-to-Back per sheet)
  bwSingle: number;
  bwBackToBack: number;
  colorA4: number;
  colorBackToBack: number;
  bwLegal: number;
  bwLegalBackToBack: number;
  colorLegal: number;
  colorLegalBackToBack: number;
  bwA3: number;
  bwA3BackToBack: number;
  colorA3: number;
  colorA3BackToBack: number;
  // Special Quick Services
  idCard2in1Bw: number;
  idCard2in1Color: number;
  pvcCard: number;
  photo4x6: number;
  passport4x6: number;
  passportA4: number;
  printOutBw: number;
  printOutColor: number;
  // Finishing & Bulk Discount
  laminationA4: number;
  spiralBinding: number;
  cornerStaple: number;
  bulkMinPages: number;
  bulkDiscountPercent: number;
}

export const DEFAULT_RATE_CARD: ShopRateCard = {
  bwSingle: 2.0,
  bwBackToBack: 3.0,
  colorA4: 10.0,
  colorBackToBack: 18.0,
  bwLegal: 3.0,
  bwLegalBackToBack: 5.0,
  colorLegal: 15.0,
  colorLegalBackToBack: 25.0,
  bwA3: 5.0,
  bwA3BackToBack: 8.0,
  colorA3: 20.0,
  colorA3BackToBack: 35.0,
  idCard2in1Bw: 10.0,
  idCard2in1Color: 20.0,
  pvcCard: 50.0,
  photo4x6: 30.0,
  passport4x6: 30.0,
  passportA4: 50.0,
  printOutBw: 5.0,
  printOutColor: 12.0,
  laminationA4: 20.0,
  spiralBinding: 30.0,
  cornerStaple: 5.0,
  bulkMinPages: 50,
  bulkDiscountPercent: 0,
};

/**
 * Merges DB PricingRule rows and Shop.settings.rateCard into a unified ShopRateCard
 */
export function buildShopRateCard(
  rules: Array<{
    paperSize: string;
    colorMode: string;
    isDuplex: boolean;
    pricePerPage: number;
    bindingPrice?: number | null;
  }>,
  shopSettingsRaw?: string | null
): ShopRateCard {
  let parsedSettings: any = {};
  try {
    if (shopSettingsRaw) {
      parsedSettings =
        typeof shopSettingsRaw === 'string' ? JSON.parse(shopSettingsRaw) : shopSettingsRaw;
    }
  } catch {}

  const savedCard: Partial<ShopRateCard> = parsedSettings.rateCard || {};
  const findRule = (size: string, color: string, duplex: boolean): number | undefined => {
    const found = rules.find(
      (r) =>
        r.paperSize.toUpperCase() === size.toUpperCase() &&
        r.colorMode.toUpperCase() === color.toUpperCase() &&
        Boolean(r.isDuplex) === duplex
    );
    return found ? found.pricePerPage : undefined;
  };

  const num = (v: any, fb: number) =>
    typeof v === 'number' && !isNaN(v) && v >= 0 ? v : fb;

  return {
    bwSingle: num(savedCard.bwSingle ?? findRule('A4', 'BW', false), DEFAULT_RATE_CARD.bwSingle),
    bwBackToBack: num(savedCard.bwBackToBack ?? findRule('A4', 'BW', true), DEFAULT_RATE_CARD.bwBackToBack),
    colorA4: num(savedCard.colorA4 ?? findRule('A4', 'COLOR', false), DEFAULT_RATE_CARD.colorA4),
    colorBackToBack: num(savedCard.colorBackToBack ?? findRule('A4', 'COLOR', true), DEFAULT_RATE_CARD.colorBackToBack),
    bwLegal: num(savedCard.bwLegal ?? findRule('LEGAL', 'BW', false), DEFAULT_RATE_CARD.bwLegal),
    bwLegalBackToBack: num(savedCard.bwLegalBackToBack ?? findRule('LEGAL', 'BW', true), DEFAULT_RATE_CARD.bwLegalBackToBack),
    colorLegal: num(savedCard.colorLegal ?? findRule('LEGAL', 'COLOR', false), DEFAULT_RATE_CARD.colorLegal),
    colorLegalBackToBack: num(savedCard.colorLegalBackToBack ?? findRule('LEGAL', 'COLOR', true), DEFAULT_RATE_CARD.colorLegalBackToBack),
    bwA3: num(savedCard.bwA3 ?? findRule('A3', 'BW', false), DEFAULT_RATE_CARD.bwA3),
    bwA3BackToBack: num(savedCard.bwA3BackToBack ?? findRule('A3', 'BW', true), DEFAULT_RATE_CARD.bwA3BackToBack),
    colorA3: num(savedCard.colorA3 ?? findRule('A3', 'COLOR', false), DEFAULT_RATE_CARD.colorA3),
    colorA3BackToBack: num(savedCard.colorA3BackToBack ?? findRule('A3', 'COLOR', true), DEFAULT_RATE_CARD.colorA3BackToBack),
    idCard2in1Bw: num(savedCard.idCard2in1Bw, DEFAULT_RATE_CARD.idCard2in1Bw),
    idCard2in1Color: num(savedCard.idCard2in1Color, DEFAULT_RATE_CARD.idCard2in1Color),
    pvcCard: num(savedCard.pvcCard ?? findRule('PVC_CARD', 'COLOR', false), DEFAULT_RATE_CARD.pvcCard),
    photo4x6: num(savedCard.photo4x6 ?? findRule('PHOTO_4X6', 'COLOR', false), DEFAULT_RATE_CARD.photo4x6),
    passport4x6: num(savedCard.passport4x6, num(savedCard.photo4x6 ?? findRule('PHOTO_4X6', 'COLOR', false), DEFAULT_RATE_CARD.passport4x6)),
    passportA4: num(savedCard.passportA4, DEFAULT_RATE_CARD.passportA4),
    printOutBw: num(savedCard.printOutBw, DEFAULT_RATE_CARD.printOutBw),
    printOutColor: num(savedCard.printOutColor, DEFAULT_RATE_CARD.printOutColor),
    laminationA4: num(savedCard.laminationA4 ?? parsedSettings.laminationA4, DEFAULT_RATE_CARD.laminationA4),
    spiralBinding: num(savedCard.spiralBinding, DEFAULT_RATE_CARD.spiralBinding),
    cornerStaple: num(savedCard.cornerStaple, DEFAULT_RATE_CARD.cornerStaple),
    bulkMinPages: num(savedCard.bulkMinPages, DEFAULT_RATE_CARD.bulkMinPages),
    bulkDiscountPercent: num(savedCard.bulkDiscountPercent, DEFAULT_RATE_CARD.bulkDiscountPercent),
  };
}

export interface CalculateQuoteInput {
  branchId: string;
  items: {
    fileId: string;
    originalName: string;
    pageCount: number;
    copies: number;
    colorMode: 'BW' | 'COLOR';
    duplex: boolean;
    paperSize: string; // A4, A3, LEGAL, LETTER, PHOTO_4X6, PVC_CARD
    binding?: 'NONE' | 'CORNER_STAPLE' | 'SPIRAL' | 'HARDCOVER';
    lamination?: boolean;
    serviceType?: QuoteServiceType;
  }[];
}

export class PricingService {
  /**
   * Resolves 1-Side (single page) and 2-Side (back-to-back per sheet) rates for a paperSize & colorMode
   */
  private static resolveDocumentRates(
    rateCard: ShopRateCard,
    paperSize: string,
    colorMode: 'BW' | 'COLOR'
  ): { singleRate: number; duplexSheetRate: number } {
    const size = (paperSize || 'A4').toUpperCase();
    const isColor = colorMode === 'COLOR';

    if (size === 'LEGAL') {
      return isColor
        ? { singleRate: rateCard.colorLegal, duplexSheetRate: rateCard.colorLegalBackToBack }
        : { singleRate: rateCard.bwLegal, duplexSheetRate: rateCard.bwLegalBackToBack };
    }
    if (size === 'A3') {
      return isColor
        ? { singleRate: rateCard.colorA3, duplexSheetRate: rateCard.colorA3BackToBack }
        : { singleRate: rateCard.bwA3, duplexSheetRate: rateCard.bwA3BackToBack };
    }
    if (size === 'PHOTO_4X6' || size === 'PHOTO_5X7') {
      return { singleRate: rateCard.photo4x6, duplexSheetRate: rateCard.photo4x6 * 2 };
    }
    if (size === 'PVC_CARD') {
      return { singleRate: rateCard.pvcCard, duplexSheetRate: rateCard.pvcCard };
    }
    // A4 or LETTER
    return isColor
      ? { singleRate: rateCard.colorA4, duplexSheetRate: rateCard.colorBackToBack }
      : { singleRate: rateCard.bwSingle, duplexSheetRate: rateCard.bwBackToBack };
  }

  /**
   * Server-authoritative quote calculation:
   * Uses shop owner's persisted rateCard & PricingRule table for Document (1/2 Side),
   * ID 2-in-1, Passport Photo Sheets, Print Out (Any File Auto-Adjust), and Finishing.
   */
  static async calculateQuote(input: CalculateQuoteInput) {
    const { branchId, items } = input;

    const branch = await prisma.branch.findUnique({
      where: { id: branchId },
      include: {
        shop: true,
        pricing: true,
      },
    });

    const rules = branch?.pricing || (await prisma.pricingRule.findMany({ where: { branchId } }));
    const rateCard = buildShopRateCard(rules, branch?.shop?.settings);

    let subtotal = 0;
    const calculatedItems = items.map((item) => {
      const pageCount = Math.max(1, Number(item.pageCount) || 1);
      const copies = Math.max(1, Number(item.copies) || 1);
      const paperSize = (item.paperSize || 'A4').toUpperCase();
      const colorMode: 'BW' | 'COLOR' = item.colorMode === 'COLOR' ? 'COLOR' : 'BW';
      const serviceType: QuoteServiceType = item.serviceType || 'DOCUMENT';

      const rule = rules.find(
        (r) =>
          r.paperSize.toUpperCase() === paperSize &&
          r.colorMode.toUpperCase() === colorMode &&
          Boolean(r.isDuplex) === Boolean(item.duplex)
      );

      let unitPricePerPage = rateCard.bwSingle;
      let printCost = 0;
      const physicalSheetsPerCopy = item.duplex ? Math.ceil(pageCount / 2) : pageCount;

      if (serviceType === 'ID_2_IN_1') {
        unitPricePerPage =
          paperSize === 'PVC_CARD'
            ? rateCard.pvcCard
            : colorMode === 'COLOR'
            ? rateCard.idCard2in1Color
            : rateCard.idCard2in1Bw;
        printCost = pageCount * copies * unitPricePerPage;
      } else if (serviceType === 'PASSPORT_SHEET') {
        if (paperSize === 'A3') {
          unitPricePerPage = Math.max(rateCard.passportA4, rateCard.colorA3);
        } else if (paperSize === 'PHOTO_4X6' || paperSize === 'PHOTO_5X7') {
          unitPricePerPage = rateCard.passport4x6;
        } else {
          // A4, LETTER, LEGAL
          unitPricePerPage = rateCard.passportA4;
        }
        printCost = pageCount * copies * unitPricePerPage;
      } else if (serviceType === 'PRINT_OUT') {
        let baseSingle = colorMode === 'COLOR' ? rateCard.printOutColor : rateCard.printOutBw;
        if (paperSize === 'PHOTO_4X6' || paperSize === 'PHOTO_5X7') baseSingle = rateCard.photo4x6;
        else if (paperSize === 'PVC_CARD') baseSingle = rateCard.pvcCard;
        else if (paperSize === 'A3') {
          baseSingle = colorMode === 'COLOR' ? Math.max(baseSingle, rateCard.colorA3) : Math.max(baseSingle, rateCard.bwA3);
        }

        const isPhotoOrCardPrint = paperSize === 'PHOTO_4X6' || paperSize === 'PHOTO_5X7' || paperSize === 'PVC_CARD';
        if (item.duplex && pageCount > 1 && !isPhotoOrCardPrint) {
          const { singleRate, duplexSheetRate } = PricingService.resolveDocumentRates(rateCard, paperSize, colorMode);
          const duplexMultiplier = singleRate > 0 ? duplexSheetRate / singleRate : 1.5;
          const duplexPerSheet = Math.round(baseSingle * duplexMultiplier * 100) / 100;
          const backToBackSheets = Math.floor(pageCount / 2);
          const remainderSingle = pageCount % 2;
          printCost = (backToBackSheets * duplexPerSheet + remainderSingle * baseSingle) * copies;
          unitPricePerPage = printCost / (pageCount * copies);
        } else {
          unitPricePerPage = baseSingle;
          printCost = pageCount * copies * unitPricePerPage;
        }
      } else {
        // DOCUMENT / SARKARI_FORM
        const { singleRate, duplexSheetRate } = PricingService.resolveDocumentRates(rateCard, paperSize, colorMode);
        const isPhotoOrCardDoc = paperSize === 'PHOTO_4X6' || paperSize === 'PHOTO_5X7' || paperSize === 'PVC_CARD';
        if (item.duplex && pageCount > 1 && !isPhotoOrCardDoc) {
          const backToBackSheets = Math.floor(pageCount / 2);
          const remainderSingle = pageCount % 2;
          printCost = (backToBackSheets * duplexSheetRate + remainderSingle * singleRate) * copies;
          unitPricePerPage = Math.round((printCost / (pageCount * copies)) * 100) / 100;
        } else {
          unitPricePerPage = singleRate;
          printCost = pageCount * copies * unitPricePerPage;
        }

        // Apply PricingRule bulk discount or shop rateCard bulk discount
        const totalPagesForFile = pageCount * copies;
        if (rule?.minPagesForDiscount && rule?.discountPricePerPage && totalPagesForFile >= rule.minPagesForDiscount) {
          unitPricePerPage = rule.discountPricePerPage;
          printCost = totalPagesForFile * unitPricePerPage;
        } else if (rateCard.bulkDiscountPercent > 0 && totalPagesForFile >= rateCard.bulkMinPages) {
          printCost = printCost * (1 - rateCard.bulkDiscountPercent / 100);
          unitPricePerPage = Math.round((printCost / totalPagesForFile) * 100) / 100;
        }
      }

      // Finishing & Lamination
      let bindingFee = 0;
      if (item.binding === 'SPIRAL') {
        bindingFee = rule?.bindingPrice && rule.bindingPrice > 0 ? rule.bindingPrice : rateCard.spiralBinding;
      } else if (item.binding === 'CORNER_STAPLE') {
        bindingFee = rateCard.cornerStaple;
      }

      const laminationCost = item.lamination
        ? physicalSheetsPerCopy * copies * rateCard.laminationA4
        : 0;

      const finishingCost = bindingFee * copies + laminationCost;
      const itemTotal = Math.round((printCost + finishingCost) * 100) / 100;

      subtotal += itemTotal;

      return {
        ...item,
        serviceType,
        unitPricePerPage: Math.round(unitPricePerPage * 100) / 100,
        totalPages: pageCount * copies,
        physicalSheets: physicalSheetsPerCopy * copies,
        printCost: Math.round(printCost * 100) / 100,
        finishingCost: Math.round(finishingCost * 100) / 100,
        itemTotal,
      };
    });

    subtotal = Math.round(subtotal * 100) / 100;
    const taxAmount = 0.0;
    const discountAmount = 0.0;
    const grandTotal = Math.round((subtotal + taxAmount - discountAmount) * 100) / 100;

    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString(); // 15 mins

    return {
      quoteId: `Q-${uuidv4().substring(0, 8).toUpperCase()}`,
      branchId,
      rateCard,
      items: calculatedItems,
      subtotal,
      taxAmount,
      discountAmount,
      grandTotal,
      expiresAt,
    };
  }
}
