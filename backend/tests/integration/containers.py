"""Testcontainers testleri için Docker kontrolü.

Docker kapalı bir makinede entegrasyon testleri atlanır; birim ve kabul testleri yine çalışır.
Bizim CI'ımızda ise Docker zorunludur: İş akışı `KOVAN_REQUIRE_DOCKER=1` kurar ve Docker'a
ulaşılamazsa test atlanmaz, hata verir. Böylece CI, entegrasyon testlerini hiç çalıştırmadan
yeşil yanamaz (KURALLAR.md § 5). Genel `CI` değişkenine bakılmaz: Projeyi Docker'sız bir
otomatik ortamda (ör. değerlendirme aracında) çalıştıran biri atlanan testleri görür, hata değil.
"""

import os

import docker
import pytest
from docker.errors import DockerException

REQUIRE_DOCKER_ENV = "KOVAN_REQUIRE_DOCKER"
# İstemci kütüphanesiyle (qdrant-client 1.20) aynı minor sürüm; docker-compose da bunu kullanır.
QDRANT_IMAGE = "qdrant/qdrant:v1.20.2"


def require_docker() -> None:
    try:
        docker.from_env().ping()
    except DockerException as error:
        reason = f"Docker'a ulaşılamadı: {error}"
        if os.environ.get(REQUIRE_DOCKER_ENV) == "1":
            pytest.fail(f"{reason} {REQUIRE_DOCKER_ENV}=1: Entegrasyon testleri zorunlu.")
        pytest.skip(f"{reason} Entegrasyon testi atlandı.")
