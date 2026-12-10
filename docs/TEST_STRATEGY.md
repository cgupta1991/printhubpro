# Print Hub Pro — Test Strategy & Acceptance Criteria

## 1. Test Levels

### 1.1 Unit & Integration Tests (Backend)
- **Framework**: Vitest / Jest + Supertest
- **Scope**:
  - Pricing calculation engine (B&W, color, duplex, quantity discounts).
  - Multi-tenant data isolation (ensuring Tenant A cannot read Tenant B's orders or printers).
  - Role-based authorization (staff vs. owner vs. super admin).
  - File upload validations (mime types, file size limits).

### 1.2 Component & UI Tests (Frontend)
- **Framework**: Vitest + React Testing Library
- **Scope**:
  - Quote calculation updates when changing copies/paper size.
  - Photo layout sheet packing calculations.
  - Multi-language text rendering (English & Hindi).

### 1.3 Mobile App Tests (Flutter)
- **Framework**: `flutter_test`
- **Scope**:
  - Order model parsing and deserialization.
  - API client error handling.
  - Audio alert triggering on order received.

### 1.4 End-to-End (E2E) Browser Tests
- **Framework**: Playwright
- **Scope**:
  - Complete flow: Customer scans QR -> Uploads file -> Generates quote -> Submits order -> Shop Owner sees live order -> Marks printed.

---

## 2. Acceptance Criteria for Phase 0
- [x] Monorepo builds cleanly with no unhandled TypeScript errors.
- [x] Prisma database schema migrates cleanly from a fresh database.
- [x] Database seeder creates demo tenant, shop, branch, admin user, and pricing rules.
- [x] Backend starts and serves `/api/health` and `/api/v1/auth/login`.
- [x] Tenant isolation test proves Tenant A cannot access Tenant B's data.
- [x] Web frontend app loads and shows bilingual navigation & shells.
- [x] Flutter app project structure is valid and ready for mobile compilation.
