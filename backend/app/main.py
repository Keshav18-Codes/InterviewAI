import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routes import interview

from app.database import Base, engine
from app.routes.auth import router as auth_router
from app.models.user import User

app = FastAPI(
    title="InterviewAI API",
    description="AI-powered interview preparation platform",
    version="1.0.0"
)
app.include_router(interview.router)

app.add_middleware(
    CORSMiddleware,
        allow_origins=[
        "http://localhost:5500",
        "http://127.0.0.1:5500",
        os.getenv("FRONTEND_URL", "http://localhost:5500"),
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

Base.metadata.create_all(bind=engine)

app.include_router(auth_router)


@app.get("/")
def home():
    return {
        "message": "Welcome to InterviewAI Python Backend!"
    }


@app.get("/api/test")
def test_backend():
    return {
        "status": "success",
        "message": "InterviewAI Python Backend is Working!"
    }