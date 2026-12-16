"""İstek gövdesi boyut sınırı.

FastAPI gövdeyi, oturum kontrolünden önce bütünüyle okuyup ayrıştırır. Sınır olmasaydı giriş
yapmamış biri bile çok büyük gövdelerle sunucunun belleğini doldurabilirdi.
"""

from fastapi import FastAPI, Request, Response
from starlette.middleware.base import RequestResponseEndpoint

from kovan.api.errors import error_response

# Sayfa içeriği en fazla 512 KB olabilir (R-06); gövdenin geri kalanı (başlık, sürüm) küçüktür.
MAX_BODY_BYTES = 1024 * 1024


def register_body_limit(app: FastAPI) -> None:
    app.middleware("http")(_limit_body)


async def _limit_body(request: Request, call_next: RequestResponseEndpoint) -> Response:
    """Boyut `Content-Length` başlığından okunur; tarayıcılar ve frontend onu her zaman gönderir.

    Parçalı (chunked) gönderilen, boyutu bildirilmeyen gövde bu kontrole takılmaz (bilinen sınır).
    """
    length = request.headers.get("content-length", "")
    if length.isdigit() and int(length) > MAX_BODY_BYTES:
        return error_response(
            request, 413, "PAYLOAD_TOO_LARGE", "İstek gövdesi 1 MB'tan büyük olamaz."
        )
    return await call_next(request)
