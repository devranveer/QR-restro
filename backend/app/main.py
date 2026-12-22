
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from app.database.connection import engine

from app.routers.setup import router as setup_router
from app.routers.auth import router as auth_router
from app.routers.admin.category import router as category_router
from app.routers.admin.menu_item import router as menu_item_router
from app.routers.public.menu import router as public_menu_router
from app.routers.admin.table import router as table_router
from app.routers.admin.order import router as order_router
from app.routers.public.order import router as public_order_router


# Initialize FastAPI application.
app = FastAPI(
    title="QR-restro API",
    description="QR-based restaurant ordering system",
    version="1.0.0"
)


# Allow the React frontend to communicate with the backend.
# Both ports are included because Vite may use 5173 or 5174.
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:5174",
    ],
    allow_credentials=True,  # Required for HTTP-only authentication cookies.
    allow_methods=["*"],
    allow_headers=["*"],
)


# Register API routers.
app.include_router(setup_router)
app.include_router(auth_router)
app.include_router(category_router)
app.include_router(menu_item_router)
app.include_router(public_menu_router)
app.include_router(table_router)
app.include_router(order_router)
app.include_router(public_order_router)

# Root endpoint.
@app.get("/")
def home():
    return {
        "message": "Welcome to QR-restro API",
        "status": "running"
    }


# Check backend health.
@app.get("/health")
def health_check():
    return {
        "status": "healthy"
    }


# Check database connection.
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
