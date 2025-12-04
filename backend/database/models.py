from tortoise import fields
from tortoise.models import Model

class History(Model):
    user_id = fields.CharField(pk=True, max_length=255)
    long_history = fields.JSONField(default=list)
    short_history = fields.TextField(default="")

    class Meta:
        table = "history_user"