# REST API Sözleşmesi

> Frontend ve backend'in paralel geliştirilebilmesi için ortak sözleşme. Kod yazılınca FastAPI'nin ürettiği OpenAPI (Swagger arayüzü: `/api/docs`) asıl kaynak olur; bu doküman onunla tutarlı tutulur.

## Genel kurallar

- Temel yol: **`/api/v1`**
- Gövdeler **JSON**, alan adları `snake_case`. İstisna: `content` içindeki BlockNote blokları kendi biçiminde (camelCase alanlarla) olduğu gibi saklanır.
- Kimlik doğrulama: `kovan_session` çerezi (`HttpOnly; SameSite=Strict; Path=/api`, prod'da `Secure`). Aksi belirtilmedikçe tüm uç noktalar oturum ister; yoksa **401**.
- RESTful: oluşturma `POST`, tam güncelleme `PUT`, silme `DELETE` (hocanın lesson01 API standardı).
- Listeleme uç noktaları **sayfalıdır**: `?limit=20&offset=0` (limit ≤ 100). Yanıt: `{ "items": [...], "total": 57, "limit": 20, "offset": 0 }`. İstisna: Boyutu üst sınırlı olan ağaç (≤ 1000) düz liste döner (`/pages/tree`).
- Başka kullanıcının kaynağı **404** döner (403 değil).
- Her yanıtta `X-Request-ID` başlığı vardır.

### Hata formatı

```json
{
  "error": {
    "code": "TITLE_TOO_LONG",
    "message": "Başlık en fazla 200 karakter olabilir.",
    "rule": "R-03",
    "request_id": "8f2c1a7e-..."
  }
}
```

- `rule` yalnızca bir domain kuralı (R-xx) ihlalinde doludur, aksi halde `null`.
- `VALIDATION_ERROR` yanıtında ek olarak hangi alanın hatalı olduğunu söyleyen `details` listesi bulunur: `[{"field": "body.email", "message": "Bu alan zorunludur."}]`. Mesajlar Türkçedir; girilen değer (ör. şifre) yanıta konmaz.
- **Doğrulama nerede?** API şeması tipleri, zorunlu alanları ve taşıma sınırlarını (ör. arama sorgusu 1–200, soru 1–1000 karakter, `limit` ≤ 100) denetler (`VALIDATION_ERROR`). Kural kodlu sınırlar (R-01 e-posta biçimi, R-02 şifre uzunluğu, R-03 başlık, R-06 içerik) şemada tekrarlanmaz; domain'de kontrol edilir ve `rule` alanıyla döner. Bu yanıtlarda `message` hatalı alanı adıyla söyler (ör. "Şifre en az 8 karakter olmalı.").
- Beklenmeyen hatalarda (500) iç ayrıntı istemciye gönderilmez; `request_id` ile loglarda aranır.

| HTTP | `code` örnekleri |
| --- | --- |
| 400 | `BAD_REQUEST` (gövde okunamadı, ör. UTF-8 değil) |
| 401 | `UNAUTHENTICATED`, `INVALID_CREDENTIALS` |
| 404 | `PAGE_NOT_FOUND` |
| 409 | `EMAIL_TAKEN`, `VERSION_CONFLICT` |
| 413 | `PAYLOAD_TOO_LARGE` (gövde 1 MB'tan büyük; sayfa içeriğinin kendi sınırı 512 KB, R-06) |
| 422 | `VALIDATION_ERROR`, `CONTENT_INVALID`, `TITLE_TOO_LONG`, `TITLE_INVALID` |
| 503 | `AI_SERVICE_UNAVAILABLE`, `VECTOR_STORE_UNAVAILABLE` |
| 500 | `INTERNAL_ERROR` (detay yok) |

---

## Kimlik — `/auth` 🟥

| Metot | Yol | Gövde | Başarılı | Hatalar | Hikaye |
| --- | --- | --- | --- | --- | --- |
| POST | `/auth/register` | `{email, password, display_name}` | **201** `User` | 409, 422 | US-01 |
| POST | `/auth/login` | `{email, password, remember_me?}` | **204** + `Set-Cookie` | 401, 422 | US-02 |
| POST | `/auth/logout` | — | **204** (çerez silinir) | — | US-02 |
| GET | `/auth/me` | — | **200** `User` | 401 | US-02 |

`User` = `{id, email, display_name, created_at}`; `password_hash` asla yok.

`remember_me` (varsayılan `true`): `false` ise çereze `Max-Age` yazılmaz, tarayıcı kapanınca silinir ("Beni hatırla" seçilmedi). Token her durumda 8 saat geçerlidir (ADR-008).

## Sayfalar — `/pages`

| Metot | Yol | Gövde / Sorgu | Başarılı | Hatalar | Öncelik / Hikaye |
| --- | --- | --- | --- | --- | --- |
| GET | `/pages/tree` | — | **200** `TreeNode[]` (silinmemiş sayfalar, en fazla 1000) | — | 🟥 US-05 |
| POST | `/pages` | `{title?, parent_id?, content?}` | **201** `Page` | 404 (parent), 422 | 🟥 US-03, US-05 |
| GET | `/pages/{id}` | — | **200** `Page` | 404 | 🟥 US-03 |
| PUT | `/pages/{id}` | `{title, content, version}` | **200** `Page` | 404, 409, 422 | 🟥 US-04 |
| DELETE | `/pages/{id}` | — | **204** (sayfa + alt sayfalar silindi işaretlenir) | 404 | 🟥 US-06 |

```jsonc
// Page
{
  "id": "9a2e…", "parent_id": null, "title": "Veritabanı",
  "content": [ { "type": "heading", "props": { "level": 2 }, "content": [ { "type": "text", "text": "Normalizasyon", "styles": {} } ] } ],
  "version": 7,
  "index_status": "INDEXED",            // INDEXED | PENDING | FAILED
  "breadcrumbs": [ { "id": "11aa…", "title": "Dersler" } ],
  "created_at": "…", "updated_at": "…"
}
// TreeNode (kardeşler başlığa göre alfabetik)
{ "id": "…", "parent_id": "…", "title": "…", "has_children": true }
```

> Sabit yollar (`/pages/tree`) router'da `/pages/{id}`'den **önce** tanımlanır; aksi halde FastAPI bunları sayfa kimliği sanıp 422 döner.

> **`@` bağlantıları için ayrı bir uç nokta yoktur.** Bağlantının güncel başlığı ve `@` menüsündeki sayfa listesi, frontend'de zaten yüklü olan `/pages/tree` yanıtından bulunur. Ağaçta olmayan bir sayfa kimliği (silinmiş ya da başka kullanıcıya ait) "silinmiş sayfa" olarak gösterilir (AC-07.3); böylece başka kullanıcının sayfası hakkında bilgi sızmaz. **Bilinen sınır:** Ağaç en fazla 1000 sayfa döndürür; 1000'den fazla sayfası olan bir kullanıcıda ağacın dışında kalan sayfalara verilen bağlantılar da "silinmiş" görünür. Ders projesi ölçeğinde bu sınır kabul edildi; gerekirse kimliğe göre başlık soran bir uç nokta eklenir.

## Arama — `/search` 🟥

| Metot | Yol | Sorgu | Başarılı | Hatalar | Hikaye |
| --- | --- | --- | --- | --- | --- |
| GET | `/search` | `q` (1–200 karakter), `limit`, `offset` | **200** sayfalı `SearchResult` | 422, 503 | US-10 |

```jsonc
// SearchResult
{ "page_id": "…", "title": "Veritabanı", "heading_path": "Veritabanı › Normalizasyon",
  "snippet": "… normalizasyon kuralları …",   // düz metin; vurgulamayı frontend yapar
  "score": 0.82 }
```

- Arama **anlamsaldır**: En fazla 20 sonuç döner (`total` ≤ 20); `score` kosinüs benzerliğidir. Her sayfa bir kez listelenir (en yüksek skorlu parçasıyla); `snippet` o parçanın en fazla 300 karakteridir.

## Sohbet — `/chat`

| Metot | Yol | Gövde | Başarılı | Hatalar | Öncelik / Hikaye |
| --- | --- | --- | --- | --- | --- |
| POST | `/chat` | `{question (1–1000 karakter)}` | **200** `ChatAnswer` | 422, 503 | 🟥 US-11 |

```jsonc
// ChatAnswer
{
  "answer": "3NF'de geçişli bağımlılık kaldırılır [1]; BCNF ise her belirleyicinin aday anahtar olmasını ister [1].",
  "citations": [ { "index": 1, "page_id": "…", "page_title": "Veritabanı", "heading_path": "Veritabanı › Normalizasyon" } ],
  "found": true,          // true → cevap en az bir geçerli kaynağa dayanıyor
                          // false → answer sabit bir bilgi mesajıdır ("bulamadım" veya "üretilemedi"), citations boş
}
```

## Sağlık

| Metot | Yol | Açıklama |
| --- | --- | --- |
| GET | `/health` | Canlılık (oturum gerekmez) |
| GET | `/health/ready` | PostgreSQL + Qdrant erişimi; biri erişilemezse **503** (oturum gerekmez) |

## Yönetim

Ayrı bir yönetim komutu (CLI) yoktur. Ayrı bir `reindex` komutu da yoktur. Qdrant türetilmiş veridir; indeksin baştan üretilmesi iki adımdır: [ADR-005](adr/ADR-005-surum-isaretli-indeksleme.md), "Kurtarma".

## Yapılmayanlar

Planlanan ama kod dondurmaya (13 Aralık 2026) kadar yapılmayan Should ve Could özelliklerin uç noktaları. Süre Must özelliklere ve testlerine ayrıldı. Hikayeler ve kabul kriterleri [user-stories.md](user-stories.md)'de "yapılmadı" işaretiyle duruyor.

| Özellik | Planlanan uç nokta | Hikaye |
| --- | --- | --- |
| Geri bağlantılar | `GET /pages/{id}/backlinks` | US-08 |
| Sayfa taşıma | `PATCH /pages/{id}/move` (döngü olursa 422 `PAGE_MOVE_CYCLE`) | US-05 (AC-05.4–05.5) |
| Son düzenlenenler | `GET /pages/recent` | US-14 |
| Çöp kutusu | `GET /trash`, `POST /trash/{id}/restore`, `DELETE /trash/{id}` | US-06 (AC-06.3–06.5) |
| Giriş denemesi sınırı | `POST /auth/login` için 429 `TOO_MANY_ATTEMPTS` | US-02 (AC-02.5) |
| Kelime araması | `GET /search?mode=keyword` | US-09 |
| Sohbet geçmişi | `GET /chat/sessions`, `GET /chat/sessions/{id}`, `POST /chat` gövdesinde `session_id` | US-13 |
| Token raporu | `kovan.cli token-report` komutu | US-16 |
