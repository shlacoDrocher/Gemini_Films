from tortoise import fields
from tortoise.models import Model

class User(Model):
    id = fields.CharField(pk=True, max_length=255)  # твой идентификатор
    username = fields.CharField(max_length=100, unique=True, null=True)
    password = fields.CharField(max_length=255, null=True)

    class Meta:
        table = "users"

class History(Model):
    user = fields.OneToOneField(
        "models.User",
        pk=True,
        related_name="history"
    )
    long_history = fields.JSONField(default=list)
    short_history = fields.TextField(default="")

    class Meta:
        table = "history_user"