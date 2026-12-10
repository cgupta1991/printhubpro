# PRINT HUB PRO — Master Build Specification for Google Antigravity

**Document type:** Product Requirements + UX Specification + Architecture + Build Instructions + Acceptance Criteria  
**Working product name:** Print Hub Pro  
**Market:** India-first, multi-tenant SaaS for Xerox shops, cyber cafes, photo studios, CSC-style service centres, college print centres and commercial print shops  
**Primary experience:** Customer QR/PWA + Shop Owner Dashboard + Counter POS + Windows Print Agent + SaaS Super Admin + Partner/White-label Portal  
**Language:** English and Hindi from day one; architecture must support additional locales  

---

# 0. MASTER INSTRUCTION TO ANTIGRAVITY

You are the lead product engineer, solution architect, senior UI/UX designer, security engineer, QA lead and implementation agent for **Print Hub Pro**. Build the complete, usable product described in this document. Do not create only a static design, a clickable mockup, a landing page, or disconnected CRUD screens. The result must be a cohesive full-stack system with real database persistence, authentication, permissions, validations, business logic, API contracts, job processing, printer-agent integration boundaries, tests and deployment documentation.

## First actions are mandatory

1. Inspect the entire existing workspace before changing anything. Identify the current framework, runtime versions, database, routes, components, naming conventions, existing modules, tests, deployment method and any existing business logic.
2. If this workspace already contains an application, preserve it. Do not replace the stack or delete existing features without a documented reason. Extend the existing architecture safely. Back up or use a Git branch before large changes.
3. If the workspace is empty, use the greenfield defaults in Section 22. Check official package documentation and the latest stable compatible versions at implementation time. Pin dependencies and commit lockfiles.
4. Create these project documents before major implementation: `docs/PRODUCT_REQUIREMENTS.md`, `docs/ARCHITECTURE.md`, `docs/DATABASE_DESIGN.md`, `docs/API_CONTRACTS.md`, `docs/UX_DESIGN_SYSTEM.md`, `docs/SECURITY_THREAT_MODEL.md`, `docs/IMPLEMENTATION_PLAN.md`, and `docs/TEST_STRATEGY.md`.
5. If Antigravity subagents are available, delegate independent workstreams (UX/design system, backend/domain, customer studio, Windows agent, QA/security) with clear file ownership. Integrate changes through reviewed diffs. Do not let agents edit the same core files concurrently.
6. Build in the phases specified in Section 24. After each phase, run automated tests, static analysis, migrations from a clean database, linting, type checks and a browser-based smoke test. Fix failures before moving forward.
7. Use Antigravity browser tools where available to open the running application, exercise real user flows, inspect console/network errors and capture screenshots of important screens. Do not mark a feature complete solely because code was generated.
8. Keep a `docs/IMPLEMENTATION_STATUS.md` with completed, in-progress, blocked and not-yet-integrated items. Update it at the end of every phase.
9. Never fabricate successful payment, printer, email, SMS, OCR, background-removal or government-service integrations. If credentials or hardware are unavailable, implement a clearly marked sandbox/mock adapter and document the exact production setup required.
10. Do not stop after planning. Once the plan is approved or the repository constraints are understood, proceed to implement the first complete vertical slice, then continue phase by phase. Ask the user only when a genuinely blocking decision or secret is required. Use safe defaults for everything else.

## Non-negotiable product rules

- One integrated product, not a collection of unrelated mini-apps.
- Premium, consistent UI across every screen and role.
- Every visible primary action must work or be explicitly disabled with a reason. No fake buttons, placeholder charts or hard-coded success states.
- The server is authoritative for prices, permissions, payment state, file ownership and job state.
- Every tenant-owned record must be tenant-isolated at the database/query, service and authorization layers.
- Customer originals must never be destructively modified. Editing is non-destructive until an output is rendered.
- A print job with an uncertain spooler result must never be silently auto-printed again. Reconcile first to prevent duplicate copies.
- Customer documents are sensitive. Minimize collection, restrict access, encrypt transport/storage, expire temporary assets and log access without logging document contents.
- Do not impersonate government portals or suggest that the platform is an official government service. Government form submission integrations may only be added through authorized, verified APIs or providers.
- Never store customer OTPs, passwords or unrelated credentials. Do not bypass CAPTCHA, payment checks or identity-verification systems.

---

# 1. PRODUCT VISION

Build the most complete India-first **Print Shop Operating System**: QR-based self-service printing plus professional photo editing, passport/visa photo studio, document tools, cyber cafe workflows, counter POS, business management, multiple printers/computers/branches, remote print monitoring, subscriptions, reseller and white-label SaaS management.

The product should serve both workflows:

**Self-service customer:** Scan shop QR → upload or scan documents → edit photo/document → choose print specifications → see a transparent price → pay online or at counter → track order → collect printed output.

**Shop operator:** Receive QR and counter orders → verify/adjust files → edit photos → arrange print sheets → select printer → manage queue → print → collect payment → issue receipt → reconcile failed/partial jobs → manage customers, stock, expenses, staff and reports.

**Platform owner:** Manage tenants, subscriptions, feature entitlements, partners, white-label brands, payment settlements, usage, support, agent releases, audit events and platform health.

The system must work for a single small shop and scale to multi-branch businesses and thousands of tenant shops without redesigning the domain model.

# 2. PRODUCT MODULES AND NAVIGATION

Use role-aware navigation. Do not show every admin feature to customer users.

## 2.1 Customer QR Portal / PWA

- Shop-branded landing and upload page.
- Upload from device, camera capture and supported document sources.
- Multi-file upload with progress, retry and clear limits.
- Document/photo preview and editor.
- Photo Studio and Document Studio launchers.
- Print configuration and live price quote.
- Customer contact details only when needed; optional guest checkout.
- Online payment or pay-at-counter option according to shop settings.
- Order status and pickup code/receipt.
- Language switch (English/Hindi).
- Accessibility, mobile-first layout and low-bandwidth upload behavior.

## 2.2 Shop Owner Dashboard

1. Overview
2. Live Orders
3. Print Queue
4. Photo Studio
5. Document Studio
6. Customer Manager
7. Counter POS
8. Products & Services
9. Pricing Rules
10. Printers
11. Computers / Print Agents
12. Branches
13. Staff & Permissions
14. Inventory (paper, ink, toner, accessories)
15. Expenses
16. Payments & Refunds
17. Invoices / Receipts
18. Reports & Analytics
19. QR Codes & Shop Posters
20. Customer Portal Branding
21. Subscription & Plan
22. Referrals / Partner Program (when enabled)
23. Support Tickets
24. Notifications
25. Settings / Audit Log

## 2.3 Windows Print Agent

- Secure shop/device pairing.
- Device and branch assignment.
- Printer discovery and capability reporting.
- Multiple printer profiles and routing rules.
- Job receive, verify, download, spool, status and reconciliation.
- Offline local queue for jobs already authorized and downloaded.
- System tray status and diagnostics.
- Background service plus user-session companion process where necessary.
- Signed software updates and version reporting.

## 2.4 SaaS Super Admin

- Platform overview and health.
- Tenants, shops and branch management.
- Users, roles, permissions and account status.
- Plans, trials, subscriptions, invoices and entitlements.
- Payment gateway configuration and transaction monitoring.
- Platform-wide usage and storage reports.
- Agent/device fleet and release channels.
- Partner/reseller, referrals, commission ledger and payout approvals.
- White-label brands, custom domains and feature flags.
- Support tickets and announcements.
- Audit logs, security events and operational settings.

## 2.5 Partner / White-label Portal

- Partner dashboard and attributed shops.
- Shop onboarding through partner link.
- Partner branding, logo, domain and support details.
- Commission ledger, eligible balance, payout request and payout history.
- Allowed plan/pricing controls within platform-defined limits.
- Shop health and subscription visibility limited to attributed tenants.
- No cross-tenant document access.

---

# 3. CUSTOMER WORKFLOWS

## 3.1 QR-to-print happy path

1. Customer scans a shop/branch QR.
2. Backend resolves active shop, branch, branding, available services, current prices and opening status.
3. Customer selects files or captures a document/photo.
4. System validates file type, size, page count and security scan result.
5. Generate previews and page thumbnails without exposing public storage URLs.
6. Customer chooses print settings per file or applies settings in bulk.
7. Server calculates and returns a versioned quote with a complete line-item breakdown.
8. Customer confirms and selects payment method.
9. For online payment, create payment order server-side and verify webhook/signature server-side. Do not trust a client redirect as proof of payment.
10. Once payment or counter authorization is valid, create a queued print job with an immutable job manifest.
11. Route to a compatible online agent/printer. Display queue state and estimated wait only if calculated from real queue data.
12. Agent returns accepted, downloading, spooling, printing, completed, failed or uncertain status with timestamps and diagnostic codes.
13. Customer sees a receipt and pickup status. Shop operator can mark handed over.
14. Temporary source and rendered documents are deleted according to retention policy. Keep only necessary order, payment and audit metadata.

## 3.2 Customer states

`draft → uploading → processing → needs_review → quoted → awaiting_payment → paid/authorized_at_counter → queued → assigned → downloading → spooling → printing → completed → ready_for_pickup → handed_over`

Exception states: `upload_failed`, `processing_failed`, `payment_failed`, `cancelled`, `partially_printed`, `print_failed`, `uncertain_print_state`, `refund_pending`, `refunded`, `expired`.

All state transitions must be validated by backend domain services. Store immutable job events. Never allow frontend code to set arbitrary statuses.

## 3.3 Customer privacy controls

- Show an understandable notice before uploading documents.
- Explain file-processing and deletion periods.
- Support guest order tracking with a short-lived signed token or OTP flow; do not expose predictable order IDs.
- Avoid showing document filenames or thumbnails on public order pages after the session expires.
- Allow shop owner to configure retention within platform safety limits.
- Provide deletion-on-completion policy for temporary files.

---

# 4. ADVANCED PHOTO STUDIO

This is a first-class product module, not a small upload dialog. It must feel like a professional, simplified photo-editing and print-layout studio.

## 4.1 Editor workspace

Layout:
- Left panel: image library, upload, layers/assets and preset selector.
- Center: large canvas with fit-to-screen, zoom, rulers/guides and checkerboard/neutral canvas where relevant.
- Right panel: contextual adjustment and print-property controls.
- Top toolbar: undo, redo, reset, compare original, save draft, export and print.
- Mobile: responsive stacked editor with bottom tool drawer and large preview.

Features:
- Upload multiple photos and switch between them.
- Apply edits to one photo or batch-apply compatible settings to selected photos.
- Before/after comparison.
- Undo/redo history.
- Non-destructive transform stack.
- Original image remains immutable.
- Autosave draft state safely; do not autosave sensitive image binaries to public or shared browser storage.
- Warn when source image resolution is insufficient for selected print dimensions.

## 4.2 Basic editing tools

- Crop: free, 1:1, 3:2, 4:3, 5:7, 4:5, 2:3, 16:9 and custom ratio.
- Rotate: 90°, 180°, 270° and fine rotation.
- Flip horizontal and vertical.
- Resize by pixels, mm, cm or inches.
- Zoom, pan and fit.
- Straighten and perspective correction where technically supported.
- Borders, rounded corners where appropriate, simple frames and watermark.
- Remove metadata/EXIF on exported copies unless user explicitly needs permitted metadata.

## 4.3 Professional image adjustments

Implement real pixel transformations with a clear, predictable preview:

- Brightness
- Contrast
- Exposure
- Gamma
- Saturation
- Vibrance
- Temperature / white balance
- Tint
- Highlights
- Shadows
- Whites
- Blacks
- Sharpness
- Clarity/local contrast where available
- Noise reduction
- Blur
- Grayscale / monochrome
- Sepia
- Auto enhance
- Auto white balance
- Red-eye reduction where detectable

Requirements:
- Use sliders with exact numeric values and reset per control.
- Provide a global reset and per-section reset.
- Show warnings when adjustments clip highlights/shadows or produce low-resolution output.
- Use a performant preview pipeline (WebGL/WebAssembly/Canvas as appropriate) and render final output with a consistent image-processing engine.
- Keep preview and final render behavior as close as possible; add tests comparing transformations.

## 4.4 Background and portrait tools

- Background remove via a pluggable provider or local model, with provider status and cost controls.
- Manual background erase/restore brush and edge refinement if supported.
- Replace background with white, light blue, light grey, red or custom color; templates must be shop-configurable.
- Hair/edge quality preview and warning for poor segmentation.
- Face detection and head-position guidance for ID/passport photo templates.
- User must approve AI/automatic changes before export.
- Clearly label AI-generated or AI-modified backgrounds. Never imply that every government/visa authority accepts a given edit.

## 4.5 Photo size presets and DPI

Include editable presets, not hard-coded legal guarantees:

- Generic passport-style 35 × 45 mm.
- 25 × 35 mm small ID photo.
- 25 × 25 mm square/stamp photo.
- 2 × 2 inch photo.
- 3R (3.5 × 5 inch), 4R (4 × 6 inch), 5R (5 × 7 inch), 6R (6 × 8 inch), 8R (8 × 10 inch).
- A6, A5, A4 and custom dimensions.
- Custom width/height and bleed/margin controls.
- Units: px, mm, cm and inch.
- Export resolution: 150, 300 and 600 DPI options, subject to source and printer capability.
- Portrait/landscape orientation.
- Fit, fill, actual size and crop-to-fill options.
- Templates must store jurisdiction/purpose, dimensions, face/head-position rules if any, background rule, validity/version date and source/notes. Admins can update templates. Do not claim a generic preset is accepted by every passport, visa, exam or government authority.

## 4.6 Passport / visa / ID photo sheet maker

- Select one or more photos.
- Select a named template or custom size.
- Select paper size and paper type.
- Choose number of copies per person and total copies.
- Auto-pack multiple photos onto one sheet using printable area, margins, spacing, bleed and printer capability.
- Rotation optimization only where safe and permitted.
- Add cut lines, crop marks, optional labels and a small preview of sheet boundaries.
- Show sheet utilization and wasted area estimate.
- Prevent clipping and ensure physical dimensions are calculated from DPI and pixel dimensions.
- Produce print-ready PDF and optional high-resolution image output.

## 4.7 Collage and layout tools

- 1, 2, 4, 6, 8, 9, 12, 16 or custom photo grids.
- Free layout and auto-arrange.
- Equal spacing, margin and border settings.
- Duplicate photos and mix different photos.
- Drag to reorder and replace.
- A4, A5, 4×6 and custom page layouts.

## 4.8 Photo Studio print panel

- Printer and branch selection.
- Paper size and paper type: plain, glossy, matte, user-defined.
- Color/B&W, quality, border/borderless (only if printer supports it), orientation, copies, fit/fill/actual size, margins, duplex if supported, media source/tray if exposed.
- Printer capability warnings before checkout.
- Color-management profile selection where configured.
- Output preview and itemized quote.

---

# 5. DOCUMENT STUDIO AND CYBER CAFE TOOLKIT

Make all tools accessible from a searchable tool launcher. Each tool must have upload, preview, settings, output, save/download and print flows as appropriate.

## 5.1 PDF tools

- Merge PDFs.
- Split PDF by ranges or every page.
- Extract selected pages.
- Reorder, rotate and delete pages.
- Compress PDF with quality/size choices.
- PDF to JPG/PNG.
- Images to PDF.
- Add page numbers.
- Add header/footer.
- Add text/image watermark.
- Password protect and remove password only when user supplies the valid password and has authority.
- Unlocking must not bypass restrictions or access controls.
- OCR/searchable PDF as an optional service with language selection and provider status.
- Redaction that permanently burns redacted content into output; make the distinction between visual cover-up and true redaction clear.
- PDF page-size conversion and resize.
- Print selected page ranges and booklet layouts.

## 5.2 Document and office file handling

- Support PDF, JPG, JPEG, PNG, WEBP, TIFF and HEIC if conversion support is installed.
- DOC/DOCX, XLS/XLSX and PPT/PPTX may be accepted only through a tested conversion/print adapter. Display font/layout warnings.
- Do not claim perfect fidelity for files that depend on unavailable fonts, macros or proprietary Office behavior.
- Validate MIME by file signature, not extension only.
- Reject executable files, scripts, archive bombs and unsupported content.

## 5.3 Document scanner

- Camera capture on mobile.
- Multi-page scan sequence.
- Edge detection, perspective correction, rotate, crop, contrast and B&W scan mode.
- Create one PDF from multiple pages.
- On Windows, optional scanner integration through supported WIA/TWAIN driver interfaces. If unavailable, provide upload/import fallback and clearly report hardware availability.

## 5.4 Cyber cafe utilities

- Signature resize by exact pixels, dimensions and KB limit.
- Photo resize by exact pixels, dimensions and KB/MB target.
- Bulk image resize and format conversion.
- Image to PDF and PDF to image.
- Document scan-to-PDF.
- Resume/CV builder with configurable templates and PDF export.
- ID card layout and front/back print alignment.
- Visiting card maker.
- Letterhead and simple certificate templates.
- Label and sticker sheet maker.
- Multiple photos on A4 / 4×6 sheets.
- Photocopy job bundles and repeat-print presets.
- Lamination size/cost calculator.
- Page numbering, staple/binding/lamination service options.
- Batch upload and batch print.

Government-service workflow boundary:
- Provide generic document preparation, scanning, photo/signature resize and printing tools.
- Any actual PAN, Aadhaar, passport, exam, recruitment or other government form submission must use an authorized official API/provider or a clearly customer-operated external workflow.
- Do not scrape or automate protected portals, bypass CAPTCHA, store portal passwords/OTPs, fabricate acknowledgement numbers or claim submission success without authoritative confirmation.

---

# 6. PRINT ENGINE AND JOB MANAGEMENT

## 6.1 Print options

Per file and per job:
- Printer, paper size, media type, quality and tray where supported.
- Color, grayscale or black-and-white.
- Simplex/duplex and duplex edge (long/short) where supported.
- Copies and collate/uncollated.
- Page range and selected pages.
- Pages per sheet: 1, 2, 4, 6, 9, 16.
- Orientation, scale, fit, fill and actual size.
- Margins and borderless only where supported.
- Booklet mode where supported.
- Custom paper size.
- Print priority and operator approval rules.
- Reprint with reason and audit record.

## 6.2 Printer capability model

Do not assume all printers support every setting. Agent must report capabilities such as:
- Make/model/driver and device ID.
- Online/offline/error state.
- Supported paper sizes and custom dimensions if available.
- Color/mono capabilities.
- Duplex support.
- Borderless support.
- Media types and input trays when exposed.
- Resolution options.
- Installed driver and last capability refresh time.

The UI must hide unsupported options or show them disabled with a useful explanation.

## 6.3 Printer routing

Support multiple computers per shop and multiple printers per computer. Routing rules may use:
- Service type (document, photo, passport sheet, large format, scan).
- Color or mono.
- Paper size and media type.
- Duplex requirement.
- Printer online/healthy state.
- Branch and operator selection.
- Priority and load balancing.

Do not silently route a color job to a mono printer or change paper size. Fallback requires a compatible printer and configured owner policy. If no compatible printer exists, hold the job and request operator action.

## 6.4 Print job state machine

States include:
`created, validated, awaiting_payment, authorized, queued, assigned, agent_accepted, downloading, verified, spooling, printing, completed, partially_printed, failed, uncertain, cancelled, refunded, ready_for_pickup, handed_over`.

Rules:
- State transitions happen through backend services and recorded events.
- Store attempts separately from the parent job.
- Every attempt has an attempt ID, agent ID, printer ID, manifest checksum, start/end times and result code.
- If the agent crashes or connection drops after spooling, mark the result uncertain unless authoritative spooler/device evidence confirms completion or failure.
- Never blindly resubmit an uncertain attempt. Provide operator reconciliation: confirm printed, confirm not printed, print remaining pages, or refund/credit as policy allows.
- Reprints require reason and permission.
- Partial prints must record known page/copy counts where the driver can report them; otherwise indicate that exact count is unavailable.

## 6.5 Job manifest

Create a signed, immutable manifest for each authorized print attempt. It should include:
- job ID, attempt ID, tenant/shop/branch IDs, file asset ID and SHA-256 checksum;
- exact rendered output reference, page count, dimensions, print settings, printer capability snapshot and quote version;
- expiry time, authorization nonce and agent audience/device ID;
- safe retry/reconciliation policy.

The agent must validate signature, expiry, device binding and checksums before spooling.

---

# 7. WINDOWS PRINT AGENT

The Windows Agent is a separate deliverable and must be treated as a real desktop product, not a web-page print button.

## 7.1 Architecture

Use a Windows background service for durable communication/queue coordination and a per-user tray/companion process where needed for user-session printers, notifications and interactive settings. Do not assume a Windows Service running as LocalSystem can see the same per-user printer mappings as the logged-in desktop user.

Prefer outbound TLS connections from the agent to the backend so shops do not need inbound firewall ports. Use WebSocket where stable, with authenticated polling fallback.

## 7.2 Agent functions

- Pair using one-time, short-lived shop pairing code.
- Register device public key and device identity.
- Assign branch and friendly device name.
- Discover printers and refresh capabilities.
- Show connection and printer health.
- Receive authorized print job manifests.
- Download outputs to encrypted temporary storage.
- Verify checksum before printing.
- Print via a tested PDF/rendering adapter and Windows printing interfaces.
- Report each lifecycle status and diagnostics.
- Maintain local queue for downloaded/authorized jobs when internet drops.
- Resume communication after reconnect.
- Respect job expiry and cancellation policy.
- Provide pause/resume and maintenance mode.
- Show desktop notifications without exposing document content.
- Rotate credentials and revoke lost devices.
- Download signed updates and verify package signature before installation.
- Send heartbeat, version, last seen and safe diagnostic metrics.

## 7.3 Local safety

- Encrypt cached job files with Windows DPAPI or equivalent device/user-bound key management.
- Store cache under a restricted application data directory.
- Delete temporary files after successful print and after configured timeout for failed/expired jobs.
- Do not log file contents, customer IDs or full sensitive filenames.
- Restrict local web endpoints; do not expose unauthenticated localhost print commands.
- Agent must not run arbitrary code received from server.
- Updates must be signed and version-pinned/rollback-aware.

## 7.4 Agent UX

- System tray icon with Connected, Disconnected, Printing, Needs attention states.
- Main window tabs: Overview, Printers, Queue, Shop/Branch, Network, Diagnostics, Updates, Settings.
- Printer list with actual capability status.
- Test page action requiring user confirmation.
- Pause/resume individual printer and all printing.
- Clear error messages with copyable diagnostic ID.
- Agent setup wizard and QR/pairing flow.

## 7.5 Hardware test requirement

Provide a simulator/mock printer adapter for automated CI. Before claiming production print support, run manual test matrix on actual Windows 10/11 machines and multiple real printer models, including color, mono, duplex, photo paper, A4, 4×6 and unsupported-option behavior. Document the devices and results.

---

# 8. PRICING ENGINE, PAYMENTS AND BILLING

## 8.1 Pricing rules

Pricing must be configurable by shop, branch, service, paper size, print mode, media type and customer group.

Support:
- Price per printed side/page.
- Price per physical sheet.
- Duplex pricing policy: per side or per sheet.
- Color and mono rates.
- Paper/media charge.
- Photo sheet charge.
- Editing/design service fee.
- Scan/OCR/document conversion charges.
- Binding, lamination, cutting and finishing charges.
- Minimum job charge.
- Rush fee and operator discounts with permissions.
- Tax/GST configuration where applicable.
- Coupons and customer-specific rates.
- Rounding rules and currency INR by default.

## 8.2 Quote formula

Implement a server-side pricing service. Example structure:

`subtotal = print_charges + paper_charges + finishing_charges + service_charges + rush_fee - discounts`

`tax = taxable_subtotal × configured_tax_rate`

`total = apply_rounding(subtotal + tax)`

All quantities must be derived from validated server-side page counts, copies, simplex/duplex rules and pricing profile. Display a human-readable line-item breakdown. Freeze the quote version when order is confirmed. Any later setting change must create a new quote and require customer/operator confirmation.

## 8.3 Payment providers

Create provider adapters for:
- Razorpay.
- Cashfree.
- UPI/manual counter payment.
- Cash/card at counter as configured.

Requirements:
- Credentials live only in encrypted server configuration/secret manager.
- Server-side order creation.
- Signature/webhook verification.
- Idempotency keys for payment creation and webhook handling.
- Store provider transaction references and status events.
- Handle pending, failed, captured, partially refunded and refunded states.
- Never mark paid based only on client redirect/query parameters.
- Sandbox/test mode must be clearly labelled until live credentials and test verification exist.

## 8.4 Billing and receipts

- GSTIN and tax settings optional and configurable; no assumption that every shop is GST-registered.
- Sequential invoice/receipt numbering per legal entity/branch policy.
- Credit note/refund record where applicable.
- PDF receipt, WhatsApp/share link only with explicit consent and integration configured.
- Cash drawer and payment reconciliation.
- Daily closing summary.

---

# 9. POS, CUSTOMER CRM AND SHOP OPERATIONS

## 9.1 Counter POS

- Fast keyboard-friendly billing screen.
- Add print service, product or custom line item.
- Attach existing uploaded file/job or create walk-in job.
- Customer search/create.
- Quantity, rate, discount and tax.
- Split payment across cash, UPI and card if enabled.
- Hold/resume bill.
- Refund/void with permission and reason.
- Receipt print/download.
- Cash drawer opening/closing and shift reconciliation.

## 9.2 Customer CRM

- Customer profile, name, phone/email only when needed, tags, notes and transaction history.
- Opt-in communication preferences.
- Duplicate detection by normalized phone/email with safe merge workflow.
- Customer loyalty/credit balance only if enabled and auditable.
- Avoid storing Aadhaar number, PAN number, passwords or document contents in CRM unless a distinct lawful and necessary feature is explicitly designed and secured. Default: do not store these.

## 9.3 Inventory

- Paper by size/type/GSM/ream.
- Photo paper by size/finish.
- Ink/toner by compatible printer/model.
- Accessories and finishing materials.
- Opening stock, purchase, adjustment, consumption estimate and stocktake.
- Low-stock alert and reorder level.
- Optional printer-linked usage estimate; clearly distinguish estimated consumption from sensor-confirmed data.

## 9.4 Expenses and reports

- Rent, electricity, internet, salaries, repair, supplies and custom expense categories.
- Daily/weekly/monthly sales.
- Revenue by service, printer, branch, employee and payment mode.
- Gross margin estimate based on configured material costs.
- Print-job failure and reprint cost.
- Refund and discount reports.
- Cash/UPI/card reconciliation.
- Export CSV/XLSX/PDF with permissions and audit trail.

## 9.5 Staff and shifts

Roles: Owner, Branch Manager, Cashier, Operator, Photo Editor, Accountant, Support/Read-only. Provide granular permissions, branch restrictions and approval thresholds. Record who edited, priced, refunded, reprinted, handed over and changed settings.

---

# 10. SUPER ADMIN, SAAS, PARTNER AND WHITE-LABEL

## 10.1 Multi-tenant model

- Tenant is the billing/ownership boundary.
- Shop is a customer-facing business location/brand.
- Branch is a physical location.
- Devices and printers belong to a branch.
- Users may belong to one or more tenants with explicit roles.
- Every tenant-scoped query must enforce tenant context on the backend.
- Cross-tenant support access must be explicit, time-limited, permissioned, reason-logged and audited.

## 10.2 Subscriptions and feature entitlements

Plans are configurable. Example entitlements:
- Number of branches.
- Number of connected computers/agents.
- Number of printers.
- Monthly print jobs or storage quota.
- Advanced Photo Studio tools.
- OCR/background removal allowance.
- POS/CRM/inventory modules.
- Custom domain/white-label.
- Partner features.
- Support level.

Do not hard-code plan names or prices. Build entitlement checks in backend and UI. Grace periods, failed renewal and suspension policy must be configurable.

## 10.3 Partner and referral ledger

- Track attribution with immutable referral event.
- Calculate commission from captured eligible payments only, excluding refunded/cancelled amounts according to policy.
- Store ledger entries, holds, adjustments, payout requests and approval events.
- Never store only a mutable balance; derive balance from ledger.
- Admin approves payouts with dual-control option.

## 10.4 White-label

- Partner/tenant logo, colors, domain, support details and customer portal branding.
- Verified custom-domain onboarding and TLS status.
- Theme tokens must maintain contrast/accessibility.
- Keep platform legal, privacy, payment and security notices configurable and present where required.
- White-label must not bypass platform tenant isolation or security controls.

---

# 11. DASHBOARDS AND ANALYTICS

Build dashboards with useful operational insight, not decorative chart clutter.

## Shop owner overview
- Today’s orders, revenue, paid/unpaid, pending queue, completed jobs, failed/uncertain jobs, average turnaround and busiest hours.
- Printer/agent online status.
- Low paper/ink alerts.
- Branch comparison if multi-branch.
- Revenue trend and service mix.
- Pending customer pickups.

## Super admin overview
- Active tenants, trials, churn, subscription MRR/ARR only where billing model supports it, active agents, job volume, storage use, failure rate, payment success, support backlog and service health.
- All metrics must be computed from real data. Label empty/demo states.

## Operational alerts
- Printer offline.
- Agent disconnected.
- Queue stalled.
- Payment webhook delay.
- Storage quota near limit.
- Low stock.
- Subscription past due.
- Uncertain print state requiring reconciliation.

---

# 12. PREMIUM UI/UX DESIGN SYSTEM

The UI must feel like a premium, mature SaaS product: clean, precise, calm, high-trust, fast and consistent. Do not imitate QR Se Print’s exact design or copy its branding/assets. Use original visual identity for Print Hub Pro.

## 12.1 Visual direction

- Default admin theme: refined light theme with warm-neutral background, crisp white surfaces, dark ink typography, one restrained indigo/blue primary and teal/green for success.
- Optional dark mode, fully designed rather than simple color inversion.
- Use a modern legible typeface such as Inter, Manrope or system-compatible equivalent.
- Consistent spacing scale, 8pt rhythm, 10–14px radii where appropriate, restrained shadows and subtle borders.
- Avoid excessive gradients, glassmorphism, oversized headings, excessive pill badges, cluttered cards and generic AI-generated dashboard patterns.
- Use a consistent icon library (Lucide or equivalent), not mixed emoji icons in admin UI.

## 12.2 Admin shell

- Collapsible left sidebar with grouped modules and clear active state.
- Top bar with global search/command palette, branch switcher, quick-create, notifications, help and user menu.
- Breadcrumbs and clear page titles.
- Consistent page content width and responsive grid.
- Tables with sticky header where useful, filters, sort, pagination, saved views, bulk actions, export and empty states.
- Forms with inline validation, help text, unsaved-change warnings and confirmation for destructive actions.
- Detail pages with summary, activity timeline, related records and contextual actions.

## 12.3 Customer mobile UI

- Mobile-first, fast, touch-friendly, minimal distractions.
- Clear stepper and progress for upload → edit → print setup → quote → payment.
- Large upload/camera action, file cards and thumbnails.
- Show important settings without overwhelming users; advanced settings in a drawer.
- Sticky order summary/continue action where appropriate.
- Hindi and English text must fit without clipping.

## 12.4 Components

Create a reusable component library: buttons, icon buttons, input/select/slider, date picker, dialog, drawer, tabs, tooltip, toast, dropdown, command palette, data table, filter bar, file uploader, file preview, image editor controls, status timeline, price breakdown, printer card, job card, empty state, loading skeleton, error panel and confirmation dialog.

## 12.5 UX states

Every screen must include loading, success, error, empty, disabled, permission-denied and offline/connection-lost states as applicable. Never leave a blank page on API failure.

## 12.6 Accessibility and responsiveness

- WCAG 2.2 AA target.
- Keyboard navigation, visible focus, labels, screen-reader names and non-color status indicators.
- Touch target sizes appropriate for mobile.
- Test 360px, 390px, 768px, 1024px, 1366px and large desktop layouts.
- Respect reduced motion and contrast preferences.

## 12.7 Required screen design quality

Before implementing all CRUD pages, create and validate a polished representative set:
1. Customer QR landing/upload.
2. Photo Studio editor.
3. Print options and price summary.
4. Shop owner overview.
5. Live order detail with timeline.
6. Printer and agent management.
7. POS billing.
8. Super Admin overview.

Use browser screenshots and refine spacing, hierarchy, typography, empty states and responsive behavior. Then extend the same design system consistently to every module.

---

# 13. DATA MODEL — DOMAIN ENTITIES

Design normalized relational tables with migrations, foreign keys, indexes, unique constraints, timestamps, soft deletion only where appropriate and explicit retention policies. Use ULIDs/UUIDs or secure opaque public identifiers for public-facing references. Do not use sequential database IDs in public URLs.

Core multi-tenant entities:
- tenants
- tenant_domains
- shops
- branches
- users
- tenant_user_memberships
- roles
- permissions
- role_permissions
- user_branch_assignments

Customer and order entities:
- customers
- customer_consents
- uploads
- upload_assets
- image_edit_sessions
- image_edit_operations
- document_processing_jobs
- print_jobs
- print_job_items
- print_job_files
- print_job_manifests
- print_attempts
- print_job_events
- pickup_events

Printing entities:
- agents
- agent_credentials / agent_certificates
- agent_heartbeats
- printers
- printer_capabilities
- printer_profiles
- printer_routing_rules
- paper_media_profiles
- service_catalog
- service_options
- print_templates
- photo_size_templates
- pricing_profiles
- pricing_rules
- quotes
- quote_line_items

Financial entities:
- payment_providers
- payments
- payment_events
- refunds
- invoices
- invoice_lines
- receipts
- cash_sessions
- cash_movements
- expenses
- expense_categories
- tax_profiles
- discount_rules
- financial_ledger_entries

Shop operations:
- inventory_items
- inventory_movements
- suppliers
- purchase_orders
- staff_shifts
- audit_logs
- notifications
- support_tickets
- support_ticket_messages

SaaS/partner entities:
- plans
- plan_entitlements
- subscriptions
- subscription_events
- usage_counters
- partners
- partner_attributions
- commission_ledger_entries
- payout_requests
- white_label_profiles
- feature_flags
- agent_release_channels
- agent_releases

Important constraints:
- tenant_id must be present on tenant-owned records and indexed.
- Use composite uniqueness where required (tenant_id + local code, branch_id + invoice sequence, device public ID, etc.).
- Store money as integer minor units (paise) plus ISO currency, never floating point.
- Store quantities and dimensions with explicit units/precision.
- Store immutable pricing/quote snapshots for confirmed jobs.
- Separate raw uploads, derived previews and print-ready outputs.
- Document storage references must not be public URLs. Use authorized short-lived downloads.
- Store only necessary personal information and define deletion/retention jobs.

---

# 14. API AND INTEGRATION CONTRACTS

Build versioned APIs under `/api/v1`. Validate requests with typed request objects/form requests and return consistent error shapes. Document all endpoints in OpenAPI.

Representative API groups:

**Public customer portal**
- `GET /public/shops/{shopSlug}`
- `GET /public/shops/{shopSlug}/services`
- `POST /public/uploads/initiate`
- `POST /public/uploads/{uploadId}/complete`
- `POST /public/photo-sessions`
- `PATCH /public/photo-sessions/{sessionId}`
- `POST /public/document-tools/jobs`
- `POST /public/quotes`
- `POST /public/orders`
- `POST /public/orders/{orderId}/payment-intent`
- `GET /public/orders/{orderId}/status`

**Owner/shop dashboard**
- `/shops/{shopId}/orders`
- `/shops/{shopId}/printers`
- `/shops/{shopId}/agents`
- `/shops/{shopId}/pricing`
- `/shops/{shopId}/customers`
- `/shops/{shopId}/pos`
- `/shops/{shopId}/inventory`
- `/shops/{shopId}/reports`
- `/shops/{shopId}/settings`

**Agent API**
- `POST /agent/v1/pair`
- `POST /agent/v1/heartbeat`
- `POST /agent/v1/capabilities`
- `GET /agent/v1/jobs/next`
- `POST /agent/v1/jobs/{jobId}/accept`
- `POST /agent/v1/jobs/{jobId}/events`
- `POST /agent/v1/jobs/{jobId}/attempts/{attemptId}/result`
- `POST /agent/v1/updates/check`

**Super admin**
- `/admin/tenants`
- `/admin/plans`
- `/admin/subscriptions`
- `/admin/partners`
- `/admin/agent-releases`
- `/admin/platform-health`
- `/admin/audit-logs`

**Webhook endpoints**
- Provider-specific signed payment webhook routes.
- Agent events are authenticated device API calls, not public webhooks.

API requirements:
- Idempotency on order/payment/print-attempt creation where appropriate.
- Rate limits by IP, tenant, customer session and device.
- Signed upload and download URLs with short expiries and scoped permissions.
- Request correlation ID and structured error codes.
- Pagination and filtering contracts.
- WebSocket/broadcast events for order/agent updates, with authenticated channel authorization.
- OpenAPI schema and example payloads for all integrations.

---

# 15. SECURITY, PRIVACY AND COMPLIANCE

Implement a threat model and secure defaults.

- Authentication with secure password hashing, optional MFA for staff/admin, session rotation and secure cookies.
- Role-based and branch-scoped authorization policies.
- Tenant isolation enforced in backend services and database query scopes; test for cross-tenant IDOR.
- CSRF protection, XSS output encoding, SQL injection-safe queries, SSRF controls and secure file handling.
- Upload allowlist by verified file signature, file size/page limits, decompression limits and malware scanning.
- Store files in private buckets/paths. Serve with short-lived authorized URLs.
- Encrypt data in transit and sensitive values at rest. Secrets belong in environment/secret manager, never source control.
- Encrypt agent credentials and rotate/revoke per device.
- Webhook signature verification and replay protection.
- Audit login, role changes, export, refund, reprint, file access, printer routing changes and tenant support access.
- Redact PII and secrets from logs.
- Rate-limit authentication, uploads, quote creation, OTP and public order status.
- Use content security policy and secure headers.
- Backups, restore tests, incident response and data breach procedures.
- Document retention/deletion schedule and verify scheduled cleanup works.
- Provide privacy notice and consent wording. Have legal/compliance review before production deployment.
- Design with applicable Indian data protection, consumer, tax and payment requirements in mind. Do not claim legal compliance solely because code was generated.

---

# 16. NON-FUNCTIONAL REQUIREMENTS

- Mobile customer pages should remain usable on modest Android devices and variable networks.
- Uploads need resumable/chunked transfer for large files where practical.
- Preview generation and document conversion must run asynchronously for heavier jobs.
- Do not block web request workers while converting large PDFs or images.
- Use queue workers, timeouts, retry policy and dead-letter handling.
- Monitor storage use, queue lag, conversion errors, payment webhook lag and agent heartbeat age.
- Paginate large tables server-side.
- Cache shop config and public service metadata safely with explicit invalidation.
- Use database transactions for financial/order state changes.
- Support graceful maintenance mode and service degradation.
- Provide structured logs, metrics and error tracking with privacy-aware redaction.
- Target reliable backups and tested restoration procedures.

---

# 17. TEST STRATEGY AND ACCEPTANCE CRITERIA

## 17.1 Automated tests

- Unit tests for pricing, taxes, duplex rules, page ranges, photo dimensions, DPI conversion, layout packing, state transitions and entitlements.
- Feature/API tests for authentication, tenant isolation, upload, quote, orders, payments, refunds, reprints and role permissions.
- Contract tests for payment adapters and agent protocol.
- Integration tests for file conversion, preview rendering, storage and queue behavior.
- Browser E2E tests for customer QR workflow, Photo Studio, checkout, owner dashboard, POS, order management and Super Admin.
- Visual regression screenshots for key screens and responsive breakpoints.
- Security tests for IDOR, unauthorized storage access, upload spoofing, webhook forgery, replay and rate limits.
- Load tests for upload initiation, queue dispatch and order status events.

## 17.2 Required end-to-end scenarios

1. Customer scans QR, uploads multi-page PDF and photo, selects page ranges and copies, gets a server-generated quote, completes sandbox payment and sees queued status.
2. Customer uploads a portrait, adjusts brightness/contrast/crop, selects a configurable 35×45 mm template, creates a 4×6 sheet and exports a correctly dimensioned print-ready PDF.
3. Operator receives the job, routes it to a compatible printer, agent verifies checksum, prints through a mock adapter and reports completion.
4. Simulate internet failure before print, during download and after spool submission. Verify no duplicate reprint occurs for uncertain state.
5. Customer chooses counter payment. Operator collects it in POS and authorizes the queue.
6. Color printer is offline. System holds color job and does not silently route to mono printer.
7. User from Tenant A attempts to access Tenant B data. Request must be denied and audited.
8. Payment webhook arrives twice. Only one payment transition and one print authorization occur.
9. Job is partially printed. Operator can reconcile remaining pages with a reason and permission.
10. Uploaded temporary files expire and are deleted while financial/audit metadata remains according to configured retention.
11. Staff without refund permission cannot refund or void a completed job.
12. White-label partner can see only attributed shops and commission ledger entries.

## 17.3 Definition of done

A feature is complete only when:
- UI, backend, database and authorization are connected.
- Validation, loading, error, empty and permission states are implemented.
- Automated tests pass.
- No critical console or server errors remain.
- Browser test confirms the user path.
- Responsive behavior has been inspected.
- API/docs/status file are updated.
- Known limitations and required external credentials/hardware are documented.

Do not call the product “production-ready” until real payment sandbox/live verification, real hardware print tests, security review, backup restore test and deployment smoke test have passed.

---

# 18. DEMO DATA AND SEEDING

Provide a safe demo tenant with:
- One sample shop and two branches.
- Owner, manager, cashier and operator users with documented demo credentials for local-only use.
- Three simulated agents and several printer profiles (mono A4, color A4, photo 4×6, duplex laser, large-format example).
- Configurable sample rates, paper types and photo templates.
- Example customers, orders, refunds, inventory movements and reports.

All demo data must be clearly labelled and never mixed with production data. Disable demo credentials in production configuration.

---

# 19. DEPLOYMENT AND OPERATIONS

Produce:
- Environment variable reference with safe examples and no real secrets.
- Local developer setup.
- Docker Compose or equivalent development environment for database, Redis, object storage and workers if compatible with the chosen stack.
- Database migration and rollback instructions.
- Queue worker and scheduler setup.
- WebSocket/broadcast configuration.
- Object storage lifecycle policy for temporary assets.
- Production Nginx/reverse proxy and TLS guidance.
- Backup and restore runbook.
- Monitoring and log rotation setup.
- Windows Agent build/signing/release instructions.
- Payment provider sandbox and production configuration steps.
- Rollback and incident response runbook.

Do not put production private keys or credentials into the repository. Create `.env.example` and validate required values at startup.

---

# 20. GREENFIELD DEFAULT TECHNOLOGY (ONLY IF THE WORKSPACE HAS NO EXISTING STACK)

Choose stable, well-supported versions current at implementation time. Do not blindly pin old versions from this prompt.

Recommended defaults:
- Backend: Laravel with a clean modular domain/service architecture and versioned REST API.
- Database: PostgreSQL or MySQL; choose one and document why. Prefer the option best supported by the current environment and operational skillset.
- Frontend: React + TypeScript + Vite or Vue 3 + TypeScript, selected once and used consistently. Do not mix frameworks without a strong reason.
- Styling/components: Tailwind CSS plus a carefully curated accessible component system.
- Queue/cache: Redis.
- Real-time: WebSockets/broadcasting with authenticated channels.
- File storage: S3-compatible private object storage; MinIO for local development if useful.
- Image pipeline: browser-side non-destructive preview plus server-side reproducible processing using a mature image library such as libvips/ImageMagick/OpenCV where appropriate.
- PDF pipeline: a tested PDF processing/rendering stack; verify physical page dimensions and embedded fonts.
- Windows Agent: C#/.NET Windows desktop + background service architecture, with a tray companion and a tested Windows print backend.
- Tests: backend unit/feature tests, frontend component tests and Playwright browser E2E.
- API documentation: OpenAPI.
- CI: lint, type-check, tests, dependency/security scan and build.

If the existing project is Laravel-based, prefer extending it and building a clean modern frontend rather than rewriting the entire application without a migration case. If the existing project is another mature stack, preserve that stack and adapt equivalent components.

---

# 21. PROJECT STRUCTURE GUIDANCE

Use a maintainable monorepo or clearly separated repositories. Suggested logical layout:

```text
printhub-pro/
  apps/
    customer-portal/
    shop-dashboard/
    super-admin/
    partner-portal/
    windows-agent/
  backend/
    api/
  packages/
    design-system/
    shared-types/
    api-client/
  docs/
  infra/
  scripts/
  tests/
```

Do not force this exact structure if the repository already has a sensible layout. Keep shared domain contracts versioned and avoid duplicate business logic across apps.

---

# 22. IMPLEMENTATION PHASES

Build in complete vertical slices. Keep the repository runnable after each phase.

## Phase 0 — Repository audit and product foundation

- Inspect repository and environment.
- Create architecture, requirements, design and test documents.
- Establish coding rules, formatting, linting, test commands and CI.
- Implement authentication, tenant/shop/branch model, roles and permissions.
- Create premium design system and responsive application shells.
- Seed local demo tenant.

Exit criteria: app starts, migrations pass from clean DB, login/roles work, tenant isolation tests pass, key shells render responsively.

## Phase 1 — QR customer portal and core print order

- Shop QR resolver and shop public config.
- Secure multi-file upload and private storage.
- File validation, previews, page counts and upload status.
- Per-file print settings and server-side pricing engine.
- Quotes and order creation.
- Counter payment and sandbox payment adapter.
- Owner live orders and order detail timeline.
- Mock print-agent adapter end-to-end.

Exit criteria: customer can finish a complete sandbox QR order and see truthful order state; owner can manage it; tests pass.

## Phase 2 — Photo Studio

- Photo editor workspace and non-destructive adjustments.
- Crop/rotate/resize/brightness/contrast/saturation/exposure/temperature/sharpness.
- Photo presets and physical dimensions/DPI conversion.
- Passport/ID photo layout maker and sheet packing.
- Before/after preview, print-ready PDF and quote integration.

Exit criteria: generated PDF has correct physical dimensions and testable output; all tools have functional UI and regression tests.

## Phase 3 — Document Studio and Cyber Cafe tools

- PDF merge/split/rotate/reorder/compress/convert.
- Scan/import and multi-page PDF creation.
- Signature/photo resize, resume, ID card, visiting card and collage templates.
- Asynchronous processing queue, progress and failure retry.

Exit criteria: supported formats are tested; unsupported types fail clearly; long-running conversions do not block web requests.

## Phase 4 — Windows Agent and real printer path

- Agent pairing and credentials.
- Device/printer registry and capabilities.
- Secure job manifest and checksum verification.
- Windows service + tray companion.
- Print backend and job status events.
- Offline cache, reconciliation and signed update mechanism.
- Hardware test runbook and mock adapter CI.

Exit criteria: simulator E2E passes and documented real printer tests pass on available hardware. Otherwise clearly label hardware validation as pending.

## Phase 5 — POS and shop operations

- Counter POS, customers, receipts, shifts and cash closing.
- Inventory, purchases, stock movements and alerts.
- Expenses, financial reports, sales analytics and exports.
- Staff roles and branch-scoped permissions.

Exit criteria: QR and counter sales reconcile into consistent reporting; permission tests pass.

## Phase 6 — SaaS Super Admin and partner/white-label

- Plans, subscriptions and entitlements.
- Tenant administration and usage analytics.
- Partner attribution and commission ledger.
- Payout approval workflows.
- White-label settings and custom domains.
- Agent releases, support and announcements.

Exit criteria: multi-tenant tests prove isolation; subscription entitlements are enforced server-side; partner data boundaries are tested.

## Phase 7 — Hardening and production readiness

- Security review and threat-model remediation.
- Load, backup/restore, retention and accessibility tests.
- Browser visual review and responsive polish.
- Deployment automation and monitoring.
- Payment verification and real printer tests.
- Documentation, release notes and operational runbooks.

Exit criteria: all release gates pass or each remaining blocker is explicitly listed with owner and remediation. Do not represent an unverified integration as production-ready.

---

# 23. BUILD QUALITY RULES

- Use typed code and clear naming.
- Separate controllers/routes from domain logic.
- Keep pricing, job state, tenant access and payment logic out of frontend components.
- Use transactions for order/payment/ledger transitions.
- Use idempotency and unique constraints to prevent duplicate financial or print actions.
- Never rely only on frontend validation.
- Do not use hard-coded sample metrics outside demo mode.
- No dead links, fake actions, empty pages or placeholder charts in delivered modules.
- Avoid giant components and duplicated business rules.
- Add comments for non-obvious printing, color, DPI, payment and retry behavior.
- Use migrations and seeders; never edit production DB manually as the normal workflow.
- Keep feature flags for not-yet-enabled external services.
- Maintain a changelog and implementation status.
- Run tests after changes and report exact commands/results.

---

# 24. FIRST TASK TO RUN IN ANTIGRAVITY

Paste the following instruction after adding this document to the workspace:

> Read `PRINT_HUB_PRO_MASTER_BUILD_SPEC.md` completely. Start with Phase 0. First inspect the existing repository, framework, runtime versions, database, current modules and test commands. Do not overwrite or rewrite working features. Produce the required architecture/PRD/database/API/design/security/test documents and a phase-by-phase implementation plan. Then implement the foundation and the first complete vertical slice from Phase 1, not just a design mockup. Use subagents for independent workstreams if available, but keep architecture and file ownership coordinated. Run migrations, lint, type checks, automated tests and a browser smoke test. Use the browser to inspect the live UI and fix visible issues. Maintain `docs/IMPLEMENTATION_STATUS.md` and clearly list anything blocked by missing credentials, external providers or physical printer hardware. Continue through subsequent phases in sequence, preserving a runnable application. Do not claim production readiness until the release gates in this specification have actually passed.

---

# 25. RELEASE CHECKLIST

Before public launch, verify all of the following:

- [ ] Tenant isolation and role/branch permissions tested.
- [ ] Customer QR upload, preview, quote, payment and status flow tested.
- [ ] Photo editor preview and final export consistency tested.
- [ ] Physical photo dimensions and DPI verified with generated test sheets.
- [ ] PDF operations and office conversions tested for supported formats.
- [ ] Payment signature/webhook/idempotency tested in provider sandbox.
- [ ] Windows Agent pairing, device revocation and signed updates tested.
- [ ] Real printer matrix documented, including failures and duplicate prevention.
- [ ] Uncertain/partial print reconciliation tested.
- [ ] Refund, reprint, receipt and ledger reconciliation tested.
- [ ] Data retention and deletion jobs verified.
- [ ] Backup restore tested.
- [ ] Accessibility and responsive screen review completed.
- [ ] Security scans and manual security review completed.
- [ ] Monitoring, alerts and incident runbooks operational.
- [ ] Privacy, terms, tax and applicable legal notices reviewed by qualified professionals.

**Final product principle:** Print Hub Pro must be the single operating system for the shop: customer QR printing, advanced photo editing, document tools, cyber cafe services, Windows print automation, counter POS, stock, staff, branches, payments, reports and SaaS management should share one consistent data model, one premium design system and one reliable workflow.
