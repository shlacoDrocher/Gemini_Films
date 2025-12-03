from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import uvicorn
from contextlib import asynccontextmanager

# Импортируем инициализацию БД
from database.init_db import init, close
# Импортируем новую главную функцию логики
from gemini_servise import process_user_message

# --- Управление жизненным циклом (запуск/остановка БД) ---
@asynccontextmanager
async def lifespan(app: FastAPI):
    print("--- Подключение к Базе Данных... ---")
    await init()
    yield
    print("--- Закрытие соединения с БД... ---")
    await close()

app = FastAPI(
    title="Gemini Films API",
    description="API для поиска фильмов с помощью Google Gemini",
    version="2.0.0",
    lifespan=lifespan 
)

# --- Настройка CORS ---
origins = [
    "http://localhost:3000",
    "http://localhost:5173",
    "http://127.0.0.1:3000",
    "http://127.0.0.1:5173",
    "*"  
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Модели данных ---
class UserQuery(BaseModel):
    user_id: str # Добавили ID пользователя
    query: str

# --- Эндпоинты ---

@app.get("/")
async def root():
    return {"message": "Gemini Films API v2 is working! 🎬"}

@app.post("/api/recommend")
async def get_recommendation(user_request: UserQuery):
    """
    Принимает запрос и ID пользователя.
    Возвращает JSON с рекомендациями.
    """
    
    if not user_request.query.strip():
        raise HTTPException(status_code=400, detail="Запрос не может быть пустым")
    
    if not user_request.user_id.strip():
        raise HTTPException(status_code=400, detail="User ID обязателен")

    # Вызываем функцию-оркестратор, которая работает и с Gemini, и с БД
    result = await process_user_message(user_request.user_id, user_request.query)

    # Проверка на ошибки
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=500, detail=result["error"])

    return {"response": result}

if __name__ == "__main__":
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)