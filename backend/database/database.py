from database.models import History

async def get_short_memory(user_id: str) -> str:
    user, created = await History.get_or_create(
        user_id=user_id,
        defaults = {"short_history": "", "long_history": []}
    )
    return user.short_history

async def add_message(user_id: str, role: str, content: dict | str):
    user, created = await History.get_or_create(user_id=user_id)
    
    current_history = user.long_history

    current_history.append({
        "role": role,
        "content": content
    })

    # if len(current_history) > 20:
    #     current_history = current_history[-20:]

    user.long_history = current_history
    await user.save()
    return len(current_history)

async def update_short_memory(user_id: str, new_memory: str):
    user = await History.get_or_none(user_id=user_id)
    if user:
        user.short_history = new_memory
        await user.save()