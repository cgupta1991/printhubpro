# Print Hub Pro — Windows Print Agent & Spooler

## Overview
The **Print Hub Pro Windows Agent** is a lightweight, background daemon that runs on the shop's Windows PC. It bridges cloud orders directly to physical USB and network printers without manual file downloads, WhatsApp, or thumb drives.

---

## 1. Features
- **6-Digit Secure Pairing**: Pairs device with shop branch and issues a cryptographically secure HMAC device token.
- **Hardware Discovery**: Discovers local printers (Canon, Epson, HP, Ricoh) and syncs paper trays, duplex, and color capabilities with the cloud.
- **SHA-256 Checksum Verification**: Verifies file integrity before sending to Windows Spooler.
- **Uncertain State Prevention**: Non-negotiable rule ensures jobs with unknown spooler states are flagged and reconciled to prevent duplicate prints.
- **Automatic Background Polling**: Listens for jobs assigned to its branch.

---

## 2. Installation & Quick Start

### Step 1: Install Dependencies & Build
```bash
cd apps/windows-agent
npm install
npm run build
```

### Step 2: Generate Pairing Code
Log in to the **Shop Owner Dashboard** (`http://localhost:5173`), click **"Pair Windows PC"**, and copy the 6-digit code (e.g. `482910`).

### Step 3: Pair the Agent
```bash
npm run pair 482910
```

### Step 4: Run as Background Daemon
```bash
npm start
```

---

## 3. Running as a Windows Service (NSSM)
To run permanently in the background without keeping a terminal open:
1. Download **NSSM** (Non-Sucking Service Manager).
2. Install service:
```powershell
nssm install PrintHubAgent "node.exe" "C:\Users\Chandan\Documents\qrseprinting\apps\windows-agent\dist\index.js"
nssm set PrintHubAgent AppDirectory "C:\Users\Chandan\Documents\qrseprinting\apps\windows-agent"
nssm start PrintHubAgent
```
3. To view status:
```powershell
Get-Service PrintHubAgent
```
