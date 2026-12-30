# QR-restro

QR-based restaurant ordering and management system with **multiple outlets**, a single admin panel, and a live kitchen dashboard.

Customers scan a table-specific QR code, browse the outlet menu, add items to a cart, and place an order. One admin account manages every outlet — menu, tables/QR codes, orders, kitchen queue, payments, customers, analytics, and outlet settings.

## Features

- **Multi-outlet management** — add and edit outlets, switch the active outlet from the header, and manage each outlet's menu, tables, orders, and settings independently.
- **One admin panel** — a single login manages all outlets. The selected outlet is stored in the browser and sent to the API as `X-Outlet-ID`.
- **Kitchen dashboard** (`/admin/kitchen`) — table-based live queue with status counts, filters, automatic refresh every 10 seconds, new-order sound alerts, and the workflow:
  `NEW → ACCEPTED → PREPARING → READY → COMPLETED`
- **Orders** — view order details, filter/search, and update statuses.
- **Menu management** — nested categories and menu items with veg/non-veg and availability flags.
- **Tables & QR codes** — generate tables, download QR codes, copy/open customer menu links.
- **Payments & invoices** — searchable payments view with printable invoices.
- **Customers & analytics** — repeat-customer insights, revenue charts, and top-selling items.
- **Public ordering** — QR menu, cart, and checkout with idempotent order placement.
- **Outlet settings** — update outlet name, address, GSTIN, GST percentage, and accepting-orders status.

## Tech stack

| Layer | Technology |
| --- | --- |
| Backend | Python, FastAPI, SQLAlchemy 2, Alembic, Pydantic |
| Database | PostgreSQL 16 |
| Auth | Cookie-based JWT |
| Frontend | React, Vite, React Router, Axios, CSS Modules |
| UI | Lucide React, Recharts, qrcode.react |

## Project structure

```text
.
├── backend/
│   ├── app/
│   │   ├── core/          # config, auth dependency, outlet context
│   │   ├── database/      # engine, session, Base
│   │   ├── models/        # SQLAlchemy models
│   │   ├── routers/       # setup, auth, admin, public APIs
│   │   ├── schemas/       # Pydantic schemas
│   │   ├── services/      # business logic
│   │   └── main.py
│   ├── alembic/           # database migrations
│   ├── tests/
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/admin/
│   │   ├── context/       # Auth, Outlet, Cart contexts
│   │   ├── hooks/
│   │   ├── pages/admin/   # Dashboard, Outlets, Kitchen, Orders, ...
│   │   ├── pages/customer/
│   │   ├── routes/
│   │   ├── services/
│   │   └── utils/
│   ├── .env.example
│   └── package.json
├── docker-compose.yml
└── README.md
```

## How multi-outlet works

Each outlet is stored in the `restaurants` table (name, address, GSTIN, GST percentage, active status). Every table, category, menu item, and order belongs to one outlet through `restaurant_id`. The public QR flow is already outlet-scoped because a QR code resolves to a table, and that table belongs to its outlet.

Admin requests send the selected outlet in the `X-Outlet-ID` header. The backend validates it in middleware and resolves the outlet for every `/admin/*` route. If only one outlet exists and no header is sent, it falls back to that outlet for backwards compatibility.

Only one initial restaurant/outlet is created through `/setup/restaurant`. Additional outlets are created from **Admin → Outlets**.

## Local setup

### 1. Start PostgreSQL

Create a root `.env` (see `.env.example`) with `POSTGRES_PASSWORD`, then:

```bash
docker compose up -d
```

The database is exposed on port `5434`.

### 2. Backend

```bash
cd backend
cp .env.example .env
# Edit .env with your database credentials and secrets

python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

alembic upgrade head
uvicorn app.main:app --reload --port 8001
```

API docs: http://localhost:8001/docs

### 3. Frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

App: http://localhost:5173

## Environment variables

### Root `.env` (Docker Compose)

```env
POSTGRES_PASSWORD=your-strong-password
```

### `backend/.env`

```env
DATABASE_URL=postgresql+psycopg://qr_admin:your-strong-password@localhost:5434/qr_restro
INITIAL_SETUP_SECRET=change-this-setup-secret
DEV_ADMIN_EMAIL=admin@example.com
DEV_ADMIN_PASSWORD=change-this-admin-password
JWT_SECRET_KEY=change-this-to-a-long-random-secret
JWT_ALGORITHM=HS256
JWT_ACCESS_TOKEN_EXPIRE_MINUTES=30
```

### `frontend/.env`

```env
VITE_API_BASE_URL=http://localhost:8001
```

## Initial restaurant setup

After the backend is running, create the first outlet and owner with:

```bash
curl -X POST http://localhost:8001/setup/restaurant \
  -H "Content-Type: application/json" \
  -H "X-Setup-Secret: change-this-setup-secret" \
  -d '{
    "restaurant_name": "My Restaurant",
    "address": "Main Road, City",
    "gst_percentage": "5.00",
    "owner_name": "Owner",
    "owner_email": "owner@example.com",
    "owner_password": "StrongPassword123!"
  }'
```

Then log in at `/login` with the configured admin credentials and add more outlets from **Outlets**.

## Run tests and checks

Backend:

```bash
cd backend
source .venv/bin/activate
pytest
```

Note: `tests/test_table_service.py` and the shared `db` fixture use PostgreSQL (`qr_restro_test`), so a running database is required for the full suite. API, service, and security tests can be run without a database:

```bash
pytest tests/test_security.py tests/test_setup.py \
  tests/test_public_menu.py tests/test_public_menu_service.py \
  tests/test_table.py tests/test_restaurant.py \
  tests/test_restaurant_service.py tests/test_outlet_routing.py
```

Frontend:

```bash
cd frontend
npm run lint
npm run build
```

## Main API routes

| Area | Routes |
| --- | --- |
| Health | `GET /`, `GET /health`, `GET /health/database` |
| Setup | `POST /setup/restaurant` |
| Auth | `POST /auth/login`, `POST /auth/logout`, `GET /auth/me` |
| Outlets | `GET/POST /admin/outlets`, `GET/PATCH /admin/outlets/{id}` |
| Current outlet settings | `GET/PATCH /admin/restaurant` |
| Categories | `/admin/categories` |
| Menu items | `/admin/menu-items` |
| Tables | `/admin/tables` |
| Admin orders | `GET /admin/orders`, `PATCH /admin/orders/{id}/status` |
| Public menu | `GET /public/t/{public_code}` |
| Public orders | `POST /public/orders`, `GET /public/orders/track/{public_token}` |

## Kitchen workflow

1. Customer places an order → status `NEW`, appears in the Kitchen Dashboard active queue with a sound alert.
2. Chef clicks **Accept Order** → `ACCEPTED`.
3. Chef clicks **Start Preparing** → `PREPARING`.
4. Chef clicks **Mark Ready** → `READY`.
5. Chef clicks **Mark Completed** → `COMPLETED` (moves out of the active queue to the Completed filter).

Customers can follow these status changes live on their **Track Your Order** page (`/track-order/:trackingToken`), which is linked from the order success screen and refreshes automatically.

## Deployment

- Backend on Render using the `backend` directory, with the environment variables above.
- Frontend on Vercel using the `frontend` directory (`npm run build`, output `dist`).
- Update the CORS `allow_origins` list in `backend/app/main.py` and `VITE_API_BASE_URL` on Vercel for your production URLs.
