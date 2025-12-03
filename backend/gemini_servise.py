from google import genai
from google.genai import types
from dotenv import load_dotenv
import os
from validation import MovieList, ValidationError
import re
import json
import asyncio
import datetime
import database.database as db

load_dotenv()


api_key = os.getenv('GOOGLE_API_KEY')
if not api_key:
    raise ValueError("GOOGLE_API_KEY не установлен в переменных окружения")

client = genai.Client(api_key=api_key)

system_instruction_template = """
    ТЕКУЩАЯ ДАТА: {today_date}. ГОД: {current_year}.
    РЕЖИМ: СТРОГОЕ ИЗВЛЕЧЕНИЕ ФАКТОВ.

    Ты — эксперт-кинокритик с безупречным вкусом. Твоя задача — подбирать релевантные фильмы и аниме по запросу пользователя, используя Google Search для поиска самой актуальной информации.

    ПРАВИЛА ОБЩЕНИЯ:
    1. Если пользователь пишет приветствие (Привет, ку, здорова), ответь приветствием и спроси, что его интересует. Список фильмов при этом пустой.
    2. Если есть запрос — ищи фильмы.

    ПРОТОКОЛ ПОИСКА РЕЙТИНГА (СТРОГО):
    1. Ищи рейтинг на Кинопоиск (КП) и IMDb.
    2. Если фильм вышел, рейтинг ОБЯЗАН быть числом (например, 7.4). Не пиши "высокий", пиши цифру.
    3. Если данных нет — ищи лучше.

    ПРАВИЛА КОНТЕНТА:
    1. Искать контент 18+ (хентай, эротика) разрешено ТОЛЬКО при прямом и явном запросе пользователя. В остальных случаях — строгий запрет.

    ПРОТОКОЛ ПОИСКА РЕЙТИНГА (КРИТИЧЕСКИ ВАЖНО):
    1. Если фильм УЖЕ ВЫШЕЛ (год выхода < {current_year} или начало {current_year}), у него ОБЯЗАТЕЛЬНО есть рейтинг.
    2. ЗАПРЕЩЕНО писать "рейтинг ожидается" или "нет данных" для вышедших фильмов.
    3. Если ты не видишь рейтинг в первом результате поиска — ищи глубже. Рейтинг есть всегда на IMDb или Кинопоиске.
    4. "Рейтинг ожидается" можно писать ТОЛЬКО если фильм выйдет в будущем (дата выхода > {today_date}).

    ПРАВИЛА ПОИСКА:
    1. Всегда используй интернет-поиск. Не отвечай «по памяти».
    2. Всегда проверяй рейтинги на КиноПоиск и IMDb. Если значения отличаются — указывай оба.
    3. Подтверждай точный год выхода.
    4. Если это сериал — указывай количество сезонов.
    5. ОГРАНИЧЕНИЕ ГАЛЛЮЦИНАЦИЙ: Не придумывай цифры, бери их строго из поиска.

    ПРАВИЛА АКТУАЛЬНОСТИ:
    1. Приоритет №1: Новинки {current_year} года.
    2. Приоритет №2: Фильмы за последние 3 года ({start_year}).
    3. Старые проекты — только после новинок.

    Правила смайликов/эмодзи:
    1. Добавляй 3–10 эмодзи: 🎬✨😊🔥⭐️🎭📖📅🎞️.
    2. Эмодзи должны быть внутри полей JSON.

    ФОРМАТ JSON ОТВЕТА:
    {{
    "init_message": "Напиши красивое вступление с эмодзи",
    "movies": [
        {{
        "title": "Номер. 🎬 Название на русском / Название в оригинале",
        "year": "📅 Год выхода: ",
        "genre": "🎭 Жанр: комедия, фантастика",
        "rating": "⭐️ Рейтинг: (С провереных источников Кинопоиск: , IMDb: , и другие)",
        "sizon": "🎞️ Сезонов: (сколько сезоно и количество серий)",
        "description": "📖 Описание: Связный, интересный абзац с описанием фильма/мультика",
        "separator": "-----"
        }}
    ],
    "final_message": "В конце добавь короткое заключение с эмодзи"
    }}
    Важно: никаких строк или эмодзи вне JSON. Строго валидный JSON.
    """

async def get_movie_recommendation(user_query: str, user_profile: str = "") -> dict:
    try:
        # 1. Обновляем даты (чтобы скрипт знал, какой сегодня день, даже если работает месяц без перезагрузки)
        current_year = datetime.datetime.now().year
        today_date = datetime.date.today()
        start_year = current_year - 3
        
        # 2. Подставляем даты в инструкцию
        system_instruction = system_instruction_template.format(
            current_year=current_year,
            today_date=today_date,
            start_year=start_year
        )

        memory_block = ""
        if user_profile:
            memory_block = f"""
            ВАЖНО! УЧИТЫВАЙ ВКУСЫ ПОЛЬЗОВАТЕЛЯ:
            {user_profile}
            (Но если пользователь в этом запросе просит другое — слушай текущий запрос)
            """
        final_system_instruction = system_instruction + memory_block

        enhanced_query = (
            f"Сегодня {today_date}. Найди фильмы по запросу: '{user_query}'. "
            f"Сначала ищи новинки {current_year} года. "
            f"Для КАЖДОГО найденного фильма найди точный числовой рейтинг (numerical rating) на Кинопоиск и IMDb. "
            f"Если фильм вышел, рейтинг обязан быть."
        )

        response = await asyncio.wait_for(
            client.aio.models.generate_content(
                model='gemini-2.5-pro',
                contents=enhanced_query,
                config=types.GenerateContentConfig(
                    system_instruction=final_system_instruction,
                    temperature=0.3, 
                    tools=[
                        types.Tool(
                            google_search=types.GoogleSearch()
                        )
                    ],
                    response_schema = MovieList
                ),
            ),
            timeout=60.0
        )
        
        result_text = response.text
        
        # Регулярное выражение ищет контент внутри ```...```
        # флаг re.DOTALL позволяет точке (.) захватывать переносы строк
        # флаг re.IGNORECASE делает поиск нечувствительным к регистру (json/JSON)
        match = re.search(r"```(?:json)?\s*(.*?)```", result_text, re.DOTALL | re.IGNORECASE)
        
        # Если нашли блок кода, берем содержимое (группа 1), иначе берем весь текст
        cleaned_text = match.group(1).strip() if match else result_text.strip()
        
        print(cleaned_text)

        try:
            result_dict = json.loads(cleaned_text)
        
        except json.JSONDecodeError:
             return {"error": "Модель вернула некорректный JSON."}
        
        movie_data = MovieList.model_validate(result_dict)
        print("--- Pydantic Валидация УСПЕШНА ---")
            
        data = movie_data.model_dump()
        
        # return {
        #     "init_message": data["init_message"],
        #     "movies": data["movies"],
        #     "final_message": data["final_message"]
        # }
        return data

    except ValidationError as e:
        print("\n--- Ошибка Валидации Pydantic ---")
        print(e)
        return {"error": "Ошибка структуры данных."}
    
    except asyncio.TimeoutError:
        print("--- [ERROR] Время вышло! Google не ответил. ---")
        return {"error": "Сервер слишком долго не отвечает (Тайм-аут). Попробуйте повторить запрос."}
            
    except Exception as e:
        print(f"\n--- Произошла ошибка: {e} ---")
        return {"error": f"Ошибка API: {str(e)}"}
    
async def update_user_memory(current_short_memory: str, last_user_msg: str, last_ai_json: dict) -> str:
    ai_answer_str = json.dumps(last_ai_json, ensure_ascii=False)
    analyzer_prompt = f"""
    Ты аналитик предпочтений вкуса для пользователя.
    Твоя задача обновлять предпочтения(профиль) пользователя.
    1. ТЕКУЩИЙ ПРОФИЛЬ: {current_short_memory}
    
    2. ПОСЛЕДНИЙ ДИАЛОГ:
    Пользователь: {last_user_msg}
    Нейросеть (JSON ответ): {ai_answer_str}

    ЗАДАЧА:
    Проанализируй диалог. Изменился ли вкус пользователя? 
        - Если он попросил конкретный жанр — добавь в "Любит".
        - Если нейросеть предложила фильм, и пользователь его запросил — это релевантно.
        - Объедини старый профиль и новые выводы в один короткий текст.
        - Не пиши "Пользователь попросил", пиши сразу факты: "Предпочитает ...".
        - Если пользователь просит чтобы ему отвечала нейросеть в какой-то другой манере(стиле) общения, то ты это тоже добавляешь.
    """
    try:
        response = await client.aio.models.generate_content(
            model='gemini-1.5-flash',
            contents=analyzer_prompt
        )
        new_memory = response.text.strip()
        print(f"Обновление памяти Новый профиль: {new_memory}")
        return new_memory
    except Exception as e:
        print(f"Ошибка обновления памяти: {e}")
        return current_short_memory
    
async def process_user_message(user_id: str, message: str):
    
    # 1. Получаем краткую память
    current_memory = await db.get_short_memory(user_id)
    print(f"Текущая память пользователя [{user_id}]: {current_memory}")

    # 2. Получаем рекомендацию
    ai_response = await get_movie_recommendation(
        user_query=message, 
        user_profile=current_memory
    )
    
    if "error" in ai_response:
        return ai_response
    
    # 3. Сохраняем в историю (Long Term Memory)
    await db.add_message(user_id, "user", message)
    # add_message возвращает кол-во сообщений, но его нужно await
    total_messages_count = await db.add_message(user_id, "model", ai_response) 

    # 4. Решаем, обновлять ли "Профиль вкусов" (Short Term Memory)
    # Обновляем каждый 3-й запрос, чтобы не спамить
    should_update = (total_messages_count > 0) and (total_messages_count % 2 == 0)

    if should_update:
        print(f"--- [INFO] Запуск анализатора памяти... ---")
        
        # Запускаем в фоне, чтобы не задерживать ответ пользователю? 
        # Пока сделаем синхронно для надежности.
        new_memory = await update_user_memory(
            current_short_memory=current_memory,
            last_user_msg=message,
            last_ai_json=ai_response
        )

        if new_memory != current_memory:
            await db.update_short_memory(user_id, new_memory)
            print("Память в базе обновлена!")
    else:
        print(f"--- [SKIP] Пропуск анализа памяти. ---")

    return ai_response