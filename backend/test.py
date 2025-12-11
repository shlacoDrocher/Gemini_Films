import sys
import os
import json
import pytest
import asyncio
from unittest.mock import MagicMock, AsyncMock, patch

mock_genai_pkg = MagicMock()
mock_client_instance = MagicMock()
mock_client_instance.aio = MagicMock()
mock_client_instance.aio.models = MagicMock()
mock_client_instance.aio.models.generate_content = AsyncMock()
mock_genai_pkg.Client.return_value = mock_client_instance

mock_google = MagicMock()
mock_google.genai = mock_genai_pkg
sys.modules["google"] = mock_google
sys.modules["google.genai"] = mock_genai_pkg
sys.modules["google.genai.types"] = MagicMock()
sys.modules["google.genai.errors"] = MagicMock()

mock_db_pkg = MagicMock()
mock_db_pkg.__path__ = [] 

mock_db_core = MagicMock()   
mock_db_init = MagicMock()   
mock_db_models = MagicMock()  

mock_db_core.get_user_memory = AsyncMock(return_value="")
mock_db_core.create_chat = AsyncMock(return_value="test_chat_id")
mock_db_core.add_message_to_chat = AsyncMock(return_value=1)
mock_db_core.update_user_memory = AsyncMock()
mock_db_core.get_chat_history = AsyncMock(return_value=[])

mock_db_init.init = AsyncMock()
mock_db_init.close = AsyncMock()

sys.modules["database"] = mock_db_pkg
sys.modules["database.database"] = mock_db_core
sys.modules["database.init_db"] = mock_db_init
sys.modules["database.models"] = mock_db_models

os.environ["GOOGLE_API_KEY"] = "TEST_FAKE_KEY"
sys.modules["dotenv"] = MagicMock()
import gemini_servise
import importlib
importlib.reload(gemini_servise)

@pytest.fixture
def valid_json_response():
    """Возвращает готовый JSON-ответ, имитирующий нейросеть"""
    return json.dumps({
        "init_message": "Привет! Лови подборку 🎬",
        "movies": [
            {
                "title": "1. 🎬 Тестовый Фильм",
                "year": "📅 Год выхода: 2023",
                "genre": "🎭 Жанр: тест",
                "rating": "⭐️ Рейтинг: 10.0",
                "sizon": "🎞️ Сезонов: -",
                "description": "📖 Описание теста...",
                "separator": "-----"
            }
        ],
        "final_message": "Пока! 🔥"
    }, ensure_ascii=False)

@pytest.mark.asyncio
async def test_get_movie_recommendation_success(valid_json_response):
    """
    Тест: gemini_servise получает ответ и парсит его.
    Лимиты API здесь НЕ ВАЖНЫ, так как мы подменяем ответ Google.
    """
    mock_response = MagicMock()
    mock_response.text = f"```json\n{valid_json_response}\n```"
    
    gemini_servise.client.aio.models.generate_content.return_value = mock_response

    result = await gemini_servise.get_movie_recommendation("Хочу фильм")

    assert "error" not in result
    assert result["movies"][0]["title"] == "1. 🎬 Тестовый Фильм"

@pytest.mark.asyncio
async def test_process_user_message_new_chat(valid_json_response):
    """Тест: Создание чата (логика process_user_message в gemini_servise)"""
    
    with patch('gemini_servise.get_movie_recommendation', new_callable=AsyncMock) as mock_get_rec:
        mock_get_rec.return_value = json.loads(valid_json_response)
        
        gemini_servise.db.create_chat.reset_mock()
        gemini_servise.db.add_message_to_chat.reset_mock()
        
        gemini_servise.db.create_chat = AsyncMock(return_value="new_chat_123")
        gemini_servise.db.add_message_to_chat = AsyncMock(return_value=1)

        result = await gemini_servise.process_user_message("user_1", None, "Привет")

        assert result["is_new"] is True
        assert result["chat_id"] == "new_chat_123"
        gemini_servise.db.create_chat.assert_called_once()

@pytest.mark.asyncio
async def test_process_user_message_incognito(valid_json_response):
    """Тест: Инкогнито (без записи в БД)"""
    
    with patch('gemini_servise.get_movie_recommendation', new_callable=AsyncMock) as mock_get_rec:
        mock_get_rec.return_value = json.loads(valid_json_response)
        
        gemini_servise.db.create_chat = AsyncMock()
        gemini_servise.db.update_user_memory = AsyncMock()
        
        result = await gemini_servise.process_user_message("user_1", None, "Секрет", incognito=True)

        gemini_servise.db.create_chat.assert_not_called()
        gemini_servise.db.update_user_memory.assert_not_called()
        assert "incognito" in result["chat_id"]

@pytest.mark.asyncio
async def test_memory_update_trigger(valid_json_response):
    """Тест: Обновление памяти (каждое 2-е сообщение)"""
    
    with patch('gemini_servise.get_movie_recommendation', new_callable=AsyncMock) as mock_get_rec, \
         patch('gemini_servise.update_user_memory', new_callable=AsyncMock) as mock_ai_mem:
        
        mock_get_rec.return_value = json.loads(valid_json_response)
        mock_ai_mem.return_value = "Новая память"
        
        gemini_servise.db.add_message_to_chat = AsyncMock(return_value=2)
        gemini_servise.db.update_user_memory = AsyncMock()
        gemini_servise.db.get_user_memory = AsyncMock(return_value="")
        
        await gemini_servise.process_user_message("user_1", "chat_id", "msg")
        
        mock_ai_mem.assert_called_once()
        gemini_servise.db.update_user_memory.assert_called_once_with(
            "user_1", "chat_id", "Новая память", False
        )