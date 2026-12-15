from datetime import datetime
from typing import Annotated
from uuid import UUID

from pydantic import AfterValidator, BaseModel, Field

from kovan.domain.text import is_storable_text
from kovan.domain.users import User


def _storable(value: str) -> str:
    if not is_storable_text(value):
        raise ValueError("Geçersiz karakter var.")
    return value


class RegisterRequest(BaseModel):
    # E-posta biçimi (R-01) ve şifre uzunluğu (R-02) domain'de kontrol edilir.
    email: str
    password: str
    # NUL ya da tek başına surrogate PostgreSQL'e yazılamaz; 500 yerine 422 (#103, B4).
    display_name: Annotated[str, AfterValidator(_storable)] = Field(min_length=2, max_length=50)


class LoginRequest(BaseModel):
    # Biçim kontrolü yok: Hatalı e-posta da genel 401 alır (AC-02.2).
    email: str
    password: str
    # "Beni hatırla": Seçilmezse çerez tarayıcı kapanınca silinir (ADR-008).
    remember_me: bool = True


class UserResponse(BaseModel):
    """`password_hash` bilerek yok: Hiçbir yanıtta dışarı verilmez."""

    id: UUID
    email: str
    display_name: str
    created_at: datetime

    @classmethod
    def from_user(cls, user: User) -> "UserResponse":
        return cls(
            id=user.id,
            email=user.email,
            display_name=user.display_name,
            created_at=user.created_at,
        )
