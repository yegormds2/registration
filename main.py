import sqlite3
from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException, status
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, EmailStr
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError, InvalidHashError, VerificationError

ph = PasswordHasher()
DB_NAME = 'users.db'

def get_db():
    conn = sqlite3.connect(DB_NAME)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    with get_db() as conn:
        conn.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
        """)
        conn.commit()

@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield

app = FastAPI(lifespan=lifespan)

class RegisterRequest(BaseModel):
    fullName: str
    email: EmailStr
    password: str

class LoginRequest(BaseModel):
    loginEmail: str
    loginPassword: str

@app.post("/api/register")
def register(req: RegisterRequest):
    name = req.fullName.strip()
    email = req.email.strip().lower()
    password = req.password

    if not name or not email or not password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Все поля обязательны для заполнения"
        )
    
    if len(password) < 8:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Пароль должен быть не менее 8 символов"
        )

    try:
        password_hash = ph.hash(password)
        with get_db() as conn:
            c = conn.cursor()
            c.execute(
                "INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)",
                (name, email, password_hash)
            )
            conn.commit()
    except sqlite3.IntegrityError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Пользователь с такой электронной почтой уже зарегистрирован"
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Ошибка сервера при сохранении пользователя"
        )

    return {"success": True, "message": "Регистрация прошла успешно"}

@app.post("/api/login")
def login(req: LoginRequest):
    email = req.loginEmail.strip().lower()
    password = req.loginPassword

    if not email or not password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Укажите email и пароль"
        )

    with get_db() as conn:
        c = conn.cursor()
        c.execute("SELECT id, name, email, password_hash FROM users WHERE LOWER(email) = ?", (email,))
        user = c.fetchone()

    if not user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Вход не удался: Неверный email или пароль"
        )

    try:
        ph.verify(user["password_hash"], password)
    except (VerifyMismatchError, InvalidHashError, VerificationError):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Вход не удался: Неверный email или пароль"
        )

    return {"success": True, "redirect": "/success.html", "message": "Вход выполнен успешно"}

@app.get("/")
def root():
    return FileResponse("index.html")

app.mount("/", StaticFiles(directory=".", html=True), name="static")