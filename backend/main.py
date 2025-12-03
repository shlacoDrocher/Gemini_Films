from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import uvicorn

# Импортируем сервис
# Убедись, что файл называется именно gemini_servise.py (или переименуй его в service и поправь импорт здесь)
from gemini_servise import get_movie_recommendation

app = FastAPI(
    title="Gemini Films API",
    description="API для поиска фильмов с помощью Google Gemini",
    version="1.0.0"
)

# --- Настройка CORS ---
origins = [
    "http://localhost:3000",
    "http://localhost:5173",
    "http://127.0.0.1:3000",
    "http://127.0.0.1:5173",
    "*"  # Разрешаем всё для удобства разработки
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
    query: str

# --- Эндпоинты ---

@app.get("/")
async def root():
    return {"message": "Gemini Films API is working! 🎬"}

@app.post("/api/recommend")
async def get_recommendation(user_request: UserQuery):
    """
    Эндпоинт для получения рекомендаций.
    
    - **query**: Текстовый запрос пользователя (например, "ужастики 80х")
    
    Возвращает JSON с ответом от Gemini.
    """
    
    # 1. Валидация на пустоту
    if not user_request.query.strip():
        raise HTTPException(status_code=400, detail="Запрос не может быть пустым")

    # 2. Вызов логики (Gemini)
    result = await get_movie_recommendation(user_request.query)

    # 3. Проверка на ошибки от сервиса
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=500, detail=result["error"])

    # 4. Возврат результата
    return {"response": result}

if __name__ == "__main__":
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)