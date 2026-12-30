
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text

from app.core.outlet import parse_outlet_id, selected_outlet_id
from app.database.connection import engine

from app.routers.setup import router as setup_router
from app.routers.auth import router as auth_router
from app.routers.admin.category import router as category_router
from app.routers.admin.menu_item import router as menu_item_router
from app.routers.public.menu import router as public_menu_router
from app.routers.admin.table import router as table_router
from app.routers.admin.order import router as order_router
from app.routers.admin.restaurant import router as restaurant_router
from app.routers.admin.outlet import router as outlet_router
from app.routers.public.order import router as public_order_router


app = FastAPI(
    title="QR-restro API",
    description="QR-based restaurant ordering system",
    version="1.0.0"
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:5174",
        "https://qr-restro-one.vercel.app",
    ],
    # Vite automatically picks another port when 5173 is busy
    # (for example 5175), so allow any local dev port.
    allow_origin_regex=r"^http://(localhost|127\.0\.0\.1)(:\d+)?$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


app.include_router(setup_router)
app.include_router(auth_router)
app.include_router(category_router)
app.include_router(menu_item_router)
app.include_router(public_menu_router)
app.include_router(table_router)
app.include_router(order_router)
app.include_router(restaurant_router)
app.include_router(outlet_router)
app.include_router(public_order_router)


@app.middleware("http")
async def outlet_context_middleware(request: Request, call_next):
    """Attach the outlet id sent by the admin frontend to this request."""

    raw_outlet_id = (
        request.headers.get("X-Outlet-ID")
        or request.query_params.get("outlet_id")
    )

    try:
        outlet_id = parse_outlet_id(raw_outlet_id)
    except Exception:
        return JSONResponse(
            status_code=400,
            content={"detail": "Invalid outlet id."},
        )

    token = selected_outlet_id.set(outlet_id)

    try:
        return await call_next(request)
    finally:
        selected_outlet_id.reset(token)


@app.get("/")
def home():
    return {
        "message": "Welcome to QR-restro API",
        "status": "running"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy"
    }


@app.get("/health/database")
def database_health():
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))

        return {
            "database": "connected",
            "status": "healthy"
        }

    except Exception as error:
        return {
            "database": "disconnected",
            "error": str(error)
        }
