from models import ChatSession, User
import uuid
from passlib.context import CryptContext
from tortoise.exceptions import IntegrityError

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# --- Работа с пользователем ---

async def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Функция для проверки пароля при логине"""
    return pwd_context.verify(plain_password, hashed_password)

async def registration_user(user_id: str, email: str, password: str):
    hashed_password = pwd_context.hash(password)
    
    try:
        await User.create(
            id=user_id,
            email=email,
            password=hashed_password
        )
        return True
    except IntegrityError:
        raise ValueError("Пользователь с таким ID или Email уже существует")

# --- Работа с чатами ---

async def create_chat(user_id: str, title: str = "Новый чат") -> str:
    user = await User.get_or_none(id=user_id)
    if not user:
        return None
    
    chat_id = str(uuid.uuid4())

    await ChatSession.create(id=chat_id, user=user, title=title) 
    return chat_id

async def get_user_chats(user_id: str):
    return await ChatSession.filter(user_id=user_id).all().values("id", "title")

async def get_user_memory(user_id: str, chat_id: str) -> str:
    chat = await ChatSession.get_or_none(id=chat_id, user_id=user_id)
    if chat:
        return chat.short_memory
    return ""

async def update_user_memory(user_id: str, chat_id: str, new_memory: str):
    chat = await ChatSession.get_or_none(id=chat_id, user_id=user_id)
    if chat:
        chat.short_memory = new_memory
        await chat.save()

async def get_chat_history(user_id: str, chat_id: str):
    chat = await ChatSession.get_or_none(id=chat_id, user_id=user_id)
    if chat:
        return chat.messages
    return []

async def add_message_to_chat(user_id: str, chat_id: str, role: str, content: dict | str):
    chat = await ChatSession.get_or_none(id=chat_id, user_id=user_id)
    if not chat:
        return 0
    
    current_msgs = list(chat.messages)
    current_msgs.append({"role": role, "content": content})
    
    chat.messages = current_msgs
    await chat.save()
    return len(current_msgs)

async def update_chat_title(user_id: str, chat_id: str, new_title: str):
    chat = await ChatSession.get_or_none(id=chat_id, user_id=user_id)
    if chat:
        chat.title = new_title
        await chat.save()

async def delete_chat(user_id: str, chat_id: str):
    await ChatSession.filter(id=chat_id, user_id=user_id).delete()