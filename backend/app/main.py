from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import uvicorn
from app.api.routes import auth, users, groups, bills, health

app = FastAPI(
    title="Test API",
    version="1.0.0",
    docs_url="/splitos/docs",
    redoc_url="/splitos/redoc",
    openapi_url="/splitos/openapi.json",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


app.include_router(health.router, prefix="/splitos/health", tags=["health"])
app.include_router(auth.router, prefix="/splitos/auth", tags=["auth"])
app.include_router(users.router, prefix="/splitos/users", tags=["users"])
app.include_router(groups.router, prefix="/splitos/groups", tags=["groups"])
app.include_router(bills.router, prefix="/splitos/bills", tags=["bills"])



