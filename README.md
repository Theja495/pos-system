# POS System

A standalone point-of-sale platform. It does not depend on an external POS API.

## Technology stack
- **Web Back Office:** React
- **Backend API:** Laravel
- **Central database:** PostgreSQL
- **Android POS:** Flutter
- **Offline billing:** SQLite

## Planned repository structure
- `src/` — React Back Office
- `backend/` — Laravel API
- `mobile/` — Flutter Android application
- `docs/` — architecture and implementation notes

## Data ownership
Products, categories, customers, shops, users, roles, sales, payments, inventory and settings are managed by this POS platform's own database.

## Development status
The React dashboard is scaffolded. Backend and Android foundations are being added incrementally. Do not use this project in production until authentication, authorization, migrations, validation, tests, backup and deployment configuration are completed.

## Local development
Install Node.js, then run:
```bash
npm install
npm run dev
```

Backend and Flutter setup instructions will be added with their respective application foundations.
