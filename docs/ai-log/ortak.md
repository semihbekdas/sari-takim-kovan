# Yapay Zeka Kullanım Günlüğü — Ortak

> Projenin başlangıcındaki planlama oturumları ve ekip kararları. Şablon ve kurallar: [README.md](README.md). Kayıtlar tarih sırasıyla, en yenisi en altta.

### 2026-11-13 — Ders reposunun analizi ve proje dokümanlarının taslağı
- **Kim:** Semih
- **Araç / model:** Claude Code (Claude Opus 5.5)
- **Amaç:** Ders reposundaki (`buraksenyurt/ai-based-development-lecture`) proje kriterlerini, örnek projeleri (lesson01, lesson05 ADR'leri, ProjectRouter, lesson07/08 RAG örnekleri) incelemek; P0007 için mimari, plan, kurallar, kullanıcı hikayeleri ve ADR taslaklarını oluşturmak.
- **Prompt (özet):** Ders reposundaki proje kriterlerinin ayrıntılı incelenmesi, ardından mimari seçimi ve gerekçesi, plan, README, özellik listesi ve ekip kurallarının ayrı dosyalar olarak hazırlanması istendi.
- **Sonuç:** `README.md`, `OZELLIKLER.md`, `KURALLAR.md`, `AGENTS.md`, `CLAUDE.md`, `docs/*` ve `docs/adr/ADR-001…010` taslakları.
- **Yapay zekanın hataları / eksikleri:** Bu taslağın hataları aynı gün yapılan revizyonda bulundu, bkz. bir sonraki kayıt.
- **Bizim müdahalemiz:** Proje konusunu birkaç seçeneği karşılaştırarak biz seçtik ve P0007 Notion klonunda karar kıldık. Hocanın derste vurguladığı eşit katkı, belgelenmiş mimari, okunabilir kod ve kabul testleri gibi beklentileri biz aktardık ve dokümanlara eklenmesini sağladık.
- **Ders çıkarımı:** Kod yazdırmadan önce mimari ve domain dokümanı hazırlamak (Bölüm 2 yaklaşımı) ajanlara tutarlı bağlam sağlar.

### 2026-11-13 — Dokümanların yeni kararlara göre revizyonu ve aşırı mühendislik kontrolü
- **Kim:** Semih
- **Araç / model:** Claude Code (Claude Opus 5.5)
- **Amaç:** Yeni kararları işlemek (teslim 25 Aralık, hedef 20 Aralık; hafta sonu toplantıları; public repo; bulut dil modeli; çöp kutusu Should), mimari seçimini detaylı araştırmak, tüm dokümanları hata ve aşırı mühendislik açısından baştan kontrol etmek.
- **Prompt (özet):** Yeni kararların (teslim tarihi, public repo, bulut dil modeli, Should kapsamı) bütün dokümanlara işlenmesi, mimari seçiminin ayrı bir belgede gerekçelendirilmesi ve taslağın aşırı mühendislik açısından gözden geçirilmesi istendi.
- **Sonuç:** `docs/mimari-secimi.md` eklendi; ADR-005 ve ADR-006 yeniden yazıldı; plan 5 haftaya göre yeniden kuruldu; tüm dokümanlar güncellendi.
- **Yapay zekanın ilk taslaktaki hataları / eksikleri (kendi kontrolünde buldu):**
  - Yerel model (LM Studio) varsayılmıştı; ekipte güçlü bilgisayar olmayabilir → bulut API + anahtarsız "fake" mod.
  - **Claude'un embedding modeli olmadığı** hesaba katılmamıştı → sohbet ve embedding sağlayıcıları ayrıldı (Anthropic dokümanı Voyage AI öneriyor).
  - BlockNote varsayılan olarak tablo/görsel/video blokları da sunuyor; backend bunları reddedeceği için kullanıcı 422 alırdı → editör şeması kısıtlandı.
  - Stil (renk vb.) beyaz listesi, editörün ürettiği geçerli içeriği reddederdi → stiller serbest bırakıldı.
  - Her otomatik kayıtta (~1 sn) embedding çağrılacaktı → bulut API'de gereksiz maliyet → "düzenleme 10 sn durunca indeksle".
  - İndeksleme işçisi dış API çağrısı sırasında satırı kilitleyecekti → otomatik kayıt bekleyecekti → kilitsiz tasarım.
  - Plan 8 Ocak'a göre 8 haftaydı → 20 Aralık hedefli 5 haftaya indirildi.
- **Aşırı mühendislik olarak sadeleştirilenler:** ayrı `index_jobs` outbox tablosu → sayfa satırında sürüm işareti; SQLAlchemy ORM + eşleme → SQLAlchemy Core; unit of work kaldırıldı; kardeş sayfa sıralaması (`position`) ve maksimum derinlik kuralı kaldırıldı; parçalamadaki örtüşme ve özel kurallar kaldırıldı; MSW kaldırıldı; 10 uçtan uca test → 3 duman testi (Should); sohbet oturumu Must'tan Should'a; favori/ikon Won't.
- **Bizim müdahalemiz:** Teslim ve hedef tarihleri, hafta sonu toplantıları, reponun herkese açık olması, yerel model yerine bulut dil modeli kullanılması ve çöp kutusunun Should olması ekip kararıyla belirlendi. Mimarinin seçeneklerle karşılaştırılarak seçilmesini istedik ve repo adını sari-takim-kovan olarak belirledik.
- **Ders çıkarımı:** Yapay zekanın ilk ürettiği tasarım "doğru ama fazla" olabiliyor. Kısıtları (süre, ekip, bütçe) açıkça verip çıktıyı aşırı mühendislik açısından ayrıca sorgulamak gerekiyor.
