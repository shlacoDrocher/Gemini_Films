from tortoise import fields
from tortoise.models import Model

class User(Model):
    id = fields.CharField(pk=True, max_length=255)
    created_at = fields.DatetimeField(auto_now_add=True)
    email = fields.CharField(max_length=255, unique=True)
    password = fields.CharField(max_length=255)

    class Meta:
        table = "users"

class ChatSession(Model):
    id = fields.CharField(pk=True, max_length=255)
    user = fields.ForeignKeyField("models.User", related_name="chats")
    title = fields.CharField(max_length=255, default="Новый чат")
    messages = fields.JSONField(default=list)
    created_at = fields.DatetimeField(auto_now_add=True)
    short_memory = fields.TextField(default="")

    class Meta:
        table = "chat_sessions"
        ordering = ["-created_at"]