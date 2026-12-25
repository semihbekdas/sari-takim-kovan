# ADR-010: Test Stratejisi ve Kalite Araçları

## Durum

Kabul Edildi *(Accepted)* — 2026-11-13. **2026-12-11:** Frontend kapsamı da ölçülüyor (Vitest, `@vitest/coverage-v8`) ve Sonar'a gönderiliyor; `frontend/**` kapsam hariç tutması kaldırıldı. CI'da eşikler: satır ve fonksiyon %95, dal %90. Aşağıdaki "Kod kalitesi" maddesinin frontend kapsamıyla ilgili kısmı bununla değişti. **2026-12-25:** `eval/` betikleri de Sonar analizine ve kapsam ölçümüne alındı. Dışarıda kaldıkları için oradaki bir karmaşıklık bulgusu ve testsiz satırlar SonarQube Cloud'da görünmüyordu; başka bir SonarQube taramasında ortaya çıktı.

## Bağlam

- Ders kriterleri: **test edilebilirlik** (birim + entegrasyon), **teknik borç** (ölçüm aracıyla A kalite), **okunabilirlik**, **mimari uyum**.
- Hocanın vurgusu: Fonksiyonlar kabul kriterlerine göre test edilecek.
- Kodun büyük kısmı yapay zeka ile üretilecek; doğruluğu ve kaliteyi **otomatik kapılar** kanıtlamalı (ders Bölüm 16: kabul ölçütü olarak testler).
- Hocanın lesson05 ADR-09'unda belirtilen eksik ("yalnızca birim test var, entegrasyon testi yok") bizde olmamalı.
- Repo **public** → SonarQube Cloud (eski adıyla SonarCloud) açık kaynak projeler için ücretsiz.

## Karar

- **Backend testleri:** pytest, pytest-cov, FastAPI `TestClient`, **Testcontainers** (gerçek PostgreSQL; Qdrant adaptörü çoğu testte bellek içi Qdrant ile, bir testte gerçek Qdrant sunucusuyla), fake yapay zeka sağlayıcıları (ADR-006). Bir kabul kriterini doğrulayan her test o kriteri `@pytest.mark.ac("AC-xx.y")` ile işaretler; altyapı testleri işaretsiz olabilir (test-strategy § 3).
- **Frontend testleri:** Vitest + Testing Library. Playwright duman testleri Could'du, yapılmadı.
- **Statik analiz:** ruff (lint + format), mypy, eslint, `tsc --noEmit`.
- **Mimari denetim:** **import-linter** (ADR-001, [mimari-secimi.md § 7](../mimari-secimi.md#7-uyumu-nasıl-kanıtlayacağız)).
- **Kod kalitesi:** **SonarQube Cloud**, GitHub Actions'tan her PR'da analiz. Hedef: güvenilirlik, güvenlik ve bakım kolaylığı derecelendirmeleri **A**, quality gate yeşil. Frontend kodu da analiz edilir. Kapsam koşulu 11 Aralık'a kadar yalnızca backend içindi (`sonar.coverage.exclusions=frontend/**`). O zamanki gerekçe (22 Kas 2026): Ekran bileşenlerini %80 kapsama çıkarmak bu projede getirdiğinden fazla iş demektir; frontend'de mantık içeren kısımlar (otomatik kaydetme, 409 uyarısı, API istemcisi) Vitest ile test edilir. Ölçüm yapılınca frontend kapsamının zaten yüksek olduğu görüldü ve karar değişti: Frontend de ölçülüyor (bkz. Durum). Güncel dereceler README § 10'da SonarCloud rozetleriyle gösterilir (ekran görüntüsü yerine rozet, çünkü her zaman güncel değeri gösterir).
- **Güvenlik taraması:** GitHub secret scanning + push protection, Dependabot uyarıları.
- **CI:** GitHub Actions; kırmızı CI ile merge yapılamaz (branch koruması). CI gerçek API anahtarı **kullanmaz**.

Ayrıntılar: [test-strategy.md](../test-strategy.md)

## Değerlendirilen alternatifler

| Alternatif | Neden seçilmedi |
| --- | --- |
| **Entegrasyon testlerinde SQLite / bellek içi sahte DB** | PostgreSQL'e özgü özellikler (JSONB, full-text, recursive CTE) test edilemez. |
| **Testlerde gerçek LLM** | Yavaş, deterministik değil, ücretli, anahtar ister. Gerçek model yalnızca RAG değerlendirme setinde. |
| **CodeClimate** | Ders rehberinde geçiyor; SonarQube derste kullanıldığı için tercih edildi. |
| **Yalnızca yerel SonarQube (Docker)** | Her PR'da otomatik kapı sağlamaz; repo public olduğu için SonarQube Cloud ücretsiz. Yerel SonarQube yedek seçenek. |
| **Çok sayıda uçtan uca test** | Yavaş ve kırılgan; 4 haftalık süreye uygun değil. Birkaç duman testi planlanmıştı (Could), yapılmadı. |

## Sonuçlar

**Avantajlar:**
- Her kabul kriteri ↔ test eşleşmesi raporlanabilir (izlenebilirlik matrisi).
- Kalite, mimari ve test kapıları otomatik → hatalı yapay zeka kodu merge edilemez.
- Sunumda Sonar raporu, kapsam oranı ve `lint-imports` çıktısı somut kanıt olarak gösterilir.

**Değiş tokuşlar:**
- Testcontainers için CI ve geliştirici makinelerinde Docker gerekir; entegrasyon testleri birim testlerden yavaş.
- SonarQube Cloud kurulumu (organizasyon, token, workflow) Sprint 1'de zaman alır.
