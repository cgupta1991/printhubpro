# Print Hub Pro — Follow-up Prompts for Antigravity

Use these prompts one at a time after adding `PRINT_HUB_PRO_MASTER_BUILD_SPEC.md` to the project workspace. Keep the app runnable between prompts.

## Prompt 1 — Audit and Foundation

Read the master build specification. Audit the current repository, document the existing architecture and identify safe integration points. Implement Phase 0 only: project rules, environment checks, tenant/shop/branch foundation, authentication, role and branch permissions, migrations, seed data, design tokens, responsive app shells and baseline tests. Do not rewrite existing working modules. Run all checks and update `docs/IMPLEMENTATION_STATUS.md`.

## Prompt 2 — Customer QR and Core Print Workflow

Implement Phase 1 completely. Build the shop QR landing page, mobile-first multi-file upload, private file storage, validation, previews/page counts, per-file print options, server-side pricing/quote versioning, order creation, payment-at-counter and sandbox payment adapter, owner live orders/detail timeline and mock print-agent adapter. Include idempotency, audit events, errors, empty states and E2E tests. Verify the full customer-to-owner workflow in the browser.

## Prompt 3 — Professional Photo Studio

Implement Phase 2 from the master spec. Build a polished editor with non-destructive adjustments, crop, rotate, flip, resize, brightness, contrast, exposure, saturation, temperature, sharpness, before/after, undo/redo and batch actions. Add configurable physical photo presets, DPI conversion, passport/ID layouts, sheet packing and print-ready PDF export. Verify physical dimensions programmatically and through rendered PDF inspection. Do not fake editor controls.

## Prompt 4 — Document Studio and Cyber Cafe Tools

Implement Phase 3. Add tested PDF merge/split/extract/reorder/rotate/compress/convert, image-to-PDF, scanner import/capture, photo/signature resize, resume, ID card, visiting card, collage and batch printing. Heavy tasks must use queues and expose progress, cancellation where safe, retry and error states. Validate supported file signatures and show unsupported formats clearly.

## Prompt 5 — Windows Print Agent

Implement Phase 4. Build the separate Windows Agent with secure pairing, device registration, printer discovery/capabilities, signed job manifest verification, checksums, local encrypted cache, job status reporting, offline queue, reconciliation for uncertain print state, diagnostics and signed update foundation. Add mock printer adapter for automated tests. Do not claim real-world support until tested on actual Windows PCs and printers. Document install/build/signing steps.

## Prompt 6 — POS and Shop Operations

Implement Phase 5: counter POS, cash/UPI/card payment recording, split payment if enabled, receipt/invoice, shifts, daily close, customer CRM, product/service catalog, inventory, suppliers, purchase/stock movements, expenses and reports. Ensure QR orders and POS sales share the same financial ledger and reporting logic. Enforce staff permissions and audit all refunds, voids, discounts and reprints.

## Prompt 7 — SaaS, Super Admin and White-label

Implement Phase 6. Add configurable subscription plans and entitlements, trial/grace/suspension lifecycle, Super Admin tenant management, platform analytics, agent release controls, partner attribution, immutable commission ledger, payout approval and white-label profiles/custom domain verification. Enforce tenant and partner data boundaries in backend tests.

## Prompt 8 — Premium UI Review

Perform a full visual QA pass. Open each major route in the browser at mobile, tablet and desktop widths. Capture screenshots, inspect console and network errors, fix layout issues, typography, spacing, table density, modal behavior, editor usability, empty/loading/error states and accessibility. Keep design consistent and avoid fake gradients/card clutter. Do not change business behavior unless needed to fix a verified bug.

## Prompt 9 — Production Hardening

Run the complete master-spec release checklist. Review threat model, tenant isolation, IDOR, upload security, webhook signature/idempotency, file retention, agent auth, uncertain-print reconciliation, backup restore, queue reliability, logs/metrics, accessibility, performance and deployment. Fix critical/high issues. Produce a concise release report with tests that passed, failed tests, physical hardware tests, unconfigured integrations and remaining blockers. Do not call it production-ready if any required release gate remains unverified.
