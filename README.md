# 🎬 Gemini Films

<div align="center">

![Python](https://img.shields.io/badge/Python-3.10-3776AB?style=for-the-badge\&logo=python\&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-005571?style=for-the-badge\&logo=fastapi)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge\&logo=docker\&logoColor=white)
![Google Gemini](https://img.shields.io/badge/Google%20Gemini-AI-8E75B2?style=for-the-badge)
![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge\&logo=tailwind-css\&logoColor=white)

**Умный рекомендательный сервис фильмов с характером.**
*Использует мощь Google Gemini AI для поиска идеального контента.*

[О проекте](#-о-проекте) • [Функционал](#-функционал) • [Установка и запуск](#-установка-и-запуск) • [Docker](#-запуск-через-docker) • [Стек](#-технологический-стек)

</div>

---

## 📖 О проекте

**Gemini Films** — веб-приложение, которое помогает пользователям находить фильмы, сериалы и аниме через диалог с искусственным интеллектом. В отличие от обычных поисковиков, локальная модель на базе **Gemini (пример: Gemini 2.5 Flash)** ведёт себя саркастично, запоминает вкусы пользователя и проверяет факты в реальном времени через Google Search.

Интерфейс выполнен в стиле *Glassmorphism* с анимированным звездным фоном, создавая атмосферу кинотеатра.

## 📸 Интерфейс

<div align="center">
  <img src="screenshots/welcome.png" alt="Экран приветствия" width="800">
  <br><em>Атмосферный экран приветствия с живым фоном</em>
  <br><br>
  <img src="screenshots/chat.png" alt="Пример диалога" width="800">
  <br><em>Умный подбор фильмов с проверкой рейтингов и фактов</em>
</div>

## ✨ Функционал

* **🤖 Умный ИИ-советчик:**

  * Подбор фильмов по абстрактным запросам (например: «что-то грустное про космос»).
  * Саркастичный, живой стиль общения.
  * **Anti-Hallucination:** проверка существования фильмов и рейтингов через поиск.
* **🧠 Память предпочтений:** анализ диалогов и сохранение вкусов пользователя в базе данных для улучшения рекомендаций.
* **🔐 Система аккаунтов:** регистрация, авторизация и сохранение истории чатов.
* **🕵️ Режим Инкогнито:** общение без записи истории и без влияния на профиль вкусов.
* **🎨 Красивый UI:**

  * Тёмная тема с эффектом стекла (Glassmorphism).
  * Анимированный фон (звезды и кометы) на HTML5 Canvas.
  * Эффект печатной машинки при выводе ответа ИИ.
  * Рендеринг ответов в Markdown с красивыми постерами и ссылками.

## 🛠 Технологический стек

### Backend

* **Python 3.10**
* **FastAPI** — асинхронный веб-фреймворк
* **Google GenAI SDK** — интеграция с моделью Gemini
* **Tortoise ORM** — асинхронная работа с базой данных (SQLite)
* **Pydantic** — валидация данных

### Frontend

* **Vanilla JS** — логика на чистом JavaScript (без тяжёлых фреймворков)
* **Tailwind CSS** — стилизация интерфейса
* **HTML5 Canvas** — анимация фона
* **Marked.js** — рендеринг Markdown

### DevOps

* **Docker & Docker Compose** — контейнеризация приложения

---

## 🚀 Установка и запуск

### Предварительные требования

1. Получите **API Key** для доступа к Gemini (Google AI). Например: [Google AI Studio](https://aistudio.google.com/).
2. Docker и Docker Compose (рекомендуется для простого развёртывания) — опционально.
3. Python 3.10+ (если планируете локальный запуск).

### Настройка окружения

1. Клонируйте репозиторий:

```bash
git clone https://github.com/your-username/gemini-films.git
cd gemini-films
```

2. Создайте файл `.env` на основе примера:

```bash
cp .env.example .env
```

3. Откройте `.env` и добавьте ваш ключ:

```env
GOOGLE_API_KEY=ваш_ключ_от_gemini
```

---

## 🐳 Запуск через Docker (рекомендуется)

Проект готов к запуску в контейнере.

Соберите и запустите контейнеры:

```bash
docker-compose up -d --build
```

Откройте приложение в браузере:

```
http://127.0.0.1:8000
```

Остановить:

```bash
docker-compose down
```

> Примечание: база данных (`db.sqlite3`) и логи хранятся внутри контейнера. Если хотите сохранять их при пересоздании контейнера — настройте volume или bind mount (в текущей конфигурации может использоваться bind mount `.:/app`).

---

## 🐍 Локальный запуск (без Docker)

Если вы хотите запустить проект в виртуальном окружении локально:

1. Создайте виртуальное окружение и активируйте его:

```bash
python -m venv venv
source venv/bin/activate   # Linux/macOS
# venv\Scripts\activate   # Windows
```

2. Установите зависимости:

```bash
pip install -r requirements.txt
```

3. Запустите сервер (пример для разработки):

```bash
python .\backend\main.py
```

> Убедитесь, что команда запускается из корня проекта, чтобы `backend.main` импортировался корректно.

---

## 📂 Структура проекта (пример)

```text
gemini-films/
├── backend/                # Серверная часть (Python/FastAPI)
│   ├── database/           # Модели и инициализация БД
│   ├── main.py             # Точка входа приложения
│   ├── gemini_servise.py   # Логика работы с AI
│   └── ...
├── frontend/               # Клиентская часть
│   ├── css/                # Стили
│   ├── index.html
│   └── script.js
├── logs/                   # Логи приложения
├── Dockerfile              # Инструкция сборки образа
├── docker-compose.yml      # Оркестрация контейнеров
├── requirements.txt        # Python зависимости
└── .env.example            # Пример файла окружения
```

---

## 🤝 Contributing

Буду рад улучшениям! Порядок действий:

1. Форкните репозиторий.
2. Создайте ветку: `git checkout -b feature/AmazingFeature`.
3. Внесите изменения и закоммитьте: `git commit -m "Add some AmazingFeature"`.
4. Запушьте ветку: `git push origin feature/AmazingFeature`.
5. Откройте Pull Request.

Пожалуйста, оформляйте PR с описанием проблемы и решением.

---

<div align="center">
<sub>Built with ❤️ and ☕ by Sigma</sub>
</div>
