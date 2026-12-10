# Print Hub Pro — System Architecture Document

## 1. Overview
Print Hub Pro uses a unified modular architecture built around a central REST & WebSocket API, with dedicated client applications for each persona and a native Windows Print Agent for hardware automation.

```
                    +-------------------------------------------------------+
                    |                   Cloud Platform                      |
                    |                                                       |
                    |  +-------------------------------------------------+  |
                    |  |           Unified API (Node.js/Express)         |  |
                    |  |    - Auth & Multi-tenant middleware             |  |
                    |  |    - Dynamic Quote & Pricing Engine             |  |
                    |  |    - Print Job Lifecycle & Spooler Orchestrator |  |
                    |  |    - Photo & Document Processing Pipeline       |  |
                    |  |    - WebSockets / SSE for Realtime Updates      |  |
                    |  +-------------------------------------------------+  |
                    |                           |                           |
                    |  +-------------------------------------------------+  |
                    |  |       Prisma ORM (PostgreSQL / SQLite Dev)      |  |
                    |  |       Private Object Storage (S3 / Local MinIO) |  |
                    |  +-------------------------------------------------+  |
                    +-------------------------------------------------------+
                               /              |             \
                              /               |              \
                             v                v               v
            +---------------------+  +-----------------+  +-------------------+
            |  Customer QR Portal |  | Shop Dashboard  |  |   Flutter Mobile  |
            |     (React PWA)     |  |  & Counter POS  |  |    Companion      |
            |  - Mobile Web       |  |  (React/Vite)   |  | - Shop Owner Ring |
            |  - Upload & Quote   |  |  - Order Mgmt   |  | - Push Alerts     |
            |  - UPI / Cash Pay   |  |  - Studios      |  | - Mobile Scanner  |
            +---------------------+  +-----------------+  +-------------------+
                                              |
                                     (Secure Pairing API)
                                              |
                                              v
                                  +-----------------------+
                                  |  Windows Print Agent  |
                                  |  - System Tray Companion
                                  |  - Driver Discovery   |
                                  |  - Physical USB Spool |
                                  +-----------------------+
```

---

## 2. Monorepo Structure

```text
printhub-pro/
├── apps/
│   ├── web/                    # Unified Web App (Customer QR + Shop Dashboard + POS)
│   └── mobile-flutter/         # Flutter Companion (Android/iOS Shop Owner & Customer)
├── backend/                    # Core REST/WebSocket API Service (Node.js + TypeScript + Prisma)
│   ├── prisma/
│   │   ├── schema.prisma       # Complete Multi-tenant domain model
│   │   └── seed.ts             # Demo shop, branch, pricing & staff seed
│   ├── src/
│   │   ├── config/             # Environment, pricing defaults, limits
│   │   ├── controllers/        # Request handlers (auth, orders, quotes, pos, agent)
│   │   ├── middleware/         # Auth, Tenant isolation, Role guard, Validation
│   │   ├── services/           # Pricing engine, Order service, Print orchestrator
│   │   ├── routes/             # Versioned API routes (/api/v1/...)
│   │   └── index.ts            # Server entrypoint
│   └── tests/                  # Unit and Tenant Isolation tests
├── packages/
│   └── shared-types/           # Common TypeScript types, DTOs and Enums
├── docs/                       # Architecture, PRD, Database, API and Security docs
├── package.json                # Root monorepo workspace configuration
└── README.md                   # Getting started & run guide
```

---

## 3. Key Subsystems

### 3.1 Pricing Engine
- Server-authoritative calculation based on:
  - Base paper size (A4, A3, Legal, Photo 4x6)
  - Color mode (Monochrome Black & White vs. Color)
  - Simplex vs. Duplex (Double-sided discount / multiplier)
  - Volume tier discounts (e.g., >50 pages ₹1.50/page instead of ₹2.00)
  - Finishing services (Spiral binding, lamination, corner staple)
- Produces an immutable, cryptographically verifiable Quote ID with expiration timestamp.

### 3.2 Secure File & Privacy Pipeline
- Uploaded files are stored in private storage (never public S3 URLs).
- Thumbnails/previews are rendered through authenticated, short-lived signed endpoints.
- Auto-cleanup daemon deletes source documents X hours after order completion according to the shop's configured retention policy.

### 3.3 Windows Agent Communication
- Device pairs using a 6-digit one-time code generated in Shop Settings.
- Issues a long-lived HMAC device token.
- Agent polls `/api/v1/agent/jobs` or receives WebSocket events for new jobs matching its assigned branch/printer capabilities.
- Agent downloads the job manifest with SHA-256 checksums, spools to the local Windows printer, and posts real-time telemetry (Spooling -> Printing -> Completed / Error).

### 3.4 Flutter Mobile Companion
- Connects to the same `/api/v1` REST endpoints.
- Uses WebSockets / Firebase Cloud Messaging (FCM) for instant audio chime notifications.
- Provides mobile-native camera document scanner for counter staff.
