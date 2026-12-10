# Print Hub Pro — Product Requirements Document (PRD)

## 1. Executive Summary
**Print Hub Pro** is an India-first, multi-tenant SaaS operating system designed for Xerox shops, Cyber Cafes, Photo Studios, CSC service centres, college print shops, and commercial printing businesses.

It connects:
1. **Self-Service Customers (PWA / Mobile Web & Flutter)**: Scan shop QR, upload documents/photos, configure print specs, view live quotes, pay via UPI/Counter, and track pickup.
2. **Shop Operators & Staff (Web Dashboard, Counter POS & Flutter Companion)**: Manage incoming orders, real-time print queue, photo editing, document tools, inventory, cash shifts, and billing.
3. **Hardware Automation (Windows Print Agent)**: Seamlessly polls and prints queued jobs directly to physical USB/network printers without WhatsApp or thumb drives.
4. **Platform Owners (Super Admin & White-label Resellers)**: Manage subscriptions, partner commissions, multi-tenant isolation, and telemetry.

---

## 2. Core Personas & Use Cases

### Persona 1: Walk-in Customer (College student, citizen, business person)
- **Problem**: Long lines at Xerox shops, having to email or WhatsApp personal documents (Aadhaar, marksheet, resume) to the shopkeeper's personal number.
- **Goal**: Scan QR at shop counter, upload files securely, pick exact print settings (B&W/Color, single/double sided, copies), pay via UPI or Cash, get token number and collect prints.

### Persona 2: Shop Owner / Operator (Ramesh, Cyber Cafe / Xerox Owner)
- **Problem**: WhatsApp inbox cluttered with 500 customer PDFs daily, manually calculating page prices, managing loose cash change, dealing with printer paper jams and duplicate prints.
- **Goal**: Unified live dashboard and Flutter mobile app with chime sound on new order, one-click print spooling, POS billing, daily sales tally, and inventory tracking.

### Persona 3: Photo Studio Artist
- **Problem**: Manually arranging passport photos onto 4x6 photo paper in Photoshop takes 5-10 minutes per customer.
- **Goal**: In-browser Photo Studio that takes a phone photo, crops to 35x45mm passport size, adjusts contrast/brightness, packs 8 or 16 photos onto a 4x6 sheet, and outputs high-DPI print-ready PDF in 15 seconds.

### Persona 4: Platform Super Admin / Reseller
- **Problem**: Onboarding print shops across cities, managing monthly SaaS subscriptions, and providing white-label portals for local distributors.
- **Goal**: Multi-tenant administration, automated billing, feature flags, and commission tracking.

---

## 3. High-Level Feature Modules

| Module | Interface | Key Capabilities |
|---|---|---|
| **Customer QR Portal** | Responsive PWA / Mobile Web | QR resolver, chunked upload, preview thumbnails, print options, dynamic quotes, UPI/Counter pay, order tracker, Hindi/English |
| **Mobile Companion App** | Flutter (Android / iOS) | Shop Owner push notifications, chime audio on order, live orders, mobile document scanner, daily revenue summary |
| **Shop Dashboard & POS** | Web App (React / TS) | Live order pipeline, print queue, counter POS, invoice generation, customer CRM, catalog, inventory & expenses |
| **Photo Studio** | Web Canvas / Image Engine | Passport/Visa presets (35x45mm, 2x2 in, etc.), non-destructive editing, sheet packing (4x6, A4), high-DPI PDF export |
| **Document Studio** | Web / PDF Pipeline | PDF merge, split, extract, rotate, compress, photo/signature resizer for exam forms, resume/card templates |
| **Windows Print Agent** | Background Service + Tray | Device pairing, driver discovery, verified job download, spooling to physical printers, state reconciliation |
| **Super Admin & Partner** | Web Portal | Tenant isolation, subscription tiers, commission ledger, custom domain white-labeling |

---

## 4. Non-Negotiable Product & Security Principles
1. **Zero WhatsApp Dependency**: Customer files are transferred strictly over encrypted HTTPS with temporary expiration.
2. **Authoritative Server**: Frontend never dictates pricing, permissions, or payment validity; server calculates all quotes and verifies payments.
3. **Strict Multi-Tenancy**: Every database record is partitioned by `tenantId` and `shopId`. Cross-tenant data access is blocked at the ORM/service layer.
4. **Idempotent Print Jobs**: An uncertain print job is never silently re-printed; it must be reconciled to prevent wasting customer paper and shop toner.
