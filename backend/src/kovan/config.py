"""Uygulama ayarları. Değerler ortam değişkenlerinden ve repo kökündeki `.env` dosyasından okunur.

Tüm değişkenler ve açıklamaları: `.env.example`, docs/architecture.md § 8.
"""

from pathlib import Path
from typing import Literal

from pydantic import Field, PositiveFloat, PositiveInt, SecretStr, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

# src/kovan/config.py -> repo kökü
_REPO_ROOT_ENV_FILE = Path(__file__).resolve().parents[3] / ".env"

# HS256 anahtarı için önerilen en kısa uzunluk (RFC 7518 § 3.2: en az 256 bit).
MIN_JWT_SECRET_LENGTH = 32


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=_REPO_ROOT_ENV_FILE,
        env_file_encoding="utf-8",
        extra="ignore",
        # Geçersiz bir değer (ör. yanlış satıra yazılmış API anahtarı) hata mesajına ve loglara
        # yazılmaz; mesajda yalnızca alanın adı ve beklenen değerler kalır (#55).
        hide_input_in_errors=True,
    )

    database_url: str
    log_level: Literal["DEBUG", "INFO", "WARNING", "ERROR"] = "INFO"

    # Vektör veritabanı (ADR-004)
    qdrant_url: str = "http://localhost:6333"
    qdrant_timeout_seconds: PositiveInt = 5

    # Yapay zeka (ADR-006). Varsayılan "fake": API anahtarı gerekmez.
    chat_provider: Literal["fake", "anthropic", "openai_compatible"] = "fake"
    # Varsayılan model OpenAI'ın modelidir (ADR-006, 1 Aralık kararı). CHAT_PROVIDER=anthropic
    # seçilirse CHAT_MODEL'e bir Claude modeli yazılmalıdır (ör. claude-sonnet-5-5).
    chat_model: str = "gpt-6-luna"
    chat_base_url: str | None = None
    chat_max_tokens: PositiveInt = 4096
    chat_effort: Literal["low", "medium", "high", "xhigh", "max"] | None = "low"
    embedding_provider: Literal["fake", "openai_compatible"] = "fake"
    embedding_base_url: str = "https://api.openai.com/v1"
    embedding_model: str = "text-embedding-3-small"
    embedding_dim: PositiveInt = 1536
    # Anahtarlar sağlayıcıya göre değil göreve göre adlandırılır: Her anahtar yalnızca kendi
    # sağlayıcısına gönderilir (başka bir sağlayıcının anahtarına düşülmez).
    chat_api_key: SecretStr | None = None
    embedding_api_key: SecretStr | None = None
    ai_timeout_seconds: PositiveFloat = 30.0

    # Oturum (ADR-008). JWT_SECRET zorunludur: Boşsa veya kısaysa uygulama açılmaz.
    jwt_secret: SecretStr
    # Prod'da (HTTPS) true olmalı; yerelde http üzerinden çalışmak için varsayılan false.
    session_cookie_secure: bool = False

    # Parçalama (ADR-009). Değişirse tüm sayfalar yeniden indekslenmeli (ADR-005, "Kurtarma").
    chunk_max_chars: PositiveInt = 1000

    # Arka plan indeksleme döngüsü (ADR-005). Testlerde kapatılır; testler turu kendisi çalıştırır.
    indexing_enabled: bool = True
    index_settle_seconds: PositiveInt = 10  # düzenleme bittikten sonra bekleme (AC-12.4)

    # Parça getirme (architecture.md § 5.3): Kosinüs benzerliği bunun altındaki parçalar alakasız
    # sayılır. Değer değerlendirme setiyle seçildi (ADR-006): doğru sayfaların en düşük skoru 0,267
    # ("araba" sorusu → "Otomobil Servis Notları", AC-10.1); eşik bunun altında kalmalı.
    search_min_score: float = Field(default=0.25, ge=0.0, le=1.0)
    rag_top_k: PositiveInt = 6  # "Sayfalarına Sor"da modele gönderilen en fazla parça

    @field_validator(
        "chat_base_url",
        "chat_effort",
        "chat_api_key",
        "embedding_api_key",
        mode="before",
    )
    @classmethod
    def _empty_means_unset(cls, value: object) -> object:
        # .env'de "CHAT_EFFORT=" gibi boş bırakılan değerler "ayarlanmamış" sayılır.
        return None if value == "" else value

    @field_validator("jwt_secret")
    @classmethod
    def _jwt_secret_long_enough(cls, value: SecretStr) -> SecretStr:
        if len(value.get_secret_value().strip()) < MIN_JWT_SECRET_LENGTH:
            raise ValueError(
                f"JWT_SECRET en az {MIN_JWT_SECRET_LENGTH} karakter olmalı. Üretmek için: "
                'uv run --no-project python -c "import secrets; print(secrets.token_urlsafe(32))"'
            )
        return value


def load_settings() -> Settings:
    """Ayarları ortamdan yükler. Zorunlu bir değer eksikse açıklayıcı bir hata verir."""
    return Settings()
