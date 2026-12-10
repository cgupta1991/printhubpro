# Print Hub Pro — Mobile Companion (Flutter App)

The **Print Hub Pro Shop Companion** is a Flutter mobile application tailored for Xerox, cyber cafe, and print shop owners. It provides real-time audio alerts for incoming customer print orders, live status dispatching, and counter POS shift summaries directly on the shop owner's smartphone.

---

## 📱 Features

1. **Live Order Feed with Audio Alerts**:
   - Polling / WebSocket listener with Paytm/PhonePe style incoming sound alerts.
   - Shows customer name, total pages, color mode (B&W / Color), paper size, and payment status (PAID / PENDING).
2. **One-Tap Status Transitions**:
   - Advance orders through `QUEUED` -> `PROCESSING` -> `READY_FOR_PICKUP` -> `COMPLETED`.
   - Verify 4-digit pickup token (`PHP-XXXX`) upon customer collection.
3. **Daily POS & Sales Summary**:
   - Live revenue metrics: Total orders today, total ₹ collected.
   - Breakdown between online QR self-service orders and counter walk-in cash sales.
4. **Bilingual Support & Dark/Light Themes**:
   - Modern Material 3 design with Indian localization.

---

## 🚀 Getting Started

### 1. Prerequisites
- [Flutter SDK](https://docs.flutter.dev/get-started/install) (version 3.0.0 or higher)
- Android Studio or VS Code with Flutter extension
- An Android Device (with USB debugging) or Android Emulator

### 2. Configuration
Open `lib/src/services/api_service.dart` and configure your API URL:
```dart
// For Android Emulator (maps to localhost:4000):
static String baseUrl = 'http://10.0.2.2:4000/api/v1';

// For Physical Android Phone on same Wi-Fi network:
// static String baseUrl = 'http://192.168.1.XXX:4000/api/v1';

// For Live Production Cloud:
// static String baseUrl = 'https://api.yourdomain.com/api/v1';
```

### 3. Run in Debug Mode
```bash
cd apps/mobile-flutter
flutter pub get
flutter run
```

### 4. Build Production Release APK
```bash
flutter build apk --release
```
The output file will be generated at:
`build/app/outputs/flutter-apk/app-release.apk`

---

## 🏗️ Architecture

```
lib/
├── main.dart                  # App bootstrap & Theme configuration
└── src/
    ├── models/
    │   └── order_model.dart   # DTOs & JSON serialization
    ├── screens/
    │   ├── home_screen.dart   # Bottom navigation root
    │   ├── live_orders_screen.dart # Real-time orders & sound alerts
    │   └── pos_summary_screen.dart # Sales telemetry & daily shifts
    ├── services/
    │   └── api_service.dart   # HTTP Client with JWT authentication
    └── theme/
        └── app_theme.dart     # Material 3 typography & color palette
```
