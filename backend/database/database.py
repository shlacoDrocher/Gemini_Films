from database.models import History,User

async def get_short_memory(user_id: str) -> str:
    user, _ = await User.get_or_create(id=user_id)
    history, _ = await History.get_or_create(
        user=user,
        defaults = {"short_history": "", "long_history": []}
    )
    return history.short_history

async def add_message(user_id: str, role: str, content: dict | str):
    user, _ = await User.get_or_create(id=user_id)
    history, _ = await History.get_or_create(user=user)
    
    current_history = history.long_history

    current_history.append({
        "role": role,
        "content": content
    })

    # if len(current_history) > 20:
    #     current_history = current_history[-20:]

    history.long_history = current_history
    await history.save()
    return len(current_history)

async def update_short_memory(user_id: str, new_memory: str):
    user = await User.get(id=user_id)
    history = await History.get_or_none(user=user)
    if history:
        history.short_history = new_memory
        await history.save()

async def reset_user_history(user_id: str):
    user = await User.get(id=user_id)
    history = await History.get_or_none(user=user)
    if history:
        history.long_history = []
        history.short_history = ""
        await history.save()

async def delete_user_history(user_id: str):
    user = await User.get(id=user_id)
    await History.filter(user=user).delete()