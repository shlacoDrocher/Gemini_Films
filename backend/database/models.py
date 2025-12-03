from tortoise import fields
from tortoise.models import Model

class History(Model):
    id = fields.IntField(pk=True)
    long_history = fields.TextField(null=True)
    short_history = fields.TextField(null=True)

class Meta:
    table = "History_user"