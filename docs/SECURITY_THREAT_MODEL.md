# Print Hub Pro — Security & Threat Model

## 1. Threat Matrix & Mitigations

| Threat | Risk Level | Target | Mitigation Strategy |
|---|---|---|---|
| **Cross-Tenant Data Leak (IDOR)** | Critical | Database / API | All queries enforce `tenantId` & `shopId` filter via Prisma middleware; direct IDs are never accessed without tenant validation. |
| **Malicious File Upload** | High | Customer Uploads | Strict magic-byte inspection (not just file extension); file size limits; isolation in non-executable storage; randomized filenames. |
| **Tampered Price Quote** | Critical | Payment & Order | Server calculates and signs quote; client cannot alter price; verified upon order creation. |
| **Unauthorized Print Spooling** | High | Windows Agent | Device must pair with 6-digit one-time code; subsequent requests use HMAC device tokens; job manifests verify SHA-256 checksums. |
| **Customer Document Snooping** | High | Privacy / Storage | Files automatically purge after retention window (e.g. 24 hours); access logs record every file view without storing document contents. |
| **Fake Payment Spoofing** | Critical | Online / UPI | Payments verified server-side via webhook signatures or direct bank/gateway API; client redirect is never trusted as proof of payment. |

---

## 2. Data Protection & Compliance
- Passwords hashed using `bcrypt` / `argon2`.
- JWT access tokens with short TTL (15 minutes) and HTTP-only refresh tokens.
- No storage of customer government ID numbers (e.g. Aadhaar / PAN) in plain text; temporary files automatically wiped.
