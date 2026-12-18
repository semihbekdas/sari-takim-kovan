"""Veritabanına yazılabilen metin kontrolü (#103, B4)."""


def is_storable_text(text: str) -> bool:
    """PostgreSQL metne NUL karakteri yazamaz; tek başına surrogate da UTF-8'e çevrilemez.

    Bunlar doğrulamada yakalanmazsa kayıt 422 yerine 500 ile düşer.
    """
    return "\x00" not in text and not any("\ud800" <= char <= "\udfff" for char in text)
