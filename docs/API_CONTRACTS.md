# Print Hub Pro — API Contracts Specification

Base URL: `/api/v1`

All responses follow standard envelope formatting:
```json
{
  "success": true,
  "data": {},
  "error": null,
  "timestamp": "2026-11-21T13:55:00Z"
}
```

---

## 1. Authentication & Tenant (`/auth`)

### `POST /api/v1/auth/login`
- **Body**: `{ "email": "owner@printhub.local", "password": "password123" }`
- **Response**: JWT Token, User info, Tenant/Shop/Branch profile, Permissions list.

### `GET /api/v1/auth/me`
- **Headers**: `Authorization: Bearer <token>`
- **Response**: Current authenticated user, tenant context, active branch.

---

## 2. Customer QR Portal (`/public/qr`)

### `GET /api/v1/public/qr/:shopCode`
- Resolves shop and branch details, branding (logo, shop name, accent color), available services, active printers, and pricing rules.

### `POST /api/v1/public/upload`
- Multipart file upload (PDF, PNG, JPG, DOCX).
- **Response**:
```json
{
  "fileId": "file_8921829",
  "originalName": "Project_Report.pdf",
  "mimeType": "application/pdf",
  "sizeBytes": 1420500,
  "pageCount": 18,
  "previewUrl": "/api/v1/public/files/preview/file_8921829"
}
```

### `POST /api/v1/public/quotes/calculate`
- **Body**: Array of files with options:
```json
{
  "shopId": "shop_123",
  "branchId": "branch_456",
  "items": [
    {
      "fileId": "file_8921829",
      "copies": 2,
      "pageCount": 18,
      "colorMode": "BW",
      "duplex": true,
      "paperSize": "A4",
      "binding": "SPIRAL"
    }
  ]
}
```
- **Response**: Itemized calculation, taxes, discounts, and signed `quoteId` valid for 15 minutes.

### `POST /api/v1/public/orders`
- Creates order with customer phone number, selected payment method (`UPI` or `COUNTER_CASH`), and `quoteId`.
- **Response**: Order tracking token (e.g. `PHP-4029`), pickup code, and payment link/QR code.

---

## 3. Shop Management & Orders (`/orders`, `/printers`)

### `GET /api/v1/orders`
- Query params: `status`, `branchId`, `date`, `page`.
- Returns paginated list of live and past orders with full line items and payment statuses.

### `PATCH /api/v1/orders/:id/status`
- Updates order status (`PROCESSING`, `READY_FOR_PICKUP`, `COMPLETED`, `CANCELLED`).

### `POST /api/v1/orders/:id/print`
- Dispatches order items into the `PrintJob` queue targeted to selected printer.

---

## 4. Windows Print Agent API (`/agent`)

### `POST /api/v1/agent/pair`
- **Body**: `{ "pairingCode": "482910", "machineName": "DESKTOP-PRINT-01" }`
- **Response**: Device Auth Token and assigned Branch ID.

### `GET /api/v1/agent/jobs/pending`
- **Headers**: `X-Device-Token: <token>`
- Returns pending print jobs for the device's assigned branch with download URL and SHA-256 checksums.

### `POST /api/v1/agent/jobs/:jobId/status`
- **Body**: `{ "status": "PRINTING" | "COMPLETED" | "FAILED", "errorCode": null, "pagesPrinted": 18 }`

---

## 5. Flutter Companion API (`/mobile`)
- Re-uses core `/auth`, `/orders`, and adds:
  - `POST /api/v1/mobile/push-token`: Register FCM device token for sound alerts.
  - `GET /api/v1/mobile/summary/today`: Quick snapshot of today's prints, revenue, and queue depth.
