from fastapi import FastAPI, HTTPException, Request, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from pydantic import BaseModel
import uvicorn
from contextlib import asynccontextmanager
import os
import asyncio
from typing import Optional
import logging
from logging.handlers import RotatingFileHandler

from database.init_db import init, close
from database.models import User
from database.database import registration_user, verify_password 
import database.database as db
from gemini_servise import process_user_message, memory_worker

log_folder = "logs"
if not os.path.exists(log_folder):
    os.makedirs(log_folder, exist_ok=True)

logging.getLogger("watchfiles").setLevel(logging.WARNING)
logging.getLogger("uvicorn.access").setLevel(logging.WARNING)

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
    handlers=[
        RotatingFileHandler(
                os.path.join(log_folder, "app.log"), 
                mode='a', 
                maxBytes=10*1024*1024,
                backupCount=2,          
                encoding='utf-8'
            ),
            logging.StreamHandler()
        ]
)
logger = logging.getLogger(__name__)

@asynccontextmanager
async def lifespan(app: FastAPI):
    await init()
    logger.info("База данных подключена")
    asyncio.create_task(memory_worker())
    logger.info("Фоновый процесс обновления памяти запущен")
    yield
    await close()
    logger.info("База данных отключена")

app = FastAPI(version="2.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class RegisterModel(BaseModel):
    email: str
    user_name: str
    password: str

class LoginModel(BaseModel):
    email: str
    password: str

class UserQuery(BaseModel):
    user_id: Optional[str] = None
    chat_id: Optional[str] = None
    query: str
    incognito: bool = False

@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"Критическая ошибка: {exc}", exc_info=True)
    
    return JSONResponse(
        status_code=500,
        content={"detail": "Внутренняя ошибка сервера. Мы уже разбираемся."},
    )

@app.get("/")
async def serve_frontend():
    file_path = os.path.join(os.path.dirname(__file__), "..", "frontend", "index.html")
    if not os.path.exists(file_path):
        file_path = os.path.join(os.path.dirname(__file__), "index.html")

    if os.path.exists(file_path):
        return FileResponse(file_path)
    return {"error": "Ошибка сайта. Сайт не найден."}

@app.get("/script.js")
async def serve_js():
    file_path = os.path.join(os.path.dirname(__file__), "..", "frontend", "script.js")
    if not os.path.exists(file_path):
        file_path = os.path.join(os.path.dirname(__file__), "script.js")

    if os.path.exists(file_path):
        return FileResponse(file_path, media_type="application/javascript")
    return JSONResponse(status_code=404, content={"error": "Ошибка сайта. Скрипт не найден."})

@app.get("/css/style.css")
async def serve_css():
    file_path = os.path.join(os.path.dirname(__file__), "..", "frontend", "css", "style.css")
    if not os.path.exists(file_path):
        file_path = os.path.join(os.path.dirname(__file__), "css", "style.css")

    if os.path.exists(file_path):
        return FileResponse(file_path, media_type="text/css")
    return JSONResponse(status_code=404, content={"error": "CSS файл не найден"})


@app.post("/api/register")
async def register(data: RegisterModel):
    if not data.user_name:
        raise HTTPException(400, "Имя пользователя обязательно")
    
    if len(data.password) > 72:
        raise HTTPException(400, "Пароль слишком длинный")
    if len(data.password) < 8:
        raise HTTPException(400, "Пароль слишком короткий")

    try:
        user_id = await registration_user(data.email, data.user_name, data.password)
        logger.info(f"Новый пользователь зарегистрирован: {data.email}")
        return {"user_id": user_id, "user_name": data.user_name}
    except ValueError as e:
        logger.warning(f"Ошибка регистрации: {e}")
        raise HTTPException(400, detail=str(e))

@app.post("/api/login")
async def login(data: LoginModel):
    if len(data.password) > 72: 
        raise HTTPException(400, detail="Неверный email или пароль")

    user = await User.get_or_none(email=data.email)
    
    if not user:
        raise HTTPException(400, detail="Неверный email или пароль")
    
    if not await verify_password(data.password, user.password):
        logger.warning(f"Неудачная попытка входа: {data.email}")
        raise HTTPException(400, detail="Неверный email или пароль")
    
    logger.info(f"Пользователь вошел: {user.email}")
    return {"user_id": str(user.id), "user_name": user.user_name}



@app.post("/api/recommend")
async def recommend(req: UserQuery):
    if not req.query.strip():
        raise HTTPException(400, "Запрос пуст")
    
    if not req.user_id and not req.incognito:
         raise HTTPException(400, "Ошибка авторизации")

    result = await process_user_message(
        req.user_id, 
        req.chat_id, 
        req.query, 
        req.incognito
    )
    if "error" in result:
        return {"response": result}
        
    return {"response": result}

@app.get("/api/chats/{user_id}")
async def get_chats(user_id: str):
    if not await User.exists(id=user_id):
        raise HTTPException(status_code=404, detail="User not found")
        
    chats = await db.get_user_chats(user_id)
    return {"chats": chats}

@app.get("/api/chat/{chat_id}")
async def get_chat_history(
    chat_id: str, 
    user_id: str = Query(...), 
    incognito: bool = Query(False)
):
    messages = await db.get_chat_history(user_id, chat_id, incognito)
    if messages is None:
        raise HTTPException(404, "Чат не найден")
    return {"messages": messages}

@app.delete("/api/chat/{chat_id}")
async def delete_chat(chat_id: str, user_id: str = Query(...)):
    count = await db.delete_chat(user_id, chat_id)
    if count == 0:
        raise HTTPException(404, "Чат не найден")
    return {"status": "ok"}

if __name__ == "__main__":
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)