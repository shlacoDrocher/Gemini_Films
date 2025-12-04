from tortoise import fields
from tortoise.models import Model

class User(Model):
    id = fields.CharField(pk=True, max_length=255)
    # Короткая память (вкусы) привязана к пользователю, а не к чату
    short_memory = fields.TextField(default="")
    created_at = fields.DatetimeField(auto_now_add=True)

    class Meta:
        table = "users"

class ChatSession(Model):
    id = fields.CharField(pk=True, max_length=255) # UUID сессии
    user = fields.ForeignKeyField("models.User", related_name="chats")
    title = fields.CharField(max_length=255, default="Новый чат")
    messages = fields.JSONField(default=list) # История конкретного чата
    created_at = fields.DatetimeField(auto_now_add=True)

    class Meta:
        table = "chat_sessions"
        ordering = ["-created_at"]