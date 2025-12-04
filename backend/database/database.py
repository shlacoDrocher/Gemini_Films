from database.models import ChatSession, User
import uuid

# --- Работа с пользователем ---
async def get_user_memory(chat_id: str) -> str:
    chat, _ = await ChatSession.get_or_create(id=chat_id)
    return chat.short_memory

async def update_user_memory(chat_id: str, new_memory: str):
    chat, _ = await ChatSession.get_or_create(id=chat_id)
    chat.short_memory = new_memory
    await chat.save()

# --- Работа с чатами ---
async def create_chat(user_id: str, title: str = "Новый чат") -> str:
    user, _ = await User.get_or_create(id=user_id)
    chat_id = str(uuid.uuid4())
    await ChatSession.create(id=chat_id, user=user, title=title, messages=[])
    return chat_id

async def get_user_chats(user_id: str):
    user, _ = await User.get_or_create(id=user_id)
    # Возвращаем только ID и Title для списка
    return await ChatSession.filter(user=user).all().values("id", "title")

async def get_chat_history(chat_id: str):
    chat = await ChatSession.get_or_none(id=chat_id)
    if chat:
        return chat.messages
    return []

async def add_message_to_chat(chat_id: str, role: str, content: dict | str):
    chat = await ChatSession.get_or_none(id=chat_id)
    if not chat:
        return 0
    
    current_msgs = list(chat.messages)
    current_msgs.append({"role": role, "content": content})
    
    chat.messages = current_msgs
    await chat.save()
    return len(current_msgs)

async def update_chat_title(chat_id: str, new_title: str):
    chat = await ChatSession.get_or_none(id=chat_id)
    if chat:
        chat.title = new_title
        await chat.save()

async def delete_chat(chat_id: str):
    await ChatSession.filter(id=chat_id).delete()