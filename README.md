# Minto

A local-first, offline personal expense tracker built with **Tauri 2**, **Rust**, **SQLite**, and **React + TypeScript + Tailwind CSS** for **Linux (NixOS)** and **Android**.

## Entering the Workspace (NixOS)

### Linux Desktop Development (Phases 1–5)
```bash
cd /home/amalendu/Projects/minto
nix develop
```

### Android APK Development (Phase 6)
```bash
cd /home/amalendu/Projects/minto
nix develop .#android
```

## Project Layout (Planned)
```text
minto/
├── flake.nix          # Reproducible NixOS + Android dev shells
├── package.json       # React + TypeScript + Tailwind frontend dependencies
├── src/               # React UI (Home, Analytics, Settings)
└── src-tauri/         # Rust core + bundled SQLite database & Tauri commands
```
