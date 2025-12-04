from database.models import History

async def get_short_memory(user_id: str) -> str:
    user, _ = await History.get_or_create(
        user_id=user_id,
        defaults = {"short_history": "", "long_history": []}
    )
    return user.short_history

async def add_message(user_id: str, role: str, content: dict | str):
    user, _ = await History.get_or_create(user_id=user_id)
    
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

async def reset_user_history(user_id: str):
    user = await History.get_or_none(user_id=user_id)
    if user:
        user.long_history = []
        user.short_history = ""
        await user.save()

async def delete_user_history(user_id: str):
    await History.filter(user_id=user_id).delete()