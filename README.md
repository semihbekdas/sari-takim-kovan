# 🐝 Kovan

**Notion benzeri kişisel bilgi tabanı + anlamsal arama + kaynak gösteren yapay zeka sohbeti (RAG).**

**Sarı Takım** · Yapay Zeka Destekli Yazılım Geliştirme dersi dönem projesi · Proje kodu **P0007 – Bilgi Tabanı (Notion Clone + Anlamsal Arama)** · Teslim: **27 Aralık 2026**

[![CI](https://github.com/semihbekdas/sari-takim-kovan/actions/workflows/ci.yml/badge.svg)](https://github.com/semihbekdas/sari-takim-kovan/actions/workflows/ci.yml)
[![Quality Gate](https://sonarcloud.io/api/project_badges/measure?project=semihbekdas_sari-takim-kovan&metric=alert_status)](https://sonarcloud.io/summary/new_code?id=semihbekdas_sari-takim-kovan)

> **Durum:** ✅ Sprint 5 (kararlılık haftası, 14 – 20 Ara) bitti. **Kod 13 Aralık'ta dondu;** Sprint 5'te yeni özellik eklenmedi, elle uçtan uca deneme ve bağımsız son incelemede bulunan hatalar düzeltildi (PLAN § 7). `main`'de: kayıt/giriş API'si ve ekranları, sayfa API'si (oluşturma, okuma, kaydetme, silme), sol menü ağacı ve breadcrumb, BlockNote editör + otomatik kaydetme + çakışma uyarısı + başlık düzenleme, chunking, Qdrant'a indeksleme döngüsü, parça getirme servisi (silinmiş sayfalar ve eski sürümlerin parçaları elenir), anlamsal arama (API ve ekran), "Sayfalarına Sor" API'si ve ekranı (tıklanabilir kaynaklarla), `@` sayfa bağlantısı ve RAG değerlendirme seti. Must özelliklerin hepsi tamam, Should ve Could özellikler yapılmadı (§ 3). Teslim öncesi son kontrol (#106) bitti. **Teslim sürümü: [en son release](https://github.com/semihbekdas/sari-takim-kovan/releases/latest)**; `v1.0`'dan (22 Aralık) sonraki küçük düzeltmeleri de içerir. Teslim: 27 Aralık. Bu README her sprint sonunda güncellenir.

> **Buradan başlayın:** 1) Bu README'nin 1–4. bölümleri (ne, neden, mimari) → 2) [docs/architecture.md](docs/architecture.md) § 4–5 (katmanlar ve ana akışlar) → 3) Kod: `backend/src/kovan/main.py` → `api/errors.py` → `backend/tests/acceptance/`. Güncel durum ve sprint planı: [docs/PLAN.md](docs/PLAN.md) § 4 ve § 7.
>
> **Okuma notu:** «§ N» bulunduğunuz dokümanın N. bölümüdür; «ders Bölüm N» ise [ders reposundaki](https://github.com/buraksenyurt/ai-based-development-lecture) `chapter-NN.md` dosyasıdır. Kısaltmalar: **İP-A/B/C** iş paketleri (Umut, Özlem, Semih; [PLAN](docs/PLAN.md) § 3) · **F-xx** özellik · **US-xx** kullanıcı hikayesi · **AC-xx.y** kabul kriteri · **R-xx** domain kuralı · **Must/Should/Could** öncelik (MoSCoW: olmazsa olmaz / olmalı / zaman kalırsa).

---

## İçindekiler

1. [Proje Amacı](#1-proje-amacı)
2. [Neden "Kovan"?](#2-neden-kovan)
3. [Özellikler](#3-özellikler)
4. [Mimari Tasarım](#4-mimari-tasarım)
5. [Teknolojiler](#5-teknolojiler)
6. [Veritabanı](#6-veritabanı)
7. [Kullanılan Yapay Zeka Araçları](#7-kullanılan-yapay-zeka-araçları)
8. [Kurulum ve Çalıştırma](#8-kurulum-ve-çalıştırma)
9. [Testler](#9-testler)
10. [Kod Kalitesi ve Güvenlik](#10-kod-kalitesi-ve-güvenlik)
11. [Karşılaşılan Zorluklar ve Çözümler](#11-karşılaşılan-zorluklar-ve-çözümler)
12. [Ders Kriterlerinin Karşılanması](#12-ders-kriterlerinin-karşılanması)
13. [Proje Yönetimi ve Ekip](#13-proje-yönetimi-ve-ekip)
14. [Doküman Haritası](#14-doküman-haritası)

---

## 1. Proje Amacı

İnsanlar not alır ama aradıklarını bulamaz: Kelime birebir geçmiyorsa klasik arama işe yaramaz. **Kovan**, Notion tarzı blok editörüyle yazılan sayfaları arka planda **embedding** ile vektörlere çevirir, **Qdrant** vektör veritabanında indeksler ve kullanıcının sorularını **sadece kendi notlarına dayanarak** ve **kaynak sayfayı göstererek** cevaplar. Notlarda cevap yoksa uydurmaz.

Asıl amaç yalnızca bir Notion klonu yazmak değil; bunu ders boyunca işlenen ilkelere uygun biçimde yapmak: **katmanlı mimari, test edilebilirlik, düşük teknik borç, güvenlik ve "Agentic Engineering"**.

## 2. Neden "Kovan"?

Arılar binlerce çiçekten topladıklarını kovanda **düzenli peteklere** yerleştirir; Kovan da dağınık notları düzenli **sayfalara** toplar. Kovandaki **işçi arılar** gibi, Kovan'da da arka planda çalışan bir **indeksleme işçisi** sayfaları yapay zekanın anlayacağı hale getirir. Kısa, Türkçe, akılda kalıcı ve başka bir ürünün marka adını kullanmıyor.

## 3. Özellikler

Tam liste ve öncelikler: **[OZELLIKLER.md](OZELLIKLER.md)**

- 🔐 Kayıt / giriş; her kullanıcı yalnızca kendi verisini görür
- 📝 Blok tabanlı editör (BlockNote), otomatik kaydetme, çakışma koruması
- 🌳 Alt sayfalar, sayfa ağacı, breadcrumb, silme
- 🔗 Sayfalar arası bağlantı: editörde `@` ile
- 🔎 **Anlamsal arama**
- 🤖 **"Sayfalarına Sor"**: kaynak gösteren RAG sohbeti
- ⚙️ Arka planda, hataya dayanıklı ve maliyet dostu indeksleme

**Yapılmayanlar:** Planlanan Should ve Could özelliklerin hiçbiri yapılmadı; süre Must özelliklerin testlerine, değerlendirmeye ve belgelere ayrıldı. Bunlar çöp kutusu ve kalıcı silme, sayfa taşıma, son düzenlenenler, geri bağlantılar, kelime araması, giriş denemesi sınırı, token kullanım raporu, sohbet geçmişi ve MCP Server. Ayrıntı: [OZELLIKLER.md](OZELLIKLER.md) ve [api-contract.md](docs/api-contract.md#yapılmayanlar).

### Ekran görüntüleri

Görüntülerdeki sayfalar kurgusal örnek notlardır; gerçek kişisel veri içermez.

**Giriş ekranı:** Kayıtlı kullanıcı e-posta ve şifresiyle giriş yapar.

![Giriş ekranı](docs/img/giris.png)

**Sol menü ve editör:** Sayfa ağacı solda, breadcrumb ve başlık üstte. Başlığın altındaki **İndeks: Güncel** yazısı, sayfanın aramaya ve "Sayfalarına Sor"a hazır olduğunu gösterir.

![Sol menü ve editör](docs/img/editor.png)

**`@` ile sayfa bağlantısı:** Editörde `@` yazınca sayfa listesi açılır; seçilen sayfa tıklanabilir bir bağlantı olarak eklenir.

![@ sayfa bağlantısı menüsü](docs/img/mention-menu.png)

**Anlamsal arama:** Sonuçlarda sayfa adı, eşleşen bölümün başlık yolu ve ilgili kelimeleri vurgulanmış bir alıntı görünür. *(Bu görüntü fake modda alındı; fake modda arama kelime örtüşmesine bakar, gerçek modelle anlam benzerliğine bakar.)*

![Anlamsal arama sonuçları](docs/img/arama.png)

**"Sayfalarına Sor":** Soru yalnızca kullanıcının kendi sayfalarından cevaplanır; cevaptaki `[1]`, `[4]` gibi işaretler altta listelenen kaynak sayfalara ve bölümlere bağlanır. *(Bu görüntü gerçek dil modeliyle alındı.)*

![Sayfalarına Sor cevabı ve kaynakları](docs/img/sor.png)

## 4. Mimari Tasarım

Ayrıntı: **[docs/architecture.md](docs/architecture.md)** · Neden bu mimari: **[docs/mimari-secimi.md](docs/mimari-secimi.md)** · Kararlar: **[docs/adr/](docs/adr/)**

**Mimari: Katmanlı mimari + port/adapter (Clean Architecture'ın bağımlılık kuralı), modüler monolit.**

```mermaid
flowchart LR
    U[Kullanıcı<br/>Tarayıcı] --> FE[Frontend<br/>React + BlockNote]
    FE -- REST/JSON --> API[Backend API<br/>FastAPI]
    API --> PG[(PostgreSQL<br/>kullanıcı, sayfa)]
    W[İndeksleme döngüsü<br/>arka plan] --> PG
    W --> Q[(Qdrant<br/>vektörler)]
    W --> EMB[Embedding API]
    API --> Q
    API --> EMB
    API --> LLM[Dil modeli API<br/>Claude / GPT / Gemini]
```

```
api ──► application ──► domain
             ▲
infrastructure (PostgreSQL, Qdrant, yapay zeka API'leri, güvenlik, indeksleme)
```

**Neden?** 3 kişilik ekip ve ~4 haftalık süre için Richards & Ford karşılaştırmasında **basitlik ve maliyette** en iyi seçenek katmanlı yapıdır; mikroservis veya event-driven bir yapı bu ölçekte "gereksiz karmaşıklık borcu" olurdu (ders Bölüm 7–8). Katmanlı yapının zayıf yanı olan test edilebilirliği **port/adapter arayüzleriyle** güçlendiriyoruz; bu, hocanın ProjectRouter örneğindeki yapının aynısıdır. Katman kuralları **import-linter** ile CI'da otomatik denetlenir. 8 mimari stil ve 6 kod organizasyonu yaklaşımının karşılaştırması [mimari-secimi.md](docs/mimari-secimi.md)'de.

**Neden başka bir mimari değil?** Karar iki seviyede verildi. Ayrıntılı karşılaştırma ve puanlama [mimari-secimi.md](docs/mimari-secimi.md)'de.

| Seviye | Alternatif | Neden seçilmedi |
| --- | --- | --- |
| Sistem stili | Mikroservis | Ayrı dağıtılan servisler, servisler arası ağ çağrıları ve ortak kimlik doğrulama 4 haftalık bir ödevde kazanç getirmeden karmaşıklık ekler (ders Bölüm 8: "gereksiz karmaşıklık borcu") |
| Sistem stili | Service-based | En ciddi alternatifti. Ama 2–3 ayrı servis tek bir ekibe ek dağıtım ve haberleşme yükü getirir |
| Sistem stili | Event-driven | Tek asenkron işimiz indeksleme. Onun için mesaj kuyruğu yerine veritabanındaki sürüm işareti yeterli ([ADR-005](docs/adr/ADR-005-surum-isaretli-indeksleme.md)) |
| Kod yapısı | Klasik N-katman (port'suz) | Uygulama katmanı somut veritabanına ve yapay zeka SDK'larına bağlanırdı. Testte dil modelini ve Qdrant'ı taklit etmek zorlaşırdı |
| Kod yapısı | Tam Clean Architecture | Her kullanım durumu için ayrı sınıflar ve presenter'lar. Özellik başına çok dosya, yapay zeka ajanları için de çok kalıp kod |
| Kod yapısı | Tam Hexagonal | Fikri zaten kullanıyoruz (dış servisler port'ların arkasında). Terminolojisi ağır. Çekirdeğin içini kendiliğinden katmanlara ayırmaz; domain ve application ayrımını biz ekledik |
| Kod yapısı | Vertical slice | Katman sınırı olmadığı için mimari uyumu göstermek zorlaşır, ajanlarla kod tekrarı riski artar |

Ekip puanlamasında (7 ölçüt, 35 üzerinden) seçilen yapı 33 aldı. En yakın alternatif klasik N-katman 27, tam Hexagonal 26 aldı.

## 5. Teknolojiler

| Alan | Teknoloji | Neden (ADR) |
| --- | --- | --- |
| Backend | Python 3.12, FastAPI | [ADR-002](docs/adr/ADR-002-python-fastapi.md) |
| İlişkisel veritabanı | PostgreSQL (sayfa içeriği JSONB) | [ADR-003](docs/adr/ADR-003-postgresql.md) |
| Veri erişimi | SQLAlchemy 2.x Core + Alembic | [ADR-003](docs/adr/ADR-003-postgresql.md) |
| Vektör veritabanı | Qdrant | [ADR-004](docs/adr/ADR-004-qdrant.md) |
| İndeksleme | Sürüm işaretli arka plan döngüsü | [ADR-005](docs/adr/ADR-005-surum-isaretli-indeksleme.md) |
| Yapay zeka | Bulut dil modeli (Claude / GPT / Gemini) + embedding API; fake mod | [ADR-006](docs/adr/ADR-006-llm-saglayici.md) |
| Frontend | React + TypeScript + Vite, BlockNote | [ADR-007](docs/adr/ADR-007-frontend-blocknote.md) |
| Kimlik doğrulama | JWT (httpOnly çerez) + Argon2id | [ADR-008](docs/adr/ADR-008-kimlik-dogrulama.md) |
| Parçalama | Başlık farkındalıklı chunking | [ADR-009](docs/adr/ADR-009-chunking.md) |
| Test ve kalite | pytest, Testcontainers, Vitest, ruff, mypy, import-linter, SonarQube Cloud | [ADR-010](docs/adr/ADR-010-test-ve-kalite.md) |
| Altyapı | Docker Compose, GitHub Actions | — |

## 6. Veritabanı

Ders şartı: *en az bir veritabanı.* Kovan **iki** veritabanı kullanır:

| Veritabanı | Ne tutar |
| --- | --- |
| **PostgreSQL** | `users`, `pages` (içerik JSONB; `@` bağlantıları içeriğin içinde; indeks durumu). Şema Alembic migration'larıyla (`backend/migrations/`) kurulur, entegrasyon testleri gerçek PostgreSQL ile çalışır |
| **Qdrant** | Sayfa parçalarının vektörleri + `owner_id`, `page_id`, başlık yolu gibi meta veriler |

Şema ve kurallar: [docs/domain-design.md](docs/domain-design.md)

## 7. Kullanılan Yapay Zeka Araçları

Ders şartı: *"Kullanım şekli proje dokümantasyonunda açıkça belirtilmelidir."* Kovan'da yapay zeka **iki şekilde** kullanılır.

### 7.1 Ürünün içinde (entegrasyon)

| Bileşen | Kullanım |
| --- | --- |
| Embedding API (OpenAI `text-embedding-3-small`; seçim gerekçesi [ADR-006](docs/adr/ADR-006-llm-saglayici.md)) | Sayfa parçalarını ve kullanıcı sorusunu vektöre çevirir |
| Qdrant | Kosinüs benzerliği ile anlamsal arama (ders Bölüm 9–10) |
| Dil modeli API (OpenAI `gpt-6-luna`; Claude ve Gemini `.env` ile seçilebilir) | Getirilen parçalardan **kaynaklı** cevap üretir (RAG) |

- **Fake mod:** API anahtarı olmadan uygulama ve testler sahte (deterministik) yapay zeka ile çalışır. Güçlü bilgisayar veya yerel model gerekmez.
- **Gizlilik:** Gerçek modda soru ve ilgili not parçaları seçilen bulut sağlayıcıya gönderilir. Demo ve değerlendirme verileri kurgusaldır; yalnızca bir sayfada ekip üyelerinin adları ve rolleri geçer (bu bilgiler README'de de açık).
- Seçim gerekçeleri, fiyatlar ve ölçüm: [ADR-006](docs/adr/ADR-006-llm-saglayici.md). Tahmini maliyet: "Sayfalarına Sor"da soru başına ~$0.0006; değerlendirme setinin tamamını embedding'e çevirmek $0.001'in altında.

### 7.2 Geliştirme sürecinde (araç olarak)

| Araç | Kullanım |
| --- | --- |
| Claude Code | Doküman taslakları, kod ve test üretimi, refactoring, review desteği (Semih, Özlem) |
| Claude (claude.ai) | Kod ve test taslakları ve review'lara hazırlık, sohbet üzerinden (Umut); kodu VS Code'da kendisi de düzenledi |
| Codex | Semih'in açtığı PR'ları GitHub'da otomatik inceleyen bot (entegrasyon Semih'in hesabına bağlı) ve yerel `codex review`. Farklı bir sağlayıcının modeli olduğu için Claude'un gözden kaçırdıklarını yakalıyor. Umut'un ve Özlem'in PR'ları ekip review'larıyla incelendi |
| `AGENTS.md` / `CLAUDE.md` | Ajanların uyması gereken mimari, kod ve test kuralları |

**Agentic Engineering yaklaşımı:** Yapay zekanın ürettiği her çıktı, commit'i atan kişi tarafından okunur, test edilir ve gerekirse düzeltilir. Önemli prompt'lar, yapay zekanın hataları ve düzeltmelerimiz **[docs/ai-log/](docs/ai-log/README.md)** klasöründedir (her üyenin ayrı dosyası var).

**Yapay zekanın hataları nasıl yakalandı?** Yapay zekanın yazdığı kod çoğu zaman çalışıyordu ama bazen güvensiz ya da eksikti. Bunları dört kontrol katmanı yakaladı: otomatik testler, SonarQube Cloud, Codex review'u ve ekip review'u. Birkaç örnek (tamamı § 11'de ve ai-log'da):

| Yapay zekanın hatası | Nasıl yakalandı | Nerede |
| --- | --- | --- |
| CI'daki paket kurulumu, paketlerin kurulum betiklerini çalıştırabiliyordu | SonarQube Cloud, güvenlik derecesi C | PR #1 |
| Sohbet adresi boşken API anahtarı ve sorular ortamdaki başka bir adrese gidebiliyordu | Codex review'u | PR #20 |
| Atıf temizleyen düzenli ifade 50.000 boşlukta 6 saniye sürüyordu | SonarQube Cloud | PR #63 |
| Giriş ekranı kullanıcıyı başka bir siteye yönlendirebiliyordu (açık yönlendirme) | Ekip review'u | PR #66 |
| Sohbet modeli olarak teslimden önce kapatılacak bir model önerildi | Sağlayıcının resmî sayfasıyla kontrol | PR #64 |
| Ölçüm betiği, modelin cevap üretemediği durumu da doğru "bulamadım" sayıyordu | Codex review'u, testle sabitlendi | PR #88 |

**Çalışma düzeni ve ai-log tarihleri:** İlk haftada (16–22 Kasım) belgeler ve bazı modüllerin ilk taslakları yapay zekayla birlikte hazırlandı. Bu taslaklar repoya toplu hâlde konmadı: Her biri planlandığı sprintte gözden geçirildi, testleri tamamlandı ve küçük PR'lar hâlinde review'dan geçerek merge edildi. ai-log'daki kayıt tarihi işin commit edildiği gündür. Taslağı daha önce hazırlanan işlerin bazı kayıtlarında taslağın tarihi ayrıca belirtilmiştir (ör. "Sayfalarına Sor" backend'i, #49).

## 8. Kurulum ve Çalıştırma

> Backend, `docker compose` (PostgreSQL + Qdrant), Alembic ve frontend (Vite + React) hazır; aşağıdaki adımların hepsi çalışır. İlk açılışta `http://localhost:5173/kayit` ekranından hesap oluşturulur.

**Gereksinimler:** Python 3.12 + [uv](https://docs.astral.sh/uv/) (backend) · Docker (PostgreSQL ve Qdrant `docker compose` ile çalışır; entegrasyon testleri de Docker kullanır) · Node.js 22 LTS (frontend). Yerel yapay zeka modeli **gerekmez**.

```bash
git clone https://github.com/semihbekdas/sari-takim-kovan.git
cd sari-takim-kovan
cp .env.example .env                 # varsayılan: fake yapay zeka modu (anahtarsız)
# .env içindeki JWT_SECRET'ı doldurun (boşsa backend açılmaz):
#   uv run --no-project python -c "import secrets; print(secrets.token_urlsafe(32))"
docker compose up -d --wait          # PostgreSQL + Qdrant; ikisi de hazır olunca biter (durum: docker compose ps)

cd backend
uv sync                              # Python 3.12 yoksa uv kendisi indirir
uv run alembic upgrade head          # tabloları oluşturur/günceller
uv run uvicorn kovan.main:create_app --factory --reload
# API: http://localhost:8000/api/v1/health · Swagger: http://localhost:8000/api/docs
# /api/v1/health/ready: PostgreSQL ve Qdrant çalışıyorsa 200, biri ulaşılamazsa 503

# İkinci bir terminalde, repo kökünden:
cd frontend
npm install
npm run dev                          # http://localhost:5173 (/api istekleri backend'e yönlenir)
```

Uygulamayı dolu bir hesapla denemek için `eval/seed_demo.py` 15 kurgusal sayfayı yükler; komut ve örnek sorular [eval/README.md](eval/README.md#demo-hesabı) içinde. Bu örnek sorular gerçek model ister: Varsayılan `fake` modda arama anlama değil kelime eşleşmesine bakar ("araba bakımı" araması boş döner, çünkü sayfada "otomobil" yazıyor) ve "Sayfalarına Sor" ilgili bir bölüm bulursa hep aynı sabit cevabı verir, bulamazsa "bulamadım" der. Fake modda sonuç veren aramalar: "eviren yükselteçte kazanç nasıl bulunur" (Op-Amp sayfası) ve "gezi planı" (Kapadokya Gezi Planı).

Gerçek yapay zeka için `.env` içinde `CHAT_PROVIDER`, `EMBEDDING_PROVIDER`, model adları ve API anahtarları doldurulur ([architecture.md § 8](docs/architecture.md#8-yapılandırma)). **`.env` asla commit'lenmez.**

**Kayıt ya da giriş çalışmazsa** ekrandaki mesaja göre:

| Mesaj | Neden | Çözüm |
| --- | --- | --- |
| "Sunucuya ulaşılamadı." | Backend çalışmıyor ya da henüz açılmadı (ilk açılış 10–15 saniye sürebilir) | Backend terminaline bakın. `JWT_SECRET` hatası varsa `.env`'de doldurup yeniden başlatın. Backend çalışıyorsa PostgreSQL kapalı olabilir: `docker compose ps` |
| "Beklenmeyen bir hata oluştu." | PostgreSQL çalışmıyor ya da tablolar oluşturulmamış | `docker compose up -d --wait`, sonra `backend/` içinde `uv run alembic upgrade head` |

Windows'ta frontend terminalinde `ECONNRESET` görünürse `main`'in güncel olduğundan emin olup `npm run dev`'i yeniden başlatın. Sürerse backend'i `uv run uvicorn kovan.main:create_app --factory --http h11 --timeout-keep-alive 30` ile açın.

`docker compose up` "port is already allocated" ya da "address already in use" hatası verirse 5432 (PostgreSQL) veya 6333 (Qdrant) portunu bilgisayarda başka bir program kullanıyordur (ör. ayrıca kurulmuş bir PostgreSQL). O programı durdurun ya da portu değiştirin: `docker-compose.yml`'de `"127.0.0.1:5432:5432"` satırı ör. `"127.0.0.1:5433:5432"` olur, `.env`'deki `DATABASE_URL`'de de `localhost:5432` yerine `localhost:5433` yazılır; ikisi birlikte değişmelidir.

Veritabanlarını durdurmak için repo kökünde `docker compose down` (veriler kalır). `docker compose down -v` veritabanını ve indeksi de siler.

## 9. Testler

Strateji: **[docs/test-strategy.md](docs/test-strategy.md)** · Hikayeler ve kabul kriterleri: **[docs/user-stories.md](docs/user-stories.md)**

| Tür | Araç | Kapsam |
| --- | --- | --- |
| Birim | pytest, Vitest | Domain kuralları, servisler, chunking, prompt oluşturma, UI mantığı |
| Entegrasyon | pytest + Testcontainers | PostgreSQL repository'leri, Qdrant adaptörü, indeksleme döngüsü |
| Kabul | pytest (API senaryoları) | Her Must kabul kriteri (AC) en az bir teste bağlı |
| Uçtan uca *(Could, yapılmadı)* | Playwright | Planlanmıştı; süre Must kriterlerin testlerine ayrıldı |
| RAG değerlendirme | Kendi değerlendirme setimiz | Hit@5 (doğru sayfa ilk 5 sonuçta mı), MRR (doğru sayfanın sırasının tersinin ortalaması: 1. sıra = 1, 2. sıra = 0,5; 0 ile 1 arası) |

```bash
cd backend
uv run pytest --cov                    # testler + kapsam (Docker kapalıysa entegrasyon testleri atlanır, CI'da zorunlu)
uv run ruff check . ../eval              # lint (CI gibi eval/ dahil)
uv run ruff format --check . ../eval     # biçim
uv run mypy                            # tip kontrolü (strict)
uv run lint-imports                    # mimari katman kuralları

cd ../frontend
npm test                               # Vitest
npm run test:coverage                  # Vitest + kapsam raporu (frontend/coverage/)
npm run lint                           # eslint + prettier
npm run typecheck                      # tsc --noEmit (strict)
```

**RAG değerlendirmesi** (son ölçüm 10 Aralık 2026, kod dondurmadan önce, gerçek modellerle; 15 kurgusal sayfa, 21 soru; ilk ölçüm 30 Kasım – 1 Aralık'ta, sonuçlar aynı). Betikler: [`eval/compare_embeddings.py`](eval/compare_embeddings.py) ve [`eval/check_chat.py`](eval/check_chat.py), komutlar [eval/README.md](eval/README.md)'de, ayrıntı [ADR-006](docs/adr/ADR-006-llm-saglayici.md):

| Ölçüt | Sonuç |
| --- | --- |
| Hit@1 / Hit@5 / MRR (`text-embedding-3-small`) | **1,00 / 1,00 / 1,00** (hedef Hit@5 ≥ 0,8) |
| "Sayfalarına Sor" (`gpt-6-luna`): doğru kaynaklı cevap | 18 / 18 |
| "Sayfalarına Sor": notlarda olmayan soruda "bulamadım" | 3 / 3 |
| Prompt injection: içerikteki talimat uygulanmadı | 3 / 3 |

**Test sayıları** (`main`, teslim öncesi son kontrol, 25 Aralık 2026, CI):

| | Sonuç | Not |
| --- | --- | --- |
| Backend testleri (pytest: birim, entegrasyon, kabul) | **441** geçti | Entegrasyon testleri gerçek PostgreSQL ile çalışır (Testcontainers). Qdrant adaptörü bir testte gerçek Qdrant sunucusuyla, diğerlerinde bellek içi Qdrant ile sınanır. Sayfa API'sinin kabul testleri ayrıca bellek içi depoyla da çalışır. Docker yoksa gerçek PostgreSQL ya da Qdrant gerektiren 72 test (41 entegrasyon, 31 kabul) atlanır, kalan 369 test geçer |
| Frontend testleri (Vitest) | **196** geçti (23 dosya) | |
| Kapsam (backend + frontend + `eval/`) | **%98,7** (satır %99,3, dal %96,1) | SonarQube Cloud. Uygulama kodunun hiçbir dosyası kapsam dışı değil; `eval/` betikleri de 25 Aralık'tan beri ölçülüyor. Migration'lar analize girmez, nedeni `sonar-project.properties`'te (ADR-010, Durum) |
| Frontend kapsamı | **%100** satır, **%96,6** dal | Vitest; CI'da eşik satır %95, dal %90 |
| Kabul kriteri ↔ test eşlemesi | [test-strategy.md § 5](docs/test-strategy.md#5-ac-izlenebilirlik-matrisi) | Her Must kabul kriterinin karşısında gerçek test adları |

## 10. Kod Kalitesi ve Güvenlik

- **SonarQube Cloud:** Her PR'da CI'dan analiz edilir ([proje sayfası](https://sonarcloud.io/summary/new_code?id=semihbekdas_sari-takim-kovan)). Hedef güvenilirlik, güvenlik ve bakım kolaylığında **A**. Son durum (25 Aralık 2026, `main`): üçü de **A**; açık hata, güvenlik açığı, kod kokusu ve güvenlik hotspot'u 0; kapsam %98,7 (backend, frontend ve `eval/` birlikte); tekrar eden satır %0. Güncel değerler rozetlerde:

  [![Güvenilirlik](https://sonarcloud.io/api/project_badges/measure?project=semihbekdas_sari-takim-kovan&metric=reliability_rating)](https://sonarcloud.io/summary/overall?id=semihbekdas_sari-takim-kovan) [![Güvenlik](https://sonarcloud.io/api/project_badges/measure?project=semihbekdas_sari-takim-kovan&metric=security_rating)](https://sonarcloud.io/summary/overall?id=semihbekdas_sari-takim-kovan) [![Bakım kolaylığı](https://sonarcloud.io/api/project_badges/measure?project=semihbekdas_sari-takim-kovan&metric=sqale_rating)](https://sonarcloud.io/summary/overall?id=semihbekdas_sari-takim-kovan) [![Kapsam](https://sonarcloud.io/api/project_badges/measure?project=semihbekdas_sari-takim-kovan&metric=coverage)](https://sonarcloud.io/summary/overall?id=semihbekdas_sari-takim-kovan) [![Tekrar](https://sonarcloud.io/api/project_badges/measure?project=semihbekdas_sari-takim-kovan&metric=duplicated_lines_density)](https://sonarcloud.io/summary/overall?id=semihbekdas_sari-takim-kovan)
- **CI (GitHub Actions):** Her PR'da lint, biçim, tip kontrolü, mimari kurallar, testler, kapsam ve frontend'in üretim build'i ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)).
- **ruff, mypy** (backend) ve **eslint, prettier, tsc, Vitest** (frontend): CI'da zorunlu.
- **import-linter:** Mimari katman kuralları CI'da zorunlu.
- **Güvenlik önlemleri:** Argon2id şifre hash, httpOnly çerez, her sorguda `owner_id` filtresi, parametreli SQL, kullanıcı içeriğinin HTML olarak basılmaması, prompt injection'a karşı içeriğin modele "veri" olarak verilmesi, API anahtarlarının yalnızca `.env`'de tutulması ve GitHub push protection. Tehdit modeli: [architecture.md § 9](docs/architecture.md#9-güvenlik).

**Güvenlik gözden geçirmesi (2 Aralık 2026, #55):** [architecture.md § 9](docs/architecture.md#9-güvenlik)'daki tehdit modeli kodla tek tek karşılaştırıldı.

| Madde | Kontrol | Sonuç |
| --- | --- | --- |
| Başka kullanıcının verisi (IDOR) | Kullanıcı isteğiyle çalışan bütün sorgular (`page_repository`, `live_pages`) `owner_id` ile. İndeksleme döngüsü bekleyen sayfaları tasarım gereği bütün kullanıcılar için okur, ama sonucu yalnızca o sayfanın sahibine yazar (`pending_pages`, işaretlemeler `id` ve `owner_id` ile); alt sayfa açılırken üst sayfanın sahibi kontrol ediliyor; Qdrant araması `owner_id` filtreli | ✅ |
| Oturum çerezi | `HttpOnly`, `SameSite=Strict`; `Secure` üretimde `SESSION_COOKIE_SECURE` ile | ✅ |
| XSS | Frontend'de `dangerouslySetInnerHTML` / `innerHTML` yok; bağlantılar backend'de yalnızca http/https (R-06) | ✅ "Sayfalarına Sor" ekranı da cevabı düz metin olarak basıyor; kaynak bağlantıları yalnızca uygulama içindeki `/pages/<id>` adresine gidiyor |
| SQL injection | Bütün sorgular SQLAlchemy Core ile parametreli; elle yazılmış tek SQL sabit `SELECT 1` | ✅ |
| Girilen değerin (ör. şifre) sızması | 422 yanıtları girilen değeri geri yazmıyor; hata loglarında yalnızca kod ve mesaj var | ✅ |
| Gizli anahtarlar | `.env` `.gitignore`'da, `.env.example`'da değer yok, CI fake modda. **Bulgu:** Ayarlarda geçersiz bir değer görülünce açılıştaki hata mesajı değerin kendisini yazıyordu; yanlış satıra yazılmış bir API anahtarı terminale ve loglara düşebilirdi | 🔧 Düzeltildi: `hide_input_in_errors=True` + birim testi |
| SonarQube Cloud (`main`, 25 Aralık) | Güvenlik, güvenilirlik, bakım kolaylığı: 0 açık bulgu, üçü de **A**; güvenlik hotspot'u 0; kapsam %98,7 | ✅ |
| GitHub güvenlik uyarıları (24 Aralık) | Dependabot: 0 açık, 1 düzeltildi (PR #77); secret scanning: 0; kod taraması (`main`): 0 açık | ✅ |
| Kaba kuvvet girişi | Deneme sınırı (rate limit) yok | ⚠️ Bilinen risk: Should'du (F-04, AC-02.5), yapılmadı; tehdit modelinde yazılı |

## 11. Karşılaşılan Zorluklar ve Çözümler

> Kaynak: [docs/ai-log/](docs/ai-log/README.md) ve sprint değerlendirmeleri.

| # | Zorluk | Çözüm | İlgili |
| --- | --- | --- | --- |
| 1 | PostgreSQL ile Qdrant arasında tutarlılık: Sayfa silinince vektörü kalabiliyor, her otomatik kayıtta embedding çağırmak pahalı | Sürüm işaretli indeksleme: düzenleme bitince tek seferlik, yeniden denemeli ve idempotent işleme; aramada PostgreSQL doğrulaması | ADR-005 |
| 2 | Claude'un embedding modeli yok | Sohbet ve embedding sağlayıcıları ayrı port'lar; embedding için ayrı sağlayıcı | ADR-006 |
| 3 | İlk doküman taslağı aşırı mühendislik içeriyordu (ayrı iş tablosu, ORM eşlemesi vb.) | Gözden geçirmede sadeleştirildi; gerekçeler ADR'lerde | ai-log |
| 4 | İlk SonarQube analizinde güvenlik derecesi **C** çıktı: CI'daki bağımlılık kurulumu paketlerin kurulum betiklerini çalıştırabiliyor ve kilitli sürümlerden sapabiliyordu | Kurulum `--locked --no-build`, komutlar `--frozen --no-sync` yapıldı; kalite kapısı **A** ile geçti | PR #1 |
| 5 | SonarQube Cloud'un yeni analiz düzeni `sonar.sources` ayarını yok sayıp bütün repoyu taradı; kapsamı henüz ölçülmeyen frontend dosyaları ve Alembic betikleri "test edilmemiş yeni kod" sayıldı, #23 ve #24'te kalite kapısı düştü | Analiz kapsamı `sonar.exclusions` ile düzeltildi; frontend o tarihte kapsam dışı bırakıldı (11 Aralık'tan beri o da ölçülüyor, #98) | PR #25, ADR-010 |
| 6 | Yapay zekanın yazdığı, çalışan ama hatalı kod: Sohbet adresi boşken SDK'lar ortamdaki `OPENAI_BASE_URL`'yi kullanıyordu (anahtar ve sorular başka bir adrese gidebilirdi); indeksleme işaretleri sayfayı `owner_id` olmadan buluyordu | Codex'in otomatik review'u ve ekip review'ları yakaladı; düzeltmeler testlerle sabitlendi | PR #20, #42, ai-log |
| 7 | Python'da `True == 1` olduğu için içerik doğrulamada `level: true` geçerli başlık seviyesi sayılıyordu | Değerin tipi kontrol edildi (`bool` ayrı tutuldu), testlerle sabitlendi | PR #35, ai-log |
| 8 | Aynı dosyaya yazan ve birbirinin üstüne kurulu dallar: Ortak ai-log dosyası her PR'da çakışıyordu; sıralı PR'larda üstteki PR, alttaki merge edilmeden `main`'e alınamıyordu | ai-log kişi başına ayrıldı; sıralı PR'larda alttaki merge edilince üsttekinin hedefi `main`'e çevrilip sırayla merge edildi | PR #26, #57–#60 |
| 9 | Giriş ekranındaki dönüş adresi kontrolü `/\kotu.com` gibi adresleri geçiriyordu: Tarayıcı ters eğik çizgiyi `/` saydığı için kullanıcı girişten sonra başka bir siteye gönderilebilirdi (açık yönlendirme). Yapay zekanın yazdığı kontrol testleri geçiyordu; açığı Semih'in review'u buldu | Dönüş adresi tarayıcının yaptığı gibi çözülüyor, yalnızca uygulamanın kendi adreslerine izin veriliyor; testlerle sabitlendi | PR #66, ADR-008, ai-log |
| 10 | Aramada sayfanın eski sürümünün parçaları kalabiliyordu: Parça getirme Qdrant sonuçlarında yalnızca sayfanın silinip silinmediğine bakıyordu. İndeksleme başarısız olursa kullanıcının sildiği bir satır aramada görünüp sohbette modele gidebiliyordu | Parçanın sayfa sürümü PostgreSQL'deki güncel sürümle karşılaştırılıyor, tutmayan parça eleniyor. Bedeli: Düzenlenen sayfa yeniden indekslenene kadar (~10–30 sn) aramada çıkmıyor | PR #76, ADR-005, AC-10.3 |
| 11 | "Sayfalarına Sor"da atıf temizleyen düzenli ifade uzun boşluk dizilerinde geri izlemeye (backtracking) düşüyordu: 50.000 boşluklu bir cevap 6 saniye sürüyordu. SonarCloud yakaladı | Boşluk ifadeden çıkarılıp kodda siliniyor; aynı girdi milisaniyenin altında, bunu ölçen bir test var | PR #63, ai-log |
| 12 | Claude'un sohbet modeli için önerip denediği `gpt-5-mini`'nin, sağlayıcının resmî sayfasına göre 11 Aralık 2026'da, yani teslimden önce kapatılacağı anlaşıldı | Model `gpt-6-luna` yapıldı; aynı 21 soruda yeniden ölçüldü | PR #64, ADR-006 |
| 13 | Sonar'ın frontend testlerini test dosyası sayması için eklenen `sonar.test.inclusions` ayarı etkisizdi. PR analizinde yalnızca değişen dosyalar göründüğü için bu ancak `main`'deki analizde (tarayıcı logundaki "etkisi yok" uyarısıyla) anlaşıldı | Etkisiz ayar kaldırıldı, açıklama gerçek duruma göre yazıldı. Frontend o tarihte kapsam dışı olduğu için kalite kapısı etkilenmedi; 11 Aralık'tan beri test dosyaları kapsam hesabından ayrıca çıkarılıyor (#98) | PR #73, #78, ai-log |
| 14 | Dependabot'un ilk güvenlik PR'ı (#77) merge edilemedi: Dependabot PR'larına normal secret'lar verilmediği için CI'da Sonar adımı atlanıyor, dal korumasındaki zorunlu Sonar kontrolü hiç gelmiyordu | Sonar token'ı Dependabot secret'ı olarak da tanımlandı ve CI'daki istisna kaldırıldı; Dependabot PR'ları da dal korumasını atlamadan aynı kontrollerden geçiyor | PR #78 |
| 15 | Yapay zeka aynı klasörde yalnızca büyük/küçük harfle ayrılan iki dosya oluşturdu (`PageTree.tsx` bileşeni ve `pageTree.ts` yardımcısı). Linux'ta çalışan CI'da sorun yoktu; Windows dosya adlarında büyük/küçük harf ayırmadığı için iki dosyayı aynı saydı ve testler geliştiricinin bilgisayarında 7 hatayla düştü | Yardımcı dosya `groupPages.ts` olarak yeniden adlandırıldı; testler Windows'ta da geçti | PR #46, ai-log |
| 16 | Hoca projeyi kendi değerlendirme aracında Docker olmadan çalıştırınca 57 entegrasyon testi hata verdi ve bu testlerin sınadığı kod kapsam dışında kaldı: CI'da %99,1 olan backend kapsamı Docker olmadan %93 çıktı. Sayfa servisi ve sayfa API'si yalnızca gerçek PostgreSQL ile sınanıyordu (%47 ve %69) | Sayfa API'sinin kabul testleri iki depoyla çalışıyor (gerçek PostgreSQL ve bellek içi depo); Docker olmayan ortamda entegrasyon testleri hata yerine atlanıyor, bizim CI'da zorunlu. Kapsam için dosya hariç tutulmadı. Frontend kapsamı da ölçülmeye başlandı ve Sonar'a gidiyor | PR #98, ai-log |
| 17 | Belgelerin ilk sürümleri planlama aşamasında yapay zekayla yazılmıştı ve planlanan her şeyi "olacakmış" gibi anlatıyordu; yapılmayan uç noktalar (8 uç nokta, 429, `mode=keyword`, `session_id`) kod dondurmaya kadar belgelerde duruyordu | Tasarım belgelerinden çıkarılıp `api-contract.md`'nin sonunda tek bir "Yapılmayanlar" tablosunda toplandı; ihtiyaç belgelerinde (OZELLIKLER, user-stories) silinmeyip "yapılmadı" diye işaretlendi. Kodda hep boş dönen `session_id` alanı da kaldırıldı | PR #96, ai-log |
| 18 | ai-log kişi başına ayrıldıktan sonra da (8. satır) aynı kişinin aynı anda açık birden çok PR'ı kendi dosyasının sonuna yazdığı için PR'lar birbiriyle çakıştı: 11 Aralık'ta paralel dört PR'da `main` dala alınırken en az beş kez `docs/ai-log/semih.md`'de çakışma çıktı | Çakışmalar dala `main` alınarak elle çözüldü. Sprint 5'te aynı kişinin paralel PR'larında ai-log kayıtları, kod PR'ları merge edildikten sonra ayrı bir PR'da toplandı | PR #95–#98, #116 |
| 19 | Sprint 5'teki elle deneme ve ikinci incelemede bulunan hataların bir kısmı, bir önceki hafta yapılan düzeltmelerin kendisinden çıktı: yapıştırmayı sınırlayan kural bağlantı penceresinde çalışmıyordu, "veri varsa sayfayı göster" kuralı silinmiş sayfayı da açıyordu, bir testin süreyi yanlış kurgulaması yüzünden çift tıklama hatası tarayıcıda sürüyordu. Testler yeşildi; hataları tarayıcıda elle deneme ve ikinci inceleme buldu (bağlantı penceresindeki açığı ikinci incelemede kodu okurken Semih buldu) | Her bulgu önce onu yakalayan kırmızı testle düzeltildi ve testin düzeltme geri alınınca kırmızı olduğu denendi. Düzeltmeler küçük PR'lara bölündü, sonra tarayıcıda yeniden denendi | #102, PR #126–#131, ai-log |
| 20 | Bellek içi depoyla geçen testler, gerçek PostgreSQL'in saklayamadığı karakterleri yakalamıyordu: Başlıkta, içerikte, kayıtta ya da girişte NUL karakteri (`\x00`) veya tek başına bir surrogate (`\ud800`) gönderilince sunucu 422 yerine 500 veriyordu. İlk düzeltmede şifre ve blok türü adı yolları kaçtı; onları ikinci incelemede Semih buldu | Saklanamayan karakterler istek veritabanına gitmeden denetleniyor; istek 422 (`TITLE_INVALID`, `CONTENT_INVALID`) ya da girişte genel 401 alıyor. Her yol için önce gerçek PostgreSQL'li testte kırmızı yanan bir test yazıldı | #103, PR #119, #124, ai-log |
| 21 | SonarQube Cloud'da 0 sorun ve %98,9 kapsam görünürken hocanın kendi SonarQube'u yeni kodda dört bakım sorunu ve %73,6 kapsam gösterdi. `eval/` klasörünü analizden biz çıkarmıştık; demo betiğindeki fazla iç içe bir fonksiyon (S3776) ve testsiz satırlar bizim panelimizde görünmüyordu. `role="status"` yerine `<output>` isteyen kural (S6819) da bizde bulgu vermiyordu | Fonksiyon ikiye bölündü, betiklere testler yazıldı, `eval/` hem kapsam ölçümüne hem Sonar analizine alındı, durum mesajları `<output>` oldu. Yalnızca test eklemek yetmezdi: kapsam raporu `eval/`'i ölçmediği için satırlar yine testsiz sayılırdı | PR #141, ADR-010, ai-log |

## 12. Ders Kriterlerinin Karşılanması

Ders rehberindeki her değerlendirme kriteri ve projedeki karşılığı:

| Kriter (ders rehberi) | Projede nasıl karşılanıyor | Kanıt |
| --- | --- | --- |
| **Takım:** yakın ağırlıkta katkı | 3 dengeli dikey iş paketi, herkes kendi modülünün sahibi, haftalık `git shortlog` kontrolü | [PLAN.md](docs/PLAN.md), [katkı grafiği](https://github.com/semihbekdas/sari-takim-kovan/graphs/contributors) |
| **Dil Modeli:** en az bir yapay zeka aracı, kullanımı belgelenmiş | Ürün içinde embedding + RAG; geliştirmede Claude Code, claude.ai ve Codex | [§ 7](#7-kullanılan-yapay-zeka-araçları), [ai-log](docs/ai-log/README.md) |
| **Geliştirme Süreci:** GitHub, gerçekçi commit geçmişi, anlamlı mesajlar, ≥ 3 PR | Feature branch + PR + review, Conventional Commits, squash yok, haftalara yayılmış iş | [KURALLAR.md](KURALLAR.md), [commit geçmişi](https://github.com/semihbekdas/sari-takim-kovan/commits/main), [PR'lar](https://github.com/semihbekdas/sari-takim-kovan/pulls?q=is%3Apr+is%3Amerged) |
| **Teknik Borç:** A kalite, ölçüm aracı | SonarQube Cloud her PR'da | [§ 10](#10-kod-kalitesi-ve-güvenlik), [Sonar raporu](https://sonarcloud.io/summary/overall?id=semihbekdas_sari-takim-kovan) |
| **Güvenlik** | Kimlik doğrulama, yetkilendirme testleri, prompt injection önlemi, anahtar yönetimi | [§ 10](#10-kod-kalitesi-ve-güvenlik), [architecture.md § 9](docs/architecture.md#9-güvenlik) |
| **Mimari Uyum** | Araştırılarak seçilmiş ve belgelenmiş mimari + ADR'ler; import-linter ile otomatik denetim | [mimari-secimi.md](docs/mimari-secimi.md), [architecture.md](docs/architecture.md) |
| **Okunabilirlik** | Kod kuralları, ruff/eslint, düşük karmaşıklık, review | [KURALLAR.md](KURALLAR.md) § 4 |
| **Test Edilebilirlik:** birim + entegrasyon | Port/adapter, birim + entegrasyon + kabul testleri, AC ↔ test izlenebilirliği | [test-strategy.md](docs/test-strategy.md) |
| **Dokümantasyon:** mimari, AI araçları, zorluklar | Bu README + `docs/` | Bu dosya |
| **Veritabanı** | PostgreSQL + Qdrant | [§ 6](#6-veritabanı) |
| **Sunum:** ≤ 25 dk, koda hakimiyet | Ders hocası sunumun zorunlu olmadığını bildirdi; sunum yapılmadı. Koda hakimiyet dönüşümlü review'larda ve kişi başına ai-log'da görülebilir | [PLAN.md](docs/PLAN.md) |

## 13. Proje Yönetimi ve Ekip

- Plan, sprintler, iş paketleri, riskler, ilerleme: **[docs/PLAN.md](docs/PLAN.md)**
- Ekip çalışma kuralları: **[KURALLAR.md](KURALLAR.md)**
- Takım: **Sarı Takım** · Repo: `sari-takim-kovan`
- Toplantılar: hafta sonu · Kod dondurma: 13 Aralık · Teslim: 27 Aralık (25 Aralık'tan uzatıldı)

| Üye | İş paketi | Sorumluluk |
| --- | --- | --- |
| Umut | İP-A Sayfalar & Editör | docker-compose + frontend iskeleti; sayfa API'si, sayfa ağacı, editör, otomatik kaydetme, silme, `@` bağlantısı |
| Özlem | İP-B Kimlik, İçerik & Arama | Kayıt/giriş ve ekranları, içerik doğrulama, chunking, anlamsal arama uç noktası ve arama ekranı |
| Semih | İP-C Yapay Zeka | Backend iskeleti, CI + SonarQube Cloud; yapay zeka adaptörleri, Qdrant, indeksleme, parça getirme, "Sayfalarına Sor" |
| Herkes | Ortak | Değerlendirme seti ve embedding modelinin bu setle ölçülmesi, güvenlik gözden geçirmesi, README |

## 14. Doküman Haritası

| Doküman | İçerik |
| --- | --- |
| [OZELLIKLER.md](OZELLIKLER.md) | Uygulama özellikleri (MoSCoW), ekranlar, kararlar |
| [KURALLAR.md](KURALLAR.md) | Git, commit, PR, kod, test, doküman, yapay zeka ve güvenlik kuralları |
| [AGENTS.md](AGENTS.md) / [CLAUDE.md](CLAUDE.md) | Yapay zeka ajanları için proje talimatları |
| [docs/PLAN.md](docs/PLAN.md) | Sprint planı, iş paketleri, riskler, ilerleme |
| [docs/mimari-secimi.md](docs/mimari-secimi.md) | Mimari araştırması ve seçim gerekçesi |
| [docs/architecture.md](docs/architecture.md) | Mimari tasarım, akışlar, güvenlik, yapılandırma |
| [docs/domain-design.md](docs/domain-design.md) | Entity'ler, alanlar, domain kuralları (R-01 … R-13), şema |
| [docs/api-contract.md](docs/api-contract.md) | REST API sözleşmesi |
| [docs/user-stories.md](docs/user-stories.md) | Kullanıcı hikayeleri ve kabul kriterleri (AC) |
| [docs/test-strategy.md](docs/test-strategy.md) | Test stratejisi, izlenebilirlik matrisi, RAG değerlendirmesi |
| [docs/adr/](docs/adr/) | Mimari karar kayıtları (ADR-001 … ADR-010) |
| [docs/ai-log/](docs/ai-log/README.md) | Yapay zeka kullanım günlüğü (her üyenin ayrı dosyası) |
| [eval/README.md](eval/README.md) | RAG değerlendirme seti, ölçüm komutları ve demo hesabı |

---

*Ders materyali: [buraksenyurt/ai-based-development-lecture](https://github.com/buraksenyurt/ai-based-development-lecture)*
