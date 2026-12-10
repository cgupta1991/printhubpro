# Print Hub Pro — UX Design System

## 1. Design Principles
1. **High Information Density with Clarity**: Shop owners handle hundreds of prints daily; interfaces must be compact, readable, and fast without unnecessary whitespace or slow animations.
2. **Accessible & High-Contrast**: Designed for both high-brightness counter screens and dim cyber cafe environments.
3. **True Indian Localisation**: Bilingual from the ground up (Hindi + English) with intuitive iconography for non-tech-savvy customers.
4. **Mobile First for Customers**: Flawless touch ergonomics on inexpensive Android smartphones and 4G/3G connections.

---

## 2. Color Palette & Tokens

- **Brand Primary**: Deep Navy / Indigo (`#1E293B`, `#2563EB`) — Professional, trustworthy.
- **Success / Paid**: Emerald Green (`#059669`, `#10B981`) — Confirmed payments, completed prints.
- **Warning / Pending**: Amber (`#D97706`, `#F59E0B`) — Queued prints, pending verification.
- **Error / Jam**: Coral Crimson (`#DC2626`, `#EF4444`) — Printer errors, failed payments.
- **Neutrals**: Crisp Slate (`#F8FAFC`, `#F1F5F9`, `#E2E8F0`, `#64748B`, `#0F172A`).

---

## 3. Typography
- **Primary Font**: Inter / Geist Sans for sharp UI numbers and labels.
- **Hindi Font**: Noto Sans Devanagari for clean, legible Hindi text.
- **Monospace**: JetBrains Mono for order tokens (`PHP-8921`), pickup codes, and printer debug logs.

---

## 4. Key UI Components
- **OrderCard**: Displays file preview, page count, B&W/Color badge, price, and status indicator.
- **PrintConfigModal**: Interactive selector for paper size (A4/A3), color, simplex/duplex, and copies with live price counter.
- **PhotoSheetPacker**: Visual 2D canvas displaying how passport photos fit onto 4x6 or A4 sheets with margin guides.
- **StatusPill**: Standardized badge for order & job states.
