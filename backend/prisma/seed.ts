import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting Print Hub Pro Production Database Seed...');

  // 1. Clean existing records in correct foreign key order
  await prisma.auditLog.deleteMany();
  await prisma.paymentTransaction.deleteMany();
  await prisma.printJob.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.customerOrder.deleteMany();
  await prisma.pricingRule.deleteMany();
  await prisma.printer.deleteMany();
  await prisma.agentDevice.deleteMany();
  await prisma.stockMovement.deleteMany();
  await prisma.inventoryItem.deleteMany();
  await prisma.cashShift.deleteMany();
  await prisma.expense.deleteMany();
  await prisma.commissionRecord.deleteMany();
  await prisma.partnerPayout.deleteMany();
  await prisma.user.deleteMany();
  await prisma.branch.deleteMany();
  await prisma.shop.deleteMany();
  await prisma.tenant.deleteMany();
  await prisma.partner.deleteMany();

  const passwordHash = await bcrypt.hash('password123', 10);
  const adminPasswordHash = await bcrypt.hash('admin123', 10);

  // 2. Create Reseller Partner
  const partner = await prisma.partner.create({
    data: {
      name: 'NCR Print Connect Ltd',
      email: 'partner@printhub.local',
      brandName: 'NCR Print Hub',
      partnerCode: 'PARTNER-NCR-01',
      customDomain: 'ncr.printhub.local',
      commissionRate: 0.20, // 20%
      totalEarned: 1850.0,
      payoutEligibleBalance: 850.0,
    },
  });

  // 3. Create Demo Tenants
  const tenant = await prisma.tenant.create({
    data: {
      name: 'Shiv Graphics & Xerox Hub',
      slug: 'shiv-xerox',
      plan: 'PRO',
      status: 'ACTIVE',
      partnerId: partner.id,
    },
  });

  const tenantCollege = await prisma.tenant.create({
    data: {
      name: 'College Campus Cyber Cafe',
      slug: 'campus-cafe',
      plan: 'STARTER',
      status: 'ACTIVE',
      partnerId: partner.id,
    },
  });

  // 4. Create Shop under Tenant
  const shop = await prisma.shop.create({
    data: {
      tenantId: tenant.id,
      name: 'Shiv Xerox & Cyber Cafe',
      shopCode: 'SHIV-01',
      tagline: 'Fast Printing, Photo Studio & Online Forms',
      accentColor: '#2563EB',
      upiId: 'shivxerox@upi',
      isActive: true,
    },
  });

  // 5. Create Branches
  const branch = await prisma.branch.create({
    data: {
      shopId: shop.id,
      name: 'College Road Main Branch',
      address: 'Shop 12, Opposite University Gate, MG Road',
      phone: '+91 98765 43210',
      isOnline: true,
    },
  });

  // 6. Create Users across all roles
  // Role 1: SUPER_ADMIN
  const superAdmin = await prisma.user.create({
    data: {
      tenantId: tenant.id,
      email: 'admin@printhub.local',
      passwordHash: adminPasswordHash,
      fullName: 'Vikram Malhotra (Super Admin)',
      role: 'SUPER_ADMIN',
    },
  });

  // Role 2: SHOP_OWNER (Cyber Cafe / Xerox Owner)
  const shopOwner = await prisma.user.create({
    data: {
      tenantId: tenant.id,
      branchId: branch.id,
      email: 'owner@printhub.local',
      passwordHash,
      fullName: 'Ramesh Sharma (Owner)',
      role: 'SHOP_OWNER',
    },
  });

  // Role 3: OPERATOR (Counter Staff)
  const operatorStaff = await prisma.user.create({
    data: {
      tenantId: tenant.id,
      branchId: branch.id,
      email: 'staff@printhub.local',
      passwordHash,
      fullName: 'Sunil Kumar (Counter Operator)',
      role: 'OPERATOR',
    },
  });

  // Role 4: RESELLER_PARTNER User
  const partnerUser = await prisma.user.create({
    data: {
      tenantId: tenant.id,
      email: 'partner@printhub.local',
      passwordHash,
      fullName: 'Anil Gupta (Reseller Partner)',
      role: 'RESELLER_PARTNER',
    },
  });

  // 7. Pricing Rules
  await prisma.pricingRule.createMany({
    data: [
      {
        branchId: branch.id,
        paperSize: 'A4',
        colorMode: 'BW',
        isDuplex: false,
        pricePerPage: 2.0,
        minPagesForDiscount: 50,
        discountPricePerPage: 1.5,
        bindingPrice: 30.0,
      },
      {
        branchId: branch.id,
        paperSize: 'A4',
        colorMode: 'BW',
        isDuplex: true,
        pricePerPage: 3.0,
        minPagesForDiscount: 50,
        discountPricePerPage: 2.5,
        bindingPrice: 30.0,
      },
      {
        branchId: branch.id,
        paperSize: 'A4',
        colorMode: 'COLOR',
        isDuplex: false,
        pricePerPage: 10.0,
        minPagesForDiscount: 20,
        discountPricePerPage: 8.0,
        bindingPrice: 30.0,
      },
      {
        branchId: branch.id,
        paperSize: 'PHOTO_4X6',
        colorMode: 'COLOR',
        isDuplex: false,
        pricePerPage: 40.0,
        bindingPrice: 0.0,
      },
    ],
  });

  // 8. Printers
  const laserPrinter = await prisma.printer.create({
    data: {
      shopId: shop.id,
      branchId: branch.id,
      name: 'Canon imageRUNNER 2520 (High Speed)',
      model: 'iR2520 Heavy Duty',
      type: 'LASER',
      isColor: false,
      isDuplex: true,
      supportedPapers: 'A4,A3,Legal',
      isOnline: true,
    },
  });

  const photoPrinter = await prisma.printer.create({
    data: {
      shopId: shop.id,
      branchId: branch.id,
      name: 'Epson EcoTank L8050 (Photo & PVC)',
      model: 'L8050 6-Color Inktank',
      type: 'INKJET',
      isColor: true,
      isDuplex: false,
      supportedPapers: 'A4,PHOTO_4X6,CR80_PVC',
      isOnline: true,
    },
  });

  // 9. Realistic Sample Customer Orders across different live states
  // Order 1: QUEUED (Self-service online QR order)
  const order1 = await prisma.customerOrder.create({
    data: {
      shopId: shop.id,
      branchId: branch.id,
      orderNumber: 'PHP-2026-0001',
      trackingCode: 'PHP-101',
      pickupCode: '4291',
      customerPhone: '9876543210',
      customerName: 'Rahul Verma',
      status: 'QUEUED',
      paymentStatus: 'PAID',
      paymentMethod: 'UPI_ONLINE',
      subtotal: 36.0,
      grandTotal: 36.0,
      notes: 'Customer requested 2 copies with corner staple',
      items: {
        create: {
          fileId: 'mock-file-101',
          fileName: 'Final_Semester_Project_Report.pdf',
          filePath: '/mock_storage/Final_Semester_Project_Report.pdf',
          mimeType: 'application/pdf',
          fileSizeBytes: 2450000,
          pageCount: 18,
          copies: 1,
          paperSize: 'A4',
          colorMode: 'BW',
          isDuplex: false,
          itemTotal: 36.0,
        },
      },
    },
  });

  // Order 2: PRINTING (Currently in spooler)
  const order2 = await prisma.customerOrder.create({
    data: {
      shopId: shop.id,
      branchId: branch.id,
      orderNumber: 'PHP-2026-0002',
      trackingCode: 'PHP-102',
      pickupCode: '8821',
      customerPhone: '9811223344',
      customerName: 'Priya Sharma (Advocate)',
      status: 'PRINTING',
      paymentStatus: 'PAID',
      paymentMethod: 'UPI_ONLINE',
      subtotal: 120.0,
      grandTotal: 120.0,
      notes: 'High court legal case citations',
      items: {
        create: {
          fileId: 'mock-file-102',
          fileName: 'Supreme_Court_Affidavit.pdf',
          filePath: '/mock_storage/Supreme_Court_Affidavit.pdf',
          mimeType: 'application/pdf',
          fileSizeBytes: 1800000,
          pageCount: 40,
          copies: 1,
          paperSize: 'A4',
          colorMode: 'BW',
          isDuplex: true,
          itemTotal: 120.0,
        },
      },
    },
  });

  // Order 3: READY_FOR_PICKUP (Completed printing, customer notified)
  const order3 = await prisma.customerOrder.create({
    data: {
      shopId: shop.id,
      branchId: branch.id,
      orderNumber: 'PHP-2026-0003',
      trackingCode: 'PHP-103',
      pickupCode: '1934',
      customerPhone: '9822334455',
      customerName: 'Amit Saxena',
      status: 'READY_FOR_PICKUP',
      paymentStatus: 'PAID',
      paymentMethod: 'UPI_ONLINE',
      subtotal: 50.0,
      grandTotal: 50.0,
      items: {
        create: {
          fileId: 'mock-file-103',
          fileName: 'Passport_Photos_8_Copies.pdf',
          filePath: '/mock_storage/Passport_Photos_8_Copies.pdf',
          mimeType: 'application/pdf',
          fileSizeBytes: 850000,
          pageCount: 1,
          copies: 1,
          paperSize: 'PHOTO_4X6',
          colorMode: 'COLOR',
          isDuplex: false,
          itemTotal: 50.0,
        },
      },
    },
  });

  // 10. Sample Inventory Items
  await prisma.inventoryItem.createMany({
    data: [
      {
        shopId: shop.id,
        name: 'JK Copier A4 75 GSM (500 Sheets)',
        category: 'PAPER',
        unit: 'REAM',
        currentStock: 24,
        reorderLevel: 5,
        costPrice: 280.0,
      },
      {
        shopId: shop.id,
        name: 'Canon NPG-51 Black Laser Toner',
        category: 'TONER',
        unit: 'CARTRIDGE',
        currentStock: 3,
        reorderLevel: 1,
        costPrice: 1650.0,
      },
      {
        shopId: shop.id,
        name: 'CR-80 Thermal PVC Plastic Cards',
        category: 'PVC_CARD',
        unit: 'PIECE',
        currentStock: 200,
        reorderLevel: 50,
        costPrice: 12.0,
      },
      {
        shopId: shop.id,
        name: 'Glossy Photo Paper 4x6 (200 Sheets)',
        category: 'PHOTO_PAPER',
        unit: 'PACK',
        currentStock: 8,
        reorderLevel: 2,
        costPrice: 320.0,
      },
    ],
  });

  // 11. Sample Commission Records for Reseller Partner
  await prisma.commissionRecord.createMany({
    data: [
      {
        partnerId: partner.id,
        tenantId: tenant.id,
        subscriptionAmount: 4999.0,
        commissionAmount: 999.8,
        status: 'PAID',
      },
      {
        partnerId: partner.id,
        tenantId: tenantCollege.id,
        subscriptionAmount: 2499.0,
        commissionAmount: 499.8,
        status: 'APPROVED',
      },
    ],
  });

  // 12. Sample Partner Payout Request for Super Admin Approval
  await prisma.partnerPayout.create({
    data: {
      partnerId: partner.id,
      amount: 850.0,
      status: 'REQUESTED',
      payoutMethod: 'UPI',
      payoutAccount: 'ncrconnect@okaxis',
      notes: 'Commission payout request for Q4',
    },
  });

  console.log('✅ Production Seed Completed Successfully!');
  console.log('================================================================');
  console.log('TEST LOGINS AVAILABLE:');
  console.log('1. Super Admin    : admin@printhub.local   / admin123');
  console.log('2. Shop Owner     : owner@printhub.local   / password123');
  console.log('3. Counter Staff  : staff@printhub.local   / password123');
  console.log('4. Reseller       : partner@printhub.local / password123');
  console.log('5. Customer Shop  : SHIV-01 (Shiv Xerox & Cyber Cafe)');
  console.log('================================================================');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
