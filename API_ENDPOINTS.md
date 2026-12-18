# Laravel REST API Endpoint Specification (Future Backend)

Base URL: `/api/v1`  
Authentication: **Laravel Sanctum** (`Authorization: Bearer <token>`)  
Authorization: Server-side **Policies & Spatie RBAC** enforcing record-level scoping:
- `sales_rep`: Scoped to `assigned_salesperson_id = auth()->id()`
- `distributor`: Scoped to `distributor_id = auth()->user()->distributor_id`
- `retailer`: Scoped to `retailer_id = auth()->user()->retailer_id`
- Cost price (`purchase_price`) stripped from API resources unless user has `view_cost_price` permission.

## Endpoints

### Authentication
- `POST /auth/login` — Issue Sanctum token
- `POST /auth/logout` — Revoke token
- `POST /auth/otp/request` & `POST /auth/otp/reset` — Password reset

### CRM & Channel Onboarding
- `GET/POST /leads`, `PUT/DELETE /leads/{id}`
- `GET/POST /customers`, `GET /customers/{id}/ledger`, `GET /customers/{id}/statement`
- `GET/POST /distributors`, `POST /distributors/{id}/advance-stage`, `POST /distributors/{id}/verify-document`
- `GET/POST /retailers`, `POST /retailers/{id}/approve`, `PUT /retailers/{id}/reassign-distributor`
- `GET/POST /suppliers`, `GET /suppliers/{id}/ledger`

### Sales, Purchases & Inventory
- `GET/POST /quotations`, `POST /quotations/{id}/convert-to-invoice`
- `GET/POST /sales-orders`, `POST /sales-orders/consolidate`, `POST /sales-orders/{id}/invoice`
- `GET/POST /invoices`, `POST /invoices/{id}/post-sent` (atomic DB transaction: FIFO/EEFO batch deduction)
- `GET/POST /purchase-orders`, `POST /purchase-orders/{id}/receive`
- `GET/POST /sales-returns`, `POST /sales-returns/{id}/approve`
- `GET/POST /purchase-returns`, `POST /purchase-returns/{id}/approve`
- `GET/POST /products`, `GET/POST /categories`, `GET /batches`, `POST /stock-adjustments`

### Finance, Delivery, Expenses & Commissions
- `GET/POST /customer-payments`, `PUT/DELETE /customer-payments/{id}` (reverses prior financial posting)
- `GET/POST /supplier-payments`
- `GET/POST /deliveries`, `PATCH /deliveries/{id}/status`, `GET /deliveries/{id}/challan`
- `GET/POST /expenses`, `POST /expenses/{id}/decision`
- `GET /salespersons/performance`, `GET/POST /commission-payouts`

### WhatsApp Fan Club & Reports
- `GET /whatsapp/conversations`, `POST /whatsapp/conversations/{id}/messages`
- `GET/POST /fan-club/members`, `POST /fan-club/rewards/{id}/redeem`
- `GET/POST /whatsapp/campaigns`, `POST /whatsapp/campaigns/{id}/simulate`
- `GET /reports/{type}` (`sales`, `purchases`, `profit-loss`, `stock`)
- `GET/PUT /settings`, `GET /audit-logs`
