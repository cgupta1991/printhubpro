# Print Hub Pro — Database Design & Schema

## 1. Database Overview
- **ORM**: Prisma ORM with multi-tenant architecture.
- **Engines**: SQLite for instant, zero-setup local development and automated testing; PostgreSQL for production cloud deployment.
- **Isolation Strategy**: Discriminator column (`tenantId`) indexed on every tenant-scoped table, enforced strictly via Prisma query middleware and service-layer policies.

---

## 2. Entity Relationship Diagram (Conceptual)

```
[Tenant] 1 --- * [Shop] 1 --- * [Branch]
   |                |               |
   *                *               *
 [User]          [Printer]      [AgentDevice]
   |                |               |
   *                *               *
 [Order] 1 --- * [OrderItem] 1 --- * [PrintJob]
   |
 [PaymentTransaction]
```

---

## 3. Core Entities

### 3.1 Tenant & Shop Management
- **Tenant**: Top-level SaaS account (e.g., "Ramesh Printing Services Ltd.").
- **Shop**: Business brand or entity under a tenant.
- **Branch**: Physical store location (e.g., "Main Market Branch", "College Gate Branch").
- **User**: System user with roles: `SUPER_ADMIN`, `TENANT_ADMIN`, `SHOP_OWNER`, `STAFF`, `OPERATOR`, `CUSTOMER`.
- **Role & Permission**: Granular access control for POS, inventory, refunds, and settings.

### 3.2 Printing & Hardware
- **Printer**: Physical or network printer registered to a branch (Brand, model, paper trays, color capability, duplex support).
- **AgentDevice**: Paired Windows PC running the Print Hub Pro Windows Agent.
- **PricingRule**: Configurable pricing matrix per branch (Paper size, B&W vs Color, Single/Double sided, volume discounts, binding/lamination).

### 3.3 Orders & Jobs
- **CustomerOrder**: Order created via QR or Counter POS.
  - Tracking code (e.g. `PHP-8392`)
  - Status (`PENDING_PAYMENT`, `QUEUED`, `PROCESSING`, `PRINTING`, `READY_FOR_PICKUP`, `COMPLETED`, `CANCELLED`)
  - Payment status (`PENDING`, `PAID`, `REFUNDED`)
  - Payment method (`UPI_ONLINE`, `COUNTER_CASH`, `CARD`, `CREDIT`)
- **OrderItem**: Individual file or service inside an order (Document, Photo layout, Lamination, Spiral binding).
- **PrintJob**: Low-level spooler task assigned to a specific printer with page range, color mode, paper tray, and agent status.

### 3.4 POS & Shop Operations
- **Product & Service**: Non-print retail items (Pens, registers, photo frames, stamp papers).
- **InventoryItem**: Stock tracking (Paper reams, toner cartridges, spiral coils).
- **InventoryMovement**: Stock in/out logs with audit trail.
- **Expense**: Shop expenditure (Electricity, rent, paper purchase, maintenance).
- **CashShift**: Daily counter cash register opening, cash-in, cash-out, and closing reconciliation.
