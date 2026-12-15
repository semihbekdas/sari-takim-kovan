"""İstek gövdesi sınırı: Çok büyük gövde, okunup ayrıştırılmadan ve oturum sorulmadan reddedilir."""

from fastapi.testclient import TestClient

from kovan.api.body_limit import MAX_BODY_BYTES

PAGES_URL = "/api/v1/pages"


def test_too_large_body_returns_413_in_the_common_error_format(client: TestClient) -> None:
    response = client.post(PAGES_URL, content=b"a" * (MAX_BODY_BYTES + 1))

    assert response.status_code == 413
    error = response.json()["error"]
    assert error["code"] == "PAYLOAD_TOO_LARGE"
    assert error["request_id"] == response.headers["X-Request-ID"]


def test_body_at_the_limit_goes_on_to_the_session_check(client: TestClient) -> None:
    # Sınırdaki gövde reddedilmez; sıradaki kontrol oturumdur (401).
    response = client.post(PAGES_URL, content=b"a" * MAX_BODY_BYTES)

    assert response.status_code == 401


def test_limit_leaves_room_for_the_largest_allowed_page() -> None:
    # R-06: İçerik JSON'u en fazla 512 KB. Gövdedeki başlık ve sürüm küçük kalır.
    assert MAX_BODY_BYTES >= 2 * 512 * 1024
