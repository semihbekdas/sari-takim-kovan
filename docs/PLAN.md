# Proje Planı

> Kapsam: [OZELLIKLER.md](../OZELLIKLER.md) · Kurallar: [KURALLAR.md](../KURALLAR.md) · Bu dosya **her hafta sonu toplantısında** güncellenir.

---

## 1. Hedef

**13 Aralık 2026**'ya kadar tüm **Must** özellikleri, ders kriterlerinin hepsini karşılayacak kalitede bitirmek: Sonar A, testli, dokümante, dengeli ve zamana yayılmış commit geçmişi. Zaman kalırsa **Should** özellikleri eklemek. 14–27 Aralık yalnızca hata düzeltme ve teslim hazırlığı için ayrılmıştır. **Teslim: 27 Aralık 2026 (Pazar).**

## 2. Varsayımlar ve kısıtlar

| Konu | Durum |
| --- | --- |
| Teslim | 27 Aralık 2026 (son gün; 25 Aralık'tan uzatıldı). Kod dondurma 13 Aralık. |
| Süre | 4 büyük sprint (16 Kasım – 13 Aralık) + Sprint 0 + kararlılık sprinti (Sprint 5, 14 – 20 Aralık) + teslim (21 – 27 Aralık) |
| Ekip | 3 kişi; herkes yapay zeka destekli geliştirme yapacak |
| Toplantılar | **Hafta sonu** (Cumartesi veya Pazar, ~45 dk) |
| Yapay zeka | Bulut API (Claude / GPT / Gemini + embedding sağlayıcısı); geliştirme ve testler varsayılan olarak **fake** modda, API anahtarı gerekmez |
| Repo | Public (GitHub), `sari-takim-kovan`; SonarQube Cloud ücretsiz |
| Takım | Sarı Takım |
| Değişiklikler | Süreç içinde hocaya sorular sorulacak; cevaba göre plan güncellenir |

## 3. İş paketleri ve görev dağılımı

İş yükü **eşit** dağıtıldı; paketler kabaca aynı büyüklükte tutuldu. Herkes üç tür iş alır:
1. bir altyapı veya ortak servis işi,
2. bir **dikey özellik paketi** (kendi backend'i, frontend'i, testi ve dokümanıyla; sahibi baştan sona anlatabilir),
3. zaman kalırsa bir Should işi (§ 4'teki kural).

| Paket | Sahibi | Altyapı / ortak servis payı | Must | Should |
| --- | --- | --- | --- | --- |
| **İP-A Sayfalar & Editör** | **Umut** | docker-compose (PostgreSQL + Qdrant) + Alembic kurulumu, frontend iskeleti (Vite + React + TS, yönlendirme, ana yerleşim, API istemcisi) | Page aggregate (R-03, R-04, R-07, R-08), sayfa CRUD API'si, sol menü ağacı + breadcrumb, BlockNote editör (kısıtlı şema) + otomatik kaydetme + çakışma uyarısı (409), silme, `@` sayfa bağlantısı ve silinmiş sayfa gösterimi · F-05–F-10, F-15, F-17 | F-11 taşıma (R-05), F-12 çöp kutusu, F-13 son düzenlenenler |
| **İP-B Kimlik, İçerik & Arama** | **Özlem** | Anlamsal arama uç noktası (R-12), Semih'in parça getirme servisini kullanarak | `PageContent` (R-06), kayıt/giriş/çıkış (ADR-008) + ekranları, chunking (ADR-009), anlamsal arama uç noktası + arama ekranı · F-01–F-03, F-19 | F-16 geri bağlantılar (R-09), F-18 kelime araması, F-04 rate limit, F-24 token loglama |
| **İP-C Yapay Zeka** | **Semih** | Backend iskeleti (uv, FastAPI, katman klasörleri, import-linter sözleşmeleri, yapılandırma, hata formatı, port düzeni) · CI (GitHub Actions: lint + test + import-linter) + SonarQube Cloud | Yapay zeka adaptörleri + fake mod (ADR-006), Qdrant adaptörü, indeksleme döngüsü (R-10, R-11) + indeks durumu, parça getirme servisi, "Sayfalarına Sor" + kaynaklar (R-13) · F-20–F-23 | F-25 sohbet geçmişi |
| **Ortak** | Herkes | — | RAG değerlendirme seti (herkes ~5 kurgusal sayfa + 7 soru yazar) ve seçilen embedding modelinin bu setle ölçülmesi (ADR-006), güvenlik gözden geçirmesi, eksik testler, README | — |

> **Kod dondurmada (13 Aralık 2026):** Must sütunundakilerin hepsi yapıldı. Should sütunundakilerin hiçbiri yapılmadı; süre Must'ların testlerine, değerlendirmeye ve belgelere ayrıldı.

**Review düzeni:** Her PR'ı, PR'ı açan kişi dışındaki en az bir ekip üyesi inceler; review'lar dönüşümlü yapılır. Böylece herkes diğer modülleri de tanır ve onlarla ilgili sorulara da cevap verebilir.

**Bağımlılıklar:** Backend iskeleti Sprint 1'in ilk günlerinde `main`'e girer, diğer backend işleri onun üzerine kurulur. Kimlik doğrulama bitene kadar sayfa API'si testlerde sabit bir test kullanıcısıyla geliştirilir. İskelet; katman yapısını, port düzenini (`application/ports/`), hata formatını ve sağlık uç noktalarını getirir. Her port, onu ilk kullanan özellikle birlikte eklenir (kullanılmayan kod commit'lenmez). Parça getirme (soruyu vektöre çevirme, Qdrant araması, silinmiş sayfaların elenmesi) tek yerde yazılır (Semih); anlamsal arama uç noktası (Özlem) ve "Sayfalarına Sor" aynı servisi kullanır. `users` tablosunun migration'ı Sprint 2'nin ilk PR'ıdır; `pages` migration'ı onun üzerine gelir.

## 4. Sprint takvimi

Sprintler Pazartesi başlar, hafta sonu toplantısıyla biter. Takvim **4 büyük sprinte** sıkıştırıldı: kod **13 Aralık**'ta donar. Ardından gelen **Sprint 5** (14 – 20 Aralık) kararlılık haftasıdır: yeni özellik yoktur, yalnızca elle uçtan uca deneme, bağımsız son inceleme ve hata düzeltme yapılır. 21 – 27 Aralık teslim öncesi son kontrol ve teslimdir.

| Sprint | Tarih | Umut (İP-A) | Özlem (İP-B) | Semih (İP-C) |
| --- | --- | --- | --- | --- |
| **0** | 13 – 15 Kas | Doküman seti ve public repo | | |
| **1** Temel | 16 – 22 Kas | Doküman okuma PR'ı · docker-compose + Alembic · Frontend iskeleti | Doküman okuma PR'ı · `PageContent` (doğrulama, düz metin, bağlantı çıkarma) + birim testleri | Repo ayarları · Backend iskeleti · CI + SonarQube Cloud · Yapay zeka adaptörleri + fake mod |
| **2** | 23 – 29 Kas | Page domain + `pages` migration + sayfa CRUD API'si + kabul testleri · Sol menü ağacı + breadcrumb | `users` tablosu · Kayıt/giriş/çıkış API'si (Argon2, JWT çerez) + testleri · Chunking modülü | Qdrant adaptörü · İndeksleme döngüsü + indeks durumu · CI'a frontend kontrolleri |
| **3** | 30 Kas – 6 Ara | BlockNote editör (kısıtlı şema) + otomatik kaydetme + 409 · Silme (R-08) | Giriş/kayıt ekranları · Anlamsal arama uç noktası + arama ekranı | Parça getirme servisi · "Sayfalarına Sor" (backend + UI + kaynaklar) |
| **4** Bitiş | 7 – 13 Ara | `@` sayfa bağlantısı (başlıklar sayfa ağacından) · README ekran görüntüleri | AC ↔ test tablosu · eksik AC testlerinin takibi | RAG değerlendirmesi ve parametre ayarı · README sonuçları |
| | | **Ortak:** değerlendirme seti (Sprint 2) · güvenlik gözden geçirmesi (Sprint 3) · Sonar A, README (Sprint 4) · *(Should, zaman kalırsa)* kişi başı en fazla bir iş · **13 Ara: kod dondurma** | | |
| **5** Kararlılık | 14 – 20 Ara | Sayfa ve editör ekranlarının elle uçtan uca denenmesi, bulunan hataların düzeltilmesi (#102) · Sprint 4 kapanışı (#104) | Giriş, kayıt ve arama ekranlarının elle denenmesi, bulunan hataların düzeltilmesi (#103) | Bağımsız son inceleme ve bulgularının düzeltilmesi (#100) · "Sayfalarına Sor" demo provası (#101) |
| | | **Ortak:** yalnızca hata düzeltme, yeni özellik yok · sunum zorunlu tutulmadığı için yapılmadı (#105) | | |
| **Teslim** | 21 – 27 Ara | Teslim öncesi son kontrol ve `v1.0` etiketi (#106) · **27 Ara: teslim** (25 Aralık'tan uzatıldı) | | |

**Kural:** Should işlerine ancak bütün Must'lar, testleri ve README bittikten sonra başlanır. Kişi başı en fazla bir Should işi alınır; katkı dengesi için öncelik o ana kadar commit'i az olan üyededir. 10 Aralık'tan sonra yeni Should işine başlanmaz. Sprint 4 bu yüzden büyük ölçüde tampondur.

**Commit hedefi:** Her üye her sprintte **≥ 3 commit** (en az 2 farklı günde), **≥ 1 PR** ve **≥ 1 review**.

## 5. Sprint 0: dokümanlar ve ilk PR'lar

- Doküman seti **14 Kasım'da tek bir başlangıç commit'iyle** `main`'e eklendi (ekip kararı: hız).
- Dengeyi korumak için **her üye kendi iş paketiyle ilgili dokümanları okur** ve düzeltme/ekleme yaparsa bunu **kendi branch'inden PR** ile gönderir (örn. `docs/mimari-duzeltmeleri`). Değişiklik yoksa kendi `docs/ai-log/<isim>.md` dosyasına "okundu" kaydını PR ile ekler.
- Böylece ilk PR'lar ve review'lar yine Sprint 0–1'de gelir; "en az 3 PR" şartı erken karşılanır.
- Sonraki sprintlerde commit dengesi iş paketleri üzerinden sağlanır (§ 3, § 4).

## 6. Riskler

| Risk | Olasılık | Etki | Önlem |
| --- | --- | --- | --- |
| Süre kısa (~4 hafta), dönem sonu sınavlarıyla çakışma | Yüksek | Yüksek | Kod dondurma 13 Ara + 12 gün tampon; MoSCoW; Should'lar kesilebilir |
| Kapsam şişmesi (Notion çok büyük) | Yüksek | Yüksek | "Won't" listesi; yeni özellik = toplantıda ekip onayı; 22 Kasım'da kapsam daraltıldı (§ 7) |
| **Anlama borcu** (yapay zekanın yazdığı kodu kimse okumuyor) | Yüksek | Yüksek | Zorunlu review, PR'da "ne/neden" açıklaması, kişi başına ai-log (ders Bölüm 16) |
| **API anahtarının public repoya sızması** | Orta | Yüksek | `.env` + `.gitignore`, GitHub push protection, CI'da gerçek anahtar yok, harcama limiti |
| API maliyeti / ücretsiz kota bitmesi (429) | Orta | Orta | Fake mod varsayılan, düzenleme bitince indeksleme, harcama limiti, 429 → yeniden deneme |
| Bulut sağlayıcı kesintisi değerlendirme sırasında | Düşük | Yüksek | Değerlendirme öncesi sağlık kontrolü; gerekirse `.env` ile ikinci sağlayıcıya geçiş; ekran kaydı yedeği |
| PostgreSQL ↔ Qdrant tutarsızlığı | Orta | Orta | Sürüm işaretli indeksleme + aramada PostgreSQL doğrulaması + indeksin PostgreSQL'den yeniden üretilebilmesi (ADR-005) |
| Dengesiz commit dağılımı | Orta | Yüksek | Dikey iş paketleri, haftalık `git shortlog` kontrolü, ortak işlerde önceliğin commit'i az olan üyeye verilmesi |
| Üç ajanın ürettiği kodun çakışması | Orta | Orta | `AGENTS.md`, sabit port arayüzleri, kısa ömürlü branch'ler |
| Ekipte farklı teknoloji deneyimleri (web, React, Docker) | Orta | Orta | Kurulum adımları README'de; eşli çalışma (pair programming) oturumları; review'larla bilgi paylaşımı |

## 7. İlerleme

| Sprint | Durum | Not |
| --- | --- | --- |
| 0 | ✅ Tamamlandı | Doküman seti ve public repo (14 Kas) |
| 1 | ✅ Bitti (22 Kas) | `main`'de: backend iskeleti + CI + SonarQube Cloud (PR #1, kalite kapısı A), doküman tutarlılık düzeltmeleri (PR #19), yapay zeka adaptörleri ve fake mod (PR #20), doküman okuma (PR #18). 22 Kasım itibarıyla onaylanmış ve merge bekleyen: doküman okuma (PR #22), docker-compose + Alembic (PR #23), frontend iskeleti (PR #24). `PageContent` (PR #21) incelemede; Sprint 2'nin ilk işi olarak tamamlanacak. Takvim 16 Kasım'da 4 büyük sprinte sıkıştırıldı |
| 2 | ✅ Bitti (29 Kas) | `main`'de: `users` tablosu ve kayıt/giriş/çıkış API'si (PR #34, #37, #38), `PageContent` ve tür kontrolü (PR #21, #35), Page domain + `pages` tablosu + sayfa API'si ve ağaç uç noktası (PR #31, #36, #40, #41, #44), sol menü ve breadcrumb (PR #46, #47), chunking (PR #39), Qdrant adaptörü (PR #30), indeksleme servisi ve döngüsü (PR #33, #42), CI'a frontend kontrolleri (PR #32), Sonar analiz kapsamı düzeltmesi (PR #25), değerlendirme seti (PR #29, #43, #45; ölçüm sonuçları PR #64). Sprint 1'den kalan PR #22, #23, #24 25 Kasım'da merge edildi. **Kapsam daraltıldı (22 Kas).** Ölçüt: ders rehberindeki değerlendirme kriterleri ve P0007 tanımı (blok tabanlı sayfalar, sayfalar arası bağlantı, anlamsal arama, RAG). İkisinin de gerektirmediği işler ertelendi: Geri bağlantılar (F-16) ve kelime araması (F-18) Should'a, MCP server (F-26) ve Playwright testleri Could'a alındı; `/pages/titles` uç noktası ve `reindex` komutu plandan çıkarıldı. Embedding modeli seçildi: `text-embedding-3-small` (ADR-006). Kazanılan süre testlere ve Sprint 4 tamponuna ayrıldı |
| 3 | ✅ Bitti (6 Ara) | `main`'de: BlockNote editör + otomatik kaydetme + çakışma uyarısı (PR #57, #58), silme (PR #59, #60), başlık düzenleme (PR #67), parça getirme servisi (PR #62) ve eski sürüm parçalarının elenmesi (PR #76), "Sayfalarına Sor" API'si ve ekranı (PR #63, #65), gerçek modelle ölçüm ve sohbet modeli kararı (PR #64), giriş/kayıt ekranları (PR #66), anlamsal arama API'si ve ekranı (PR #70, #71; review düzeltmeleri PR #75), güvenlik gözden geçirmesi (PR #69), CI'da frontend build'i ve paket güvenliği (PR #73), Sonar ayarı ve Dependabot PR'larında analiz (PR #78), belge tutarlılığı ve PR şablonu (PR #74), Sprint 2 kapanışı (PR #68), ai-log müdahale alanları (PR #72). Sprint 3 issue'larının hepsi (#48–#56, #61) kapandı. Sprint 4'e devreden: Dependabot güvenlik PR'ı (#77), 8 Aralık'ta merge edildi |
| 4 | ✅ Bitti (13 Ara) | `main`'de: `@` sayfa bağlantısı (PR #91), "Sayfalarına Sor" ölçüm betiği (PR #88), son ölçüm ve README sonuçları (PR #93), kabul kriteri ↔ test tablosu (PR #89), tehdit modeline eksik satırlar (PR #92), Sprint 3 kapanışı (PR #90), README ekran görüntüleri (PR #94), README kanıt bağlantıları ve kod dondurmadaki test sayıları (PR #99, #109), zorluklar tablosuna satır (PR #108), README'de mimari alternatifleri ve yapay zeka kullanımı (PR #95), Docker olmadan ve frontend'de kapsam (PR #98), denetim bulgularından küçük düzeltmeler (PR #97), Sprint 5 planı (PR #107), Dependabot güvenlik güncellemesi (PR #77). Sprint 4 issue'larının hepsi (#79–#87) kapandı. Yapılmayan özelliklerin belgelerden çıkarılması (#86) kod dondurmadan önce onaylandı, 14 Aralık'ta merge edildi (PR #96). **13 Ara: kod donduruldu** |
| 5 | ✅ Bitti (20 Ara) | Kararlılık haftası, yeni özellik eklenmedi. `main`'de: bağımsız son incelemenin düzeltmeleri (PR #110, #111, #118, #123; #100), demo hesabı betiği ve demo akışı (PR #120; #101), sayfa ve editör ekranlarının elle denenmesi ve bulguları (PR #112–#116, #126–#129, #131, #132; #102), giriş, kayıt ve arama ekranlarının elle denenmesi ve bulguları (PR #119, #121, #122, #124; #103), Sprint 4 kapanışı (PR #117; #104), sunumun plandan çıkarılması (PR #125; #105), ekran okuyucu duyuruları ve belgelerdeki küçük farklar (PR #130), kayıttan sonra biten eski okumanın önbelleği ezmesi (PR #134; #133), Sprint 5 kapanışı (PR #135; #133). Sprint 4'ten devreden yapılmayanlar PR'ı (#96) 14 Aralık'ta merge edildi. Teslim öncesi son kontrol (#106) 22 Aralık'ta bitti: PR #136, `v1.0` etiketi; son incelemenin küçük düzeltmeleri `v1.0.1`'de, belge düzeltmeleri `v1.0.2`'de, SonarQube bulguları ve `eval/` kapsamı (PR #141) ile üç editör düzeltmesi (PR #140; #133) `v1.0.3`'te |

## 8. Kriterlerin takibi

Ders rehberindeki her kriterin projedeki karşılığı ve kanıtı [README § 12](../README.md#12-ders-kriterlerinin-karşılanması)'de tutulur. Her hafta sonu toplantısında o tablo üzerinden eksikler konuşulur; sonuç yukarıdaki "İlerleme" tablosuna yazılır.
