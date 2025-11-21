import asyncio
from gemini_servise import get_movie_recommendation


async def main():
    print("=== Система рекомендаций фильмов ===")
    print("Введите запрос (например: 'фильм про космос', 'аниме про магию', 'комедия 2023')")

    while True:
        user_query = input("\nВаш запрос (или 'exit' для выхода): ").strip()

        if user_query.lower() in ("exit", "quit"):
            print("Выход...")
            break

        print("\nЗапрашиваю рекомендацию, подождите...\n")

        result = await get_movie_recommendation(user_query)

        if "error" in result:
            print(f"❌ ОШИБКА: {result['error']}")
            continue

        print(f"📌 {result['message']}\n")

        if not result["movies"]:
            print("К сожалению, по вашему запросу не найдено фильмов.")
            continue

        print(f"Найдено {len(result['movies'])} фильмов:\n")
        for i, movie in enumerate(result["movies"], 1):
            print(f"🎬 Фильм #{i}")
            print(f"Название: {movie['title']}")
            print(f"Год: {movie['year']}")
            print(f"Жанр: {movie['genre']}")
            print(f"Рейтинг: {movie['rating']}")
            print((f"Описание: {movie['description']}"))
            print("-" * 50)


if __name__ == "__main__":
    try:
        try:
            asyncio.run(main())
        except KeyboardInterrupt:
            raise KeyError("Приложение остановлено") 
    except KeyboardInterrupt:
        raise KeyError("Приложение остановлено")
