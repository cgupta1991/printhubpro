# Print Hub Pro — Phase-by-Phase Implementation Plan

## Phase 0: Foundation & Product Skeleton (Current)
- [x] Repository audit & environment check
- [x] Engineering documentation & specs (`docs/`)
- [x] Monorepo setup (`package.json`, TypeScript configs, ESLint)
- [x] Shared types package (`packages/shared-types`)
- [x] Backend API skeleton with Prisma schema & seed data (`backend/`)
- [x] Multi-tenant authentication, role guards, and tenant isolation tests
- [x] Frontend shell with responsive layout & bilingual (EN/HI) switcher (`apps/web`)
- [x] Flutter companion app skeleton (`apps/mobile-flutter`)

## Phase 1: Customer QR & Core Print Order Flow
- [ ] Shop QR resolver endpoint & public shop profile
- [ ] Mobile-first upload UI with chunking and progress
- [ ] Server-side pricing engine with versioned quotes
- [ ] Order creation with Cash-at-counter & Sandbox UPI adapter
- [ ] Shop owner live orders dashboard & print queue timeline
- [ ] Mock Windows Print Agent adapter for E2E testing

## Phase 2: Professional Photo Studio
- [ ] In-browser photo editor (crop, rotate, brightness, contrast, sharpness)
- [ ] Passport / Visa photo presets (35x45mm, 2x2 inch)
- [ ] Multi-photo sheet packing onto 4x6 / A4 photo paper
- [ ] High-DPI print-ready PDF export

## Phase 3: Document Studio & Cyber Cafe Tools
- [ ] PDF merge, split, extract, rotate, and reorder
- [ ] Sarkari exam photo & signature resize tool (exact KB & pixel constraints)
- [ ] Multi-page scanner import & PDF compiler
- [ ] Resume & ID card quick templates

## Phase 4: Windows Print Agent & Printer Integration
- [ ] Secure 6-digit device pairing protocol
- [ ] Windows background service + system tray app
- [ ] Printer capability detection (paper trays, duplex, color)
- [ ] Offline local spooler & reconciliation logic

## Phase 5: Counter POS & Shop Management
- [ ] Counter billing for walk-in retail items & photocopies
- [ ] Split payments (Cash + UPI) and printed GST/thermal receipts
- [ ] Inventory management (paper reams, toner, cartridge)
- [ ] Daily cash shift opening/closing and expense tracking

## Phase 6: SaaS Super Admin & White-Label Partner Portal
- [ ] Multi-tenant subscription plans and feature flags
- [ ] Super Admin tenant monitoring & usage telemetry
- [ ] Reseller / Partner attribution, commission ledger, and custom domains

## Phase 7: Production Hardening & Release Verification
- [ ] Security audits & IDOR pen-testing
- [ ] Performance benchmarks & load testing
- [ ] Browser visual QA on mobile, tablet, and desktop
- [ ] Deployment runbooks & Docker compose configurations
