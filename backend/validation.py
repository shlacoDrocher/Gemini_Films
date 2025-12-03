from pydantic import BaseModel, ValidationError, Field
from typing import Optional, List

class Movie(BaseModel):
    title: str = Field(description="Название на русском / Название в оригинале")
    year: Optional[str] = Field(None, description="Год выхода")
    genre: Optional[str] = Field(None, description="Жанр через запятую")
    rating: Optional[str] = Field(None, description="Рейтинг бери только с провереных источников IMDB, Kinopoisk и другие")
    sizon: Optional[str] = Field(None, description="Cколько сезонов вышло(если это сериал/аниме)")
    description: Optional[str] = Field(None, description="Связный, интересный абзац с описанием фильма/мультика")
    # trailer_url: Optional[str] = Field(None, description="Ссылка на трейлер")
    # opening_url: Optional[str] = Field(None, description="Ссылка на опенинг (если это аниме)")
    # poster_image_url: Optional[str] = Field(None, description="Ссылка на постер (.jpg/.png)")
    separator: str = Field(default="-----", description="Разделитель после фильма")

class MovieList(BaseModel):
    init_message: Optional[str] = Field(None, description="Сообщение пользователю(Напиши красивое вступление)")
    movies: List[Movie] = Field(description="Список фильмов")
    final_message: Optional[str] = Field(None, description="Сообщение пользователю(В конце добавь короткое приятное заключение)")