from datetime import datetime
from typing import Annotated
from uuid import UUID

from pydantic import AfterValidator, BaseModel, StringConstraints

from kovan.domain.text import is_storable_text
from kovan.domain.users import User


def _storable(value: str) -> str:
    if not is_storable_text(value):
        raise ValueError("Geçersiz karakter var.")
    return value


class RegisterRequest(BaseModel):
    # E-posta biçimi (R-01) ve şifre uzunluğu (R-02) domain'de kontrol edilir.
    email: str
    # Şifre Argon2'ye UTF-8 olarak verilir; tek başına surrogate 500 yerine 422 (#103, Ö2).
    password: Annotated[str, AfterValidator(_storable)]
    # NUL ya da tek başına surrogate PostgreSQL'e yazılamaz; 500 yerine 422 (#103, B4).
    # Kırpılarak denetlenir: Yalnızca boşluktan oluşan ad kabul edilmez (#103, Ö3).
    display_name: Annotated[
        str,
        StringConstraints(strip_whitespace=True, min_length=2, max_length=50),
        AfterValidator(_storable),
    ]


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
