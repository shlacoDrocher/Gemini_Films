from pydantic import BaseModel, ValidationError, Field
from typing import Optional, List

class Movie(BaseModel):
    title: str = Field(description="Название фильма/аниме")
    year: Optional[int] = Field(None, description="Год выхода")
    description: Optional[str] = Field(None, description="Подробней Описание сюжета")
    genre: Optional[str] = Field(None, description="Жанр")
    rating: Optional[str] = Field(None, description="Рейтинг бери только с провереных источников IMDB и Kinopoisk")
    # trailer_url: Optional[str] = Field(None, description="Ссылка на трейлер")
    # opening_url: Optional[str] = Field(None, description="Ссылка на опенинг (если это аниме)")
    # poster_image_url: Optional[str] = Field(None, description="Ссылка на постер (.jpg/.png)")

class MovieList(BaseModel):
    message: Optional[str] = Field(None, description="Сообщение пользователю")
    movies: List[Movie] = Field(description="Список фильмов")