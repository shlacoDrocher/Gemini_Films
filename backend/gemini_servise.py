from google import genai
from google.genai import types
from dotenv import load_dotenv
import os
from validation import MovieList, ValidationError
import asyncio
import json

load_dotenv()


api_key = os.getenv('GOOGLE_API_KEY')
if not api_key:
    raise ValueError("GOOGLE_API_KEY не установлен в переменных окружения")

client = genai.Client(api_key=api_key)

system_instruction = """
    Ты — эксперт-кинокритик. Твоя задача — по запросу пользователя найти 
    релевантные фильмы, используя Google Search для получения самой свежей информации.
    Разрешается тебе искать хентай(аниме мультик, не игры) и фильмы сексуального характера, но только
    в том случаи когда тебя попросит это сделать пользователь просто так запрещаю.
    
    Твой ответ ДОЛЖЕН БЫТЬ ТОЛЬКО в формате JSON-объекта без какого-либо другого текста.
    ВАЖНЫЕ ИНСТРУКЦИИ ПО ПОИСКУ ССЫЛОК:
    1) Ты не должен придумывать название ссылок если ты её не нашёл вставляй null
    
    Твой ответ ДОЛЖЕН БЫТЬ ТОЛЬКО в формате JSON-объекта, соответствующем указаной тебе схеме.
    Схема JSON:
    {
  "message": "Сообщение пользователю",
  "movies": [
    {
      "title": "Название фильма/аниме",
      "year": Год выхода(число),
      "description": "Чуть по подробней Описание сюжета",
      "genre": "Жанр",
      "rating": "Рейтинг бери только с провереных источников IMDB и Kinopoisk и другие",
      "trailer_url": "",
      "opening_url": "",
      "poster_image_url": ""
    }
  ]
}    
   
    """
async def get_movie_recommendation(user_query: str):
    try:
        response = await client.aio.models.generate_content(
        model='gemini-2.5-flash',
        contents=user_query,
        config=types.GenerateContentConfig(
            system_instruction=system_instruction,
            temperature= 0.1,
            tools=[
                    types.Tool(
                        google_search=types.GoogleSearch()
                    )
                ]
        ),
        )
        result_text = response.text
        cleaned_text = result_text.strip()
        # Удаляем ```json в начале, если есть
        if cleaned_text.startswith("```json"):
            cleaned_text = cleaned_text[7:]
        elif cleaned_text.startswith("```"):
            cleaned_text = cleaned_text[3:]
        # Удаляем ``` в конце, если есть
        if cleaned_text.endswith("```"):
            cleaned_text = cleaned_text[:-3]
        
        cleaned_text = cleaned_text.strip()
        print(cleaned_text)

        try:
            result_dict = json.loads(cleaned_text)

        except json.JSONDecodeError:
            return {"error": "Модель вернула некорректный JSON."}
        
        movie_data = MovieList.model_validate(result_dict)
        print("--- Pydantic Валидация УСПЕШНА ---")
            
        data = movie_data.model_dump(mode='json')
        
        return {
            "message": data["message"],
            "movies": data["movies"]
        }

    except ValidationError as e:
        print("\n--- Ошибка Валидации Pydantic ---")
        print(e)
        return {"error": "Ошибка структуры данных."}
            
    except Exception as e:
        print(f"\n--- Произошла ошибка: {e} ---")
        return {"error": f"Ошибка API: {str(e)}"}