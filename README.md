# Halima Group — Enterprise CRM & Distribution Management System

An interactive, production-grade Enterprise CRM, Distribution Channel Management, Inventory, Finance, Fleet Logistics, and WhatsApp Fan Club Loyalty prototype built for **Halima Group Bangladesh** (`https://halimagroup.com/`).

## Key Highlights
- **Official Branding**: Calibrated to Halima Group's extracted logo red (`#ED1C24`), dark charcoal sidebar (`#161922`), and genuine corporate product lines (*Halima Telecom, HTE, HG Electrical, Halima Mobile, TIP Accessories, Halima Home*).
- **21 Modules & 170+ Functional Submenus**: Every menu route renders a live, data-driven screen connected to a deterministic seeded **IndexedDB (`Dexie.js`)** database.
- **14 Role-Based Demo Portals**: Instant one-click login and role switching across Super Admin, Managing Director, Sales Managers, RSM/ASM, Field Sales Rep, Distributor, Retailer, Accounts, Inventory, Delivery, Driver, Marketing, and WhatsApp Support Agent.
- **Priority Client Presentation Workflows**:
  1. Executive Dashboard with 4 animated KPI gauges, 12-month live charts & interactive Bangladesh Distribution Map
  2. 6-Step Distributor Onboarding Wizard & 8-Stage Kanban/Table Pipeline
  3. Retailer Onboarding & Expandable Channel Hierarchy Tree
  4. Interconnected Order Flow: Retailer Cart → Distributor Consolidation → Company Invoice (FIFO/EEFO Stock) → Delivery Challan → Cleared Payment
  5. WhatsApp Fan Club: 3-Column Shared Inbox, React Flow Chatbot Builder + 8-Option Mobile Simulator, 6-Step Marketing Campaign Builder, QR Code Studio, and Animated Reward Redemption
- **Future Laravel + MySQL Compatibility**: Business logic is isolated in `src/services/api.ts`, paired with `DATABASE_SCHEMA.sql` and `API_ENDPOINTS.md`.

## Local Development & Build
```bash
npm install
npm run dev       # Starts Vite dev server
npm run build     # Runs TypeScript check (tsc -b) and builds production bundle in dist/
npm run preview   # Previews production build
```
