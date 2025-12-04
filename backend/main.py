from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel
import uvicorn
from contextlib import asynccontextmanager
import os
from typing import Optional

from database.init_db import init, close
import database.database as db
from gemini_servise import process_user_message

@asynccontextmanager
async def lifespan(app: FastAPI):
    await init()
    yield
    await close()

app = FastAPI(version="2.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class UserRequest(BaseModel):
    user_id: str
    chat_id: Optional[str] = None # Теперь может быть None (если новый чат)
    query: str

@app.get("/")
async def serve_frontend():
    file_path = os.path.join(os.path.dirname(__file__), "..", "frontend", "index.html")
    if os.path.exists(file_path):
        return FileResponse(file_path)
    return {"error": "Frontend not found"}

# 1. Отправка сообщения
@app.post("/api/recommend")
async def recommend(req: UserRequest):
    if not req.query.strip() or not req.user_id:
        raise HTTPException(400, "Некорректные данные")
    
    result = await process_user_message(req.user_id, req.chat_id, req.query)
    
    if "error" in result:
        # Возвращаем 200, но с полем error, чтобы фронтенд красиво показал ошибку
        return {"response": result} 
    
    return {"response": result}

# 2. Получить список чатов
@app.get("/api/chats/{user_id}")
async def get_chats(user_id: str):
    chats = await db.get_user_chats(user_id)
    return {"chats": chats}

# 3. Загрузить историю конкретного чата
@app.get("/api/chat/{chat_id}")
async def get_chat_history(chat_id: str):
    messages = await db.get_chat_history(chat_id)
    return {"messages": messages}

# 4. Удалить чат
@app.delete("/api/chat/{chat_id}")
async def delete_chat(chat_id: str):
    await db.delete_chat(chat_id)
    return {"status": "ok"}

if __name__ == "__main__":
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)