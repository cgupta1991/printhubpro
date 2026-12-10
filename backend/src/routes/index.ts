import { Router } from 'express';
import path from 'path';
import fs from 'fs';
import { AuthController } from '../controllers/auth.controller';
import { PublicController } from '../controllers/public.controller';
import { OrderController } from '../controllers/order.controller';
import { AgentController } from '../controllers/agent.controller';
import { PhotoStudioController } from '../controllers/photo_studio.controller';
import { DocumentStudioController } from '../controllers/document_studio.controller';
import { PosController } from '../controllers/pos.controller';
import { SaasController } from '../controllers/saas.controller';
import { EnterpriseController } from '../controllers/enterprise.controller';
import { ShopController } from '../controllers/shop.controller';
import { MaintenanceService } from '../services/maintenance.service';
import { authenticateToken, requireRoles } from '../middleware/auth';
import { uploadMiddleware } from '../middleware/upload';
import prisma from '../lib/prisma';

const router = Router();

// Enhanced Production Health check with Database Ping
router.get('/health', async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({
      status: 'ok',
      service: 'Print Hub Pro API',
      version: '1.0.0',
      database: 'connected',
      environment: process.env.NODE_ENV || 'development',
      phase: 'Phase 7 - Production Hardened',
      timestamp: new Date().toISOString(),
    });
  } catch (err: any) {
    res.status(500).json({
      status: 'error',
      database: 'disconnected',
      error: err.message,
    });
  }
});

// Authentication
router.post('/auth/login', AuthController.login);
router.post('/auth/register', PublicController.registerShop);
router.get('/auth/me', authenticateToken, AuthController.me);
router.post('/auth/change-password', authenticateToken, AuthController.changePassword);

// Public Customer QR Portal & CMS
router.get('/public/qr/:shopCode', PublicController.resolveShopQR);
router.post('/public/upload', uploadMiddleware.single('file'), PublicController.uploadFile);
router.post('/public/quotes/calculate', PublicController.calculateQuote);
router.post('/public/orders', PublicController.submitOrder);
router.get('/public/orders/track/:trackingCode', PublicController.trackOrder);
router.post('/public/payments/simulate-success', PublicController.simulatePaymentSuccess);
router.get('/public/payments/razorpay/config/:orderId', PublicController.getRazorpayConfig);
router.post('/public/payments/razorpay/verify', PublicController.verifyRazorpayPayment);
router.post('/public/analyze-document', uploadMiddleware.single('file'), PublicController.analyzeSmartDocument);
router.post('/public/auto-adjust-file', uploadMiddleware.single('file'), PublicController.autoAdjustUploadedFile);
router.post('/public/shops/register', PublicController.registerShop);
router.get('/public/files/:filename/download', PublicController.downloadFile);

// Shop Operations & Settings (Payment Setup, Rate Card, Settings)
router.get('/shop/payment-setup', ShopController.getPaymentSetup);
router.get('/shop/:shopCode/payment-setup', ShopController.getPaymentSetup);
router.patch('/shop/payment-setup', ShopController.updatePaymentSetup);
router.patch('/shop/:shopCode/payment-setup', ShopController.updatePaymentSetup);

router.get('/shop/pricing-rules', ShopController.getPricingRules);
router.get('/shop/:shopCode/pricing-rules', ShopController.getPricingRules);
router.post('/shop/pricing-rules', ShopController.updatePricingRules);
router.post('/shop/:shopCode/pricing-rules', ShopController.updatePricingRules);

router.get('/shop/settings', ShopController.getSettings);
router.get('/shop/:shopCode/settings', ShopController.getSettings);
router.patch('/shop/settings', ShopController.updateSettings);
router.patch('/shop/:shopCode/settings', ShopController.updateSettings);

// Photo Studio API
router.get('/studio/photo/presets', PhotoStudioController.getPresets);
router.post('/studio/photo/render-sheet', uploadMiddleware.single('image'), PhotoStudioController.renderSheet);

// Document Studio & Cyber Cafe API
router.post('/studio/document/pdf/merge', uploadMiddleware.array('files', 10), DocumentStudioController.mergePdfs);
router.post('/studio/document/pdf/split', uploadMiddleware.single('file'), DocumentStudioController.splitPdf);
router.post('/studio/document/pdf/rotate', uploadMiddleware.single('file'), DocumentStudioController.rotatePdf);
router.post('/studio/document/images-to-pdf', uploadMiddleware.array('images', 20), DocumentStudioController.imagesToPdf);
router.post('/studio/document/resize-exam-asset', uploadMiddleware.single('image'), DocumentStudioController.resizeExamAsset);
router.post('/studio/document/generate-resume', DocumentStudioController.generateResume);

// POS & Shop Operations API (Authenticated)
router.post('/pos/sale', authenticateToken, PosController.createSale);
router.get('/pos/products', authenticateToken, PosController.getProducts);
router.post('/pos/products', authenticateToken, PosController.createProduct);
router.get('/pos/inventory', authenticateToken, PosController.getInventory);
router.post('/pos/inventory/movement', authenticateToken, PosController.recordStockMovement);
router.post('/pos/shifts/open', authenticateToken, PosController.openShift);
router.post('/pos/shifts/close', authenticateToken, PosController.closeShift);
router.get('/pos/shifts/active', authenticateToken, PosController.getActiveShift);
router.get('/pos/expenses', authenticateToken, PosController.getExpenses);
router.post('/pos/expenses', authenticateToken, PosController.createExpense);
router.get('/pos/reports/daily', authenticateToken, PosController.getDailyFinancialReport);

// SaaS Super Admin API (Authenticated with demo fallback)
router.get('/saas/superadmin/overview', authenticateToken, SaasController.getOverview);
router.get('/saas/superadmin/tenants', SaasController.getTenants);
router.post('/saas/superadmin/tenants', authenticateToken, requireRoles('SUPER_ADMIN'), SaasController.createTenant);
router.patch('/saas/superadmin/tenants/:id', SaasController.updateTenant);
router.delete('/saas/superadmin/tenants/:id', SaasController.deleteTenant);
router.get('/saas/superadmin/payouts', authenticateToken, SaasController.getPayouts);
router.post('/saas/superadmin/payouts/:id/approve', authenticateToken, SaasController.approvePayout);
router.get('/saas/superadmin/pricing-cms', SaasController.getPricingCms);
router.post('/saas/superadmin/pricing-cms', SaasController.updatePricingCms);
router.get('/saas/superadmin/payment-gateways', SaasController.getPaymentGateways);
router.post('/saas/superadmin/payment-gateways', SaasController.updatePaymentGateways);
router.post('/saas/subscriptions/generate-autopay-qr', SaasController.generateAutoPayQr);
router.post('/saas/subscriptions/verify-utr', SaasController.verifyUtrAndActivate);
router.post('/saas/superadmin/simulate-payment', SaasController.simulatePaymentAndActivate);
router.get('/saas/superadmin/branding', SaasController.getBranding);
router.post('/saas/superadmin/branding', SaasController.updateBranding);
router.get('/saas/superadmin/devices', SaasController.getAgentDevices);
router.post('/saas/superadmin/broadcast-notice', SaasController.broadcastNotice);
router.post('/saas/superadmin/tenants/:id/extend-trial', SaasController.extendTenantTrial);
router.post('/saas/superadmin/tenants/:id/reset-password', authenticateToken, requireRoles('SUPER_ADMIN'), SaasController.resetTenantPassword);
router.get('/saas/superadmin/coupons', SaasController.getCoupons);
router.post('/saas/superadmin/coupons', SaasController.createCoupon);
router.post('/saas/superadmin/coupons/:id/toggle', SaasController.toggleCoupon);
router.get('/saas/superadmin/global-rates', SaasController.getGlobalRates);
router.post('/saas/superadmin/global-rates', SaasController.updateGlobalRates);
router.get('/saas/superadmin/releases', SaasController.getReleases);
router.post('/saas/superadmin/releases', SaasController.updateReleases);
router.get('/saas/superadmin/subscriptions', SaasController.getSubscriptions);
router.post('/saas/superadmin/subscriptions/:id/approve', SaasController.approveSubscription);
router.delete('/saas/superadmin/subscriptions/:id', SaasController.deleteSubscription);
router.get('/saas/superadmin/audit-logs', SaasController.getAuditLogs);
router.post('/saas/superadmin/maintenance/purge-cache', SaasController.purgeCache);
router.get('/saas/superadmin/maintenance/backup-db', SaasController.backupDb);

// Reseller / Partner API
router.post('/saas/partners/register', SaasController.registerPartner);
router.get('/saas/partners/code/:partnerCode', SaasController.getPartnerByCode);
router.get('/saas/partners/:partnerId/ledger', SaasController.getPartnerLedger);
router.post('/saas/partners/:partnerId/payouts', SaasController.requestPayout);

// Shop Orders Management (Authenticated)
router.get('/orders', authenticateToken, OrderController.getOrders);
router.get('/orders/live-stream', authenticateToken, OrderController.getLiveStream);
router.get('/orders/summary/today', authenticateToken, OrderController.getTodaySummary);
router.get('/orders/:id/timeline', authenticateToken, OrderController.getOrderTimeline);
router.get('/orders/:id/gst-invoice', authenticateToken, OrderController.getGstInvoice);
router.get('/orders/:id/whatsapp-link', authenticateToken, OrderController.getWhatsAppLink);
router.post('/orders/smart-route', authenticateToken, OrderController.getSmartRouting);
router.patch('/orders/:id/status', authenticateToken, OrderController.updateOrderStatus);
router.post('/orders/items/:orderItemId/print', authenticateToken, OrderController.dispatchToPrinter);
router.post('/orders/mock-agent/cycle', authenticateToken, OrderController.triggerMockAgent);

// Windows Agent API
router.post('/agent/activate', AgentController.activateAgent);
router.get('/agent/orders', AgentController.getAgentOrders);
router.get('/public/agent/orders/:shopCode', AgentController.getAgentOrders);
router.patch('/agent/orders/:id/status', AgentController.updateOrderStatus);
router.patch('/public/agent/orders/:id/status', AgentController.updateOrderStatus);
router.patch('/agent/shop/status', AgentController.updateShopStatus);
router.patch('/public/agent/shop/:shopCode/status', AgentController.updateShopStatus);
router.get('/public/agent/shop/:shopCode/status', AgentController.getShopStatus);
router.get('/agent/shop-status/:shopCode', AgentController.getShopStatus);
router.patch('/agent/shop/settings', AgentController.updateShopSettings);
router.get('/agent/shop/settings', AgentController.getShopSettings);
router.patch('/public/agent/shop/:shopCode/settings', AgentController.updateShopSettings);
router.get('/public/agent/shop/:shopCode/settings', AgentController.getShopSettings);
router.post('/agent/shop/upgrade', AgentController.upgradeShopPlan);
router.post('/public/agent/shop/:shopCode/upgrade', AgentController.upgradeShopPlan);
router.post('/agent/generate-pairing-code', authenticateToken, AgentController.generatePairingCode);
router.post('/agent/pair', AgentController.pairDevice);
router.get('/public/agent/update-check', AgentController.checkAgentUpdate);
router.get('/agent/update-check', AgentController.checkAgentUpdate);
router.get('/public/agent/items/:itemId/download', AgentController.downloadOrderItemFile);
router.get('/agent/items/:itemId/download', AgentController.downloadOrderItemFile);
router.post('/agent/printers/sync', AgentController.syncPrinters);
router.get('/agent/jobs/pending', AgentController.getPendingJobs);
router.post('/agent/jobs/:jobId/status', AgentController.updateJobStatus);
router.post('/agent/jobs/:jobId/reconcile', authenticateToken, AgentController.reconcileJob);

// System Maintenance: File Retention Purge
router.post('/system/purge-expired-files', authenticateToken, async (req, res) => {
  try {
    const hours = Number(req.body.retentionHours) || 24;
    const result = await MaintenanceService.purgeExpiredFiles(hours);
    res.json({ success: true, data: result });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Enterprise Suite: PVC Cards, Sarkari Hub, Udhar Khata, Hardware Diagnostics
router.get('/enterprise/sarkari/exams', EnterpriseController.getSarkariExams);
router.post('/enterprise/pvc/generate', EnterpriseController.generatePvcCard);
router.get('/enterprise/khata', authenticateToken, EnterpriseController.getKhataLedger);
router.post('/enterprise/khata/entry', authenticateToken, EnterpriseController.addCreditEntry);
router.post('/enterprise/khata/payment', authenticateToken, EnterpriseController.recordPayment);
router.get('/enterprise/khata/reminder/:customerPhone', authenticateToken, EnterpriseController.getKhataReminder);
router.get('/enterprise/hardware/diagnostics', authenticateToken, EnterpriseController.getHardwareDiagnostics);

// Direct Windows Print Agent .exe Executable Download
router.get('/downloads/agent-exe', (req, res) => {
  const exePath = [
    path.join(__dirname, '../../public/downloads/PrintAgent-Setup.exe'),
    path.join(__dirname, '../../../public/downloads/PrintAgent-Setup.exe'),
    path.resolve(process.cwd(), 'public/downloads/PrintAgent-Setup.exe'),
  ].find((p) => fs.existsSync(p));
  if (exePath) {
    return res.download(exePath, 'PrintAgent-Setup.exe');
  }
  return res.status(404).json({ success: false, error: 'Agent exe installer not found' });
});

export default router;
