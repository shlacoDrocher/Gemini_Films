from database.models import ChatSession, User, Messages
import uuid
from passlib.context import CryptContext
from tortoise.exceptions import IntegrityError
import re

email_pattern = r"^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$"

# Настройка хеширования
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# --- Работа с пользователем ---

async def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

async def registration_user(email: str, user_name: str, password: str) -> str:
    # 1. Проверка формата Email
    if not re.match(email_pattern, email):
         raise ValueError("Некорректный формат Email")
    
    if len(user_name) < 3:
        raise ValueError("Имя слишком короткое")
    if len(user_name) > 30:
        raise ValueError("Имя слишком длинное")
    
    # (Опционально) Проверка на запрещенные символы
    # if not re.match(r"^[a-zA-Z0-9_]+$", user_name):
    #    raise ValueError("Имя может содержать только буквы, цифры и _")

    if len(password) < 8:
        raise ValueError("Пароль слишком короткий")
    if len(password) > 72:
        raise ValueError("Пароль слишком длинный")
    
    if await User.exists(email=email):
        raise ValueError("Пользователь с таким Email уже существует")
        
    hashed_password = pwd_context.hash(password)
    
    user = await User.create(
        email=email,
        user_name=user_name,
        password=hashed_password
    )
    return str(user.id)

# --- Работа с чатами ---

async def create_chat(user_id: str, title: str = "Новый чат") -> str | None:  
    try:
        uuid_user_id = uuid.UUID(user_id)
    except ValueError:
        return None

    # Проверка существования (exists быстрее чем get)
    if not await User.filter(id=uuid_user_id).exists():
        return None

    chat = await ChatSession.create(user_id=uuid_user_id, title=title)
    return str(chat.id)

async def get_user_chats(user_id: str):
    return await ChatSession.filter(user_id=user_id).order_by("-created_at").values("id", "title")

async def get_user_memory(user_id: str, chat_id: str, incognito: bool = False) -> str:
    if incognito:
        return ""
    chat = await ChatSession.get_or_none(id=chat_id, user_id=user_id).values("short_memory")
    return chat["short_memory"] if chat else ""

async def update_user_memory(user_id: str, chat_id: str, new_memory: str, incognito: bool = False):
    if incognito:
        return
    await ChatSession.filter(id=chat_id, user_id=user_id).update(short_memory=new_memory)

async def get_chat_history(user_id: str, chat_id: str, incognito: bool = False):
    if incognito:
        return []
    
    if not await ChatSession.filter(id=chat_id, user_id=user_id).exists():
        return None

    messages = await Messages.filter(chat_id=chat_id).order_by("created_at").values("role", "content")
    
    return messages

async def add_message_to_chat(user_id: str, chat_id: str, role: str, content: str, incognito: bool = False) -> int:
    if len(content) > 20000: 
        raise ValueError("Сообщение слишком длинное")
        
    # 3. Валидация роли
    if role not in ["user", "model", "system"]:
        raise ValueError("Некорректная роль")
    
    if incognito:
        return 0

    chat = await ChatSession.get_or_none(id=chat_id, user_id=user_id)
    if not chat:
        raise ValueError("Чат не найден")
    
    await Messages.create(
        chat=chat, 
        role=role,
        content=content 
    )

    return await Messages.filter(chat_id=chat_id).count()

async def update_chat_title(user_id: str, chat_id: str, new_title: str, incognito: bool = False):
    if incognito:
        return
    await ChatSession.filter(id=chat_id, user_id=user_id).update(title=new_title)

async def delete_chat(user_id: str, chat_id: str):
    return await ChatSession.filter(id=chat_id, user_id=user_id).delete()