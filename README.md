# Minto

A local-first, offline personal expense tracker built with **Tauri 2**, **Rust**, **SQLite** (`rusqlite` bundled), and **React + TypeScript + Tailwind CSS**, targeting **Linux (NixOS)** and **Android**.

## Features
- **Instant Expense Entry**: Open, type amount (`₹ 0.00`), optionally jot a note right below, spin the borderless vertical depth-scrolling category wheel, and save immediately with today's local date & time.
- **Offline SQLite Storage**: Integer-paise (`amount_minor: i64`) storage in WAL mode (`~/.local/share/com.minto.app/minto.db` on Linux, private app sandbox on Android).
- **Analytics & History**: Daily, weekly, and monthly spending totals, Recharts spending trend bars, category percentage breakdown, and full chronological transaction history.
- **Settings & Backup**: Currency switcher (`INR` default), Dark/Light themes, custom category management, atomic JSON backup Export/Import, and guarded Clear All Data.

---

## Development & Build Commands (NixOS)

### 1. Run Live on Linux Desktop
```bash
cd ~/Projects/minto
nix develop
cargo tauri dev
```

### 2. Run Rust SQLite Unit Tests
```bash
cd ~/Projects/minto/src-tauri
nix develop .. --command cargo test
```

### 3. Build Linux Desktop Release Binary & `.deb`
```bash
cd ~/Projects/minto
nix develop --command cargo tauri build
```
Outputs:
- Native binary: `src-tauri/target/release/minto`
- Debian package: `src-tauri/target/release/bundle/deb/Minto_0.1.0_amd64.deb`

### 4. Build Signed Android `.apk` (64-bit ARM)
```bash
cd ~/Projects/minto
nix develop .#android --command cargo tauri android build --apk --target aarch64
```
Output APK:
- `src-tauri/gen/android/app/build/outputs/apk/universal/release/app-universal-release.apk`

Install directly to a USB-connected Android phone (with USB Debugging enabled):
```bash
nix develop .#android --command adb install -r src-tauri/gen/android/app/build/outputs/apk/universal/release/app-universal-release.apk
```
*(Or transfer `app-universal-release.apk` to your phone over USB / LocalSend / KDE Connect and tap to install.)*
