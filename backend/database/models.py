from tortoise import fields
from tortoise.models import Model
import uuid

class User(Model):
    id = fields.UUIDField(pk=True, default=uuid.uuid4) 
    created_at = fields.DatetimeField(auto_now_add=True)
    email = fields.CharField(max_length=255, unique=True)
    password = fields.CharField(max_length=255)

    class Meta:
        table = "users"

class ChatSession(Model):
    id = fields.UUIDField(pk=True,default=uuid.uuid4)
    user = fields.ForeignKeyField("models.User", related_name="chats", on_delete=fields.CASCADE)
    title = fields.CharField(max_length=255, default="Новый чат")
    created_at = fields.DatetimeField(auto_now_add=True)
    short_memory = fields.TextField(default="")
    incognito = fields.BooleanField(default=False)

    class Meta:
        table = "chat_sessions"
        ordering = ["-created_at"]

class Messages(Model):
    id = fields.UUIDField(pk=True, default=uuid.uuid4)
    chat = fields.ForeignKeyField("models.ChatSession", related_name="msg_history", on_delete=fields.CASCADE)
    role = fields.CharField(max_length=50)
    content = fields.TextField()
    created_at = fields.DatetimeField(auto_now_add=True)

    class Meta:
        table = "messages"
        # Индекс для ускорения выборки истории
        indexes = [("chat_id", "created_at")]