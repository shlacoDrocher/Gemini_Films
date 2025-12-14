# Используем легкий образ Python
FROM python:3.10-slim

# Устанавливаем рабочую директорию внутри контейнера
WORKDIR /app

# Копируем файл зависимостей
# ВНИМАНИЕ: Проверь, чтобы файл назывался requirements.txt (у тебя опечатка requarements.txt)
COPY requirements.txt .

# Устанавливаем зависимости
RUN pip install --no-cache-dir -r requirements.txt

# Копируем весь проект в контейнер
COPY . .

# Открываем порт 8000
EXPOSE 8000

# Команда для запуска (запускаем из корня, обращаясь к модулю backend.main)
CMD ["uvicorn", "backend.main:app", "--host", "0.0.0.0", "--port", "8000"]