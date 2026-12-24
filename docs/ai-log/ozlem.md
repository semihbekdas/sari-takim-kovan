# Yapay Zeka Kullanım Günlüğü — Özlem

> Özlem'in (İP-B) kayıtları. Şablon ve kurallar: [README.md](README.md). Kayıtlar tarih sırasıyla, en yenisi en altta.

### 2026-11-17 — Özlem: doküman okuma (#5)
- **Kim:** Özlem
- **Araç / model:** Claude (claude.ai, Claude Code)
- **Amaç:** İP-B ile ilgili dokümanları (README, KURALLAR, PLAN, architecture, domain-design, api-contract, ADR-008, ADR-009) okumak ve belirsiz yerleri bulmak.
- **Prompt (özet):** "Dokümanları bana tek tek, anlayacağım şekilde açıkla; ilk doküman PR'ım için düzeltilecek bir yer bul."
- **Sonuç:** domain-design.md § 4'teki `to_sections()` metodunun hangi işe ait olduğu netleştirildi. Düzenlemeleri, commit'leri ve PR'ı Özlem'in isteğiyle Claude yaptı; içeriği Özlem onayladı.
- **Yapay zekanın hataları / eksikleri:** Dokümanlarda `to_sections()` PageContent altında yazıyordu ama #6'da yoktu ve ADR-009 bölme işini `chunk_page`'e veriyordu.
- **Bizim müdahalemiz:** Belirsizliği gidermek için metodun #13 (parçalama) ile birlikte yazılacağını belirten bir not eklenmesine karar verdim.
- **Ders çıkarımı:** Görev kartı ile doküman arasında fark varsa kodlamaya başlamadan önce netleştirmek gerekir.

### 2026-11-20 — Özlem: PageContent içerik doğrulama (#6)
- **Kim:** Özlem
- **Araç / model:** Claude Code
- **Amaç:** `domain/content.py`: R-06 içerik doğrulaması, `to_plain_text()` ve `mentioned_page_ids()`; birim testleri.
- **Prompt (özet):** "Issue #6'yı küçük parçalara böl, her parçanın kodunu ve testini adım adım birlikte yazalım."
- **Sonuç:** PR #21. İş küçük commit'lere bölündü; testler her adımda yerelde çalıştırıldı.
- **Yapay zekanın hataları / eksikleri:** İlk taslakta dosya sonu satırı eksikti (`ruff`). Bozuk şekilli girdi (ör. `props: null`) 500 veriyordu, link içeriği kontrol edilmiyordu, çok derin iç içe blok `RecursionError` veriyordu. "İzin verilir" testlerinde assert yoktu. Davranışlar sınıf yerine ayrı fonksiyonlardı.
- **Bizim müdahalemiz:** `ruff format`'ı her commit öncesi çalıştırmayı alışkanlık yaptım. Review'da Umut ve Semih'in bulduklarını düzelttim: şekil kontrolü, link içeriği, iç içe sınırı (20, R-06'ya eklendi), assert'li testler ve `PageContent` değer nesnesi.
- **Ders çıkarımı:** Bozuk girdi ve uç durumları ayrıca denemek gerekiyor. Görev kartındaki tasarımı (değer nesnesi) baştan izlemek sonradan yeniden yazmayı önlüyor.

### 2026-11-23 — Özlem: users tablosu ve migration'ı (#11)
- **Kim:** Özlem
- **Araç / model:** Claude Code
- **Amaç:** `users` tablosu (domain-design § 9), `lower(email)` üzerinde benzersiz indeks (R-01) ve ilk Alembic migration'ı.
- **Prompt (özet):** "#11'i iki PR'a böl; önce `users` tablosunu, migration'ını ve tablo testlerini hazırla."
- **Sonuç:** `infrastructure/db/tables.py`, migration `08ffb3ff6603`, `tests/integration/test_users_table.py`. #9 ve #12 bu tabloya bağlı olduğu için ayrı PR yapıldı.
- **Yapay zekanın hataları / eksikleri:** Autogenerate fonksiyon tabanlı indeksi (`lower(email)`) üretmedi; migration'a elle eklendi. Tablo testleri önce kendi temizleme fixture'ını kullanıyordu, register testleri gelince ortak `conftest.py`'ye taşındı.
- **Bizim müdahalemiz:** İşi iki PR'a bölmeye ben karar verdim: önce users tablosu, sonra kayıt uç noktası. Migration'daki lower(email) benzersiz indeksini ve testleri kontrol ettim, büyük/küçük harf farklı aynı e-postanın reddedildiğini doğruladım.
- **Ders çıkarımı:** Autogenerate çıktısı her zaman gözden geçirilmeli; `tables.py` ↔ migration uyumu testi bunu yakalıyor.

### 2026-11-24 — Özlem: kayıt olma uç noktası (#11)
- **Kim:** Özlem
- **Araç / model:** Claude Code
- **Amaç:** `POST /auth/register`: R-01 e-posta kontrolü, R-02 şifre uzunluğu, Argon2id ile hash (ADR-008), 409 `EMAIL_TAKEN`; AC-01.1–01.4 testleri.
- **Prompt (özet):** "#11'in ikinci kısmını katmanlara göre küçük commit'lerle yaz: domain → servis → altyapı → API."
- **Sonuç:** `domain/users.py`, `application/auth_service.py`, `application/ports/users.py`, `infrastructure/security/argon2.py`, `infrastructure/db/users.py`, `api/routers/auth.py`; birim, entegrasyon ve kabul testleri. `argon2-cffi` bağımlılığı eklendi (ADR-008).
- **Yapay zekanın hataları / eksikleri:** Serviste görünen ad `strip()` ediliyordu; şemadaki 2–50 kontrolünden sonra ad 1 karaktere düşebilirdi, kaldırıldı. Repository her `IntegrityError`'ı "e-posta kayıtlı" sayabilirdi; yalnızca `ux_users_email` ihlalinin 409 olması sağlandı ve testi eklendi.
- **Bizim müdahalemiz:** Kodu katmanlara göre küçük commit'lerle ilerletmeye ben karar verdim. Testleri çalıştırıp büyük harfli e-postayla kayıt olunca 409 döndüğünü ve şifrenin veritabanında Argon2 hash olarak durduğunu kontrol ettim.
- **Ders çıkarımı:** Aynı kural iki katmanda (şema ve servis) farklı uygulanırsa tutarsızlık çıkıyor; kuralın tek yeri olmalı.

### 2026-11-26 — Özlem: giriş, çıkış ve `/auth/me` (#12)
- **Kim:** Özlem
- **Araç / model:** Claude Code
- **Amaç:** `POST /auth/login`, `POST /auth/logout`, `GET /auth/me` ve korumalı uç noktalar için `current_user` bağımlılığı (US-02, ADR-008); AC-02.1–02.4 testleri.
- **Prompt (özet):** "#12'yi kayıt dalının üstüne kur; katmanlara göre küçük commit'lerle yaz, JWT çerez yaklaşımı ADR-008'e uysun."
- **Sonuç:** `infrastructure/security/jwt.py` (HS256, `sub = user_id`, 8 saat), `AuthService.login` / `current_user`, `api/deps.py`'de `CurrentUser`, `kovan_session` çerezi (`HttpOnly; SameSite=Strict; Path=/api`, ayarla `Secure`). `JWT_SECRET` boşsa veya 32 karakterden kısaysa uygulama açılmıyor. `pyjwt` bağımlılığı eklendi (karar: Özlem).
- **Yapay zekanın hataları / eksikleri:** `JWT_SECRET` zorunlu olunca ayarları elle kuran bir test (`test_ai_factory`) kırıldı, düzeltildi. Servis ilk taslakta token hatasını gereksiz yere ikinci kez sarıyordu, sadeleştirildi.
- **Bizim müdahalemiz:** JWT için PyJWT kütüphanesini kullanmaya ben karar verdim. Yanlış e-posta ve yanlış şifrede aynı hata mesajının döndüğünü ve çerezin 8 saat geçerli olduğunu kontrol ettim.
- **Ders çıkarımı:** Kayıtsız e-postada da şifre hash'i doğrulanmalı; yoksa yanıt süresinden e-postanın kayıtlı olup olmadığı anlaşılabilir.

### 2026-11-26 — Özlem: içerik doğrulamada tür kontrolü (#13)
- **Kim:** Özlem
- **Araç / model:** Claude Code
- **Amaç:** Semih'in PR #21 review notu: blok/satır içi `type` veya başlık `level`'ı liste ya da nesne gelirse `in frozenset` kontrolü `TypeError` verip 500 dönüyordu.
- **Prompt (özet):** "Semih'in #21 notunu düzelt: isinstance kontrolü ve testler."
- **Sonuç:** `domain/content.py`'ye `_is_one_of` yardımcı fonksiyonu; üç kontrol (blok türü, satır içi tür, başlık seviyesi) bunu kullanıyor. 5 yeni test, düzeltmeden önce hepsi düşüyordu.
- **Yapay zekanın hataları / eksikleri:** #21'deki ilk sürümde değerin tipine bakılmadan `in` kullanılmıştı. Test yazarken ek bir hata çıktı: Python'da `True == 1` olduğu için `level: true` geçerli başlık sayılıyordu; o da düzeltildi.
- **Bizim müdahalemiz:** Semih'in review notunu takip ettim; level: true hatasını testte görünce onun da düzeltilmesini istedim.
- **Ders çıkarımı:** JSON'dan gelen her alanın tipi, kullanılmadan önce kontrol edilmeli; `bool`'un `int` sayılması gibi Python özellikleri test edilmeli.

### 2026-11-27 — Özlem: başlığa göre parçalama (#13)
- **Kim:** Özlem
- **Araç / model:** Claude Code
- **Amaç:** `PageContent.to_sections()` ve `application/chunking.py` içinde `chunk_page(title, content)` (ADR-009); `CHUNK_MAX_CHARS` ayarı (varsayılan 1000).
- **Prompt (özet):** "#13'ün asıl parçalama modülünü ADR-009'a göre yaz: başlık bölümleri, 1000 karakter sınırı, uzun blok bölme; birim testleriyle küçük commit'ler."
- **Sonuç:** Bölümleme domain'de (`to_sections`), parçalara doldurma application'da (`chunk_page`). Başlıksız sayfa, boş sayfa, çok uzun blok ve Türkçe karakter testleri eklendi.
- **Yapay zekanın hataları / eksikleri:** Şimdilik bulunmadı; review'da çıkarsa eklenecek.
- **Bizim müdahalemiz:** Başlıksız içeriğin sayfa başlığı altında tek bölüm olduğunu ve yalnız başlıktan oluşan bölümün parça üretmediğini testlerde kontrol ettim.
- **Ders çıkarımı:** Bölümlemeyi (ne nereye ait) ve boyut sınırını (ne kadar büyük) ayırmak, iki kuralı ayrı ayrı test etmeyi kolaylaştırdı.

### 2026-11-27 — Özlem: değerlendirme seti payım (#17)
- **Kim:** Özlem
- **Araç / model:** Claude Code
- **Amaç:** Ortak RAG değerlendirme setine (eval/README.md) 5 kurgusal not sayfası ve 7 soru eklemek: 3 normal, 2 eşanlamlı, 1 "notlarda yok", 1 prompt injection.
- **Prompt (özet):** "Seçtiğim 5 konuda (İstanbul'daki tarihi yerler, Türkiye ekonomisi, üniversite eğitim sistemi, İngilizce öğrenme yöntemleri, toplu taşımanın faydaları) sayfalar ve bunlara uygun 7 soru hazırla; her bölüm 1000 karakterden kısa olsun."
- **Sonuç:** `eval/dataset/ozlem/` altında 5 sayfa (her biri 8–9 bölüm, yaklaşık 2.300 karakter), `eval/questions/ozlem.toml` içinde 7 soru. En uzun bölüm 365 karakter (ADR-009 sınırının altında). Betik `--provider fake` ile hatasız çalışıyor.
- **Yapay zekanın hataları / eksikleri:** İlk taslak "ben" diliyle kişisel not gibi yazılmıştı ve sayfalar çok kısaydı; nesnel dile çevrildi ve uzatıldı. "Biraz kısalar" isteği önce yanlış anlaşılıp sayfalar daha da kısaltılmıştı. Ekonomi sayfasında güncel gerçek rakam yanıltıcı olabileceği için rakamlar ders örneği olarak işaretlendi.
- **Bizim müdahalemiz:** Konuları ben seçtim. İlk taslak 'ben' diliyle ve kısa yazılmıştı; nesnel dile çevrilmesini ve sayfaların uzatılmasını istedim. Son metni okuyup onayladım.
- **Ders çıkarımı:** Soruların cevabı yalnızca notlarda olan, sayfaya özgü ayrıntılara (kişisel rakamlar, gün ve saatler) dayanmalı; yoksa model genel bilgisiyle cevap verip aramayı ölçmemizi bozar.

### 2026-12-02 — Özlem: giriş ve kayıt ekranları (#53)
- **Kim:** Özlem
- **Araç / model:** Claude Code
- **Amaç:** #11 ve #12'deki kimlik uç noktalarının arayüzü: giriş/kayıt formları, 401'de giriş ekranına yönlendirme, çıkış düğmesi.
- **Prompt (özet):** "Giriş ekranına geçelim; örnek ekran görüntüsüne benzesin, Türkçe/İngilizce etiketler, şifre göster/gizle, şifre gücü, beni hatırla ve Kovan logosu olsun."
- **Sonuç:** /giris ve /kayit ekranları, backend hataları ilgili alanın altında, oturum düşünce yönlendirme ve geri dönüş, sol menüde çıkış, şifre gücü göstergesi, "Beni hatırla" (backend'de `remember_me`), SVG logo. 36 yeni Vitest testi ve 1 backend testi.
- **Yapay zekanın hataları / eksikleri:** İlk ekran görüntüsünde kutu telefon ekranından taşıyordu; düzeltildi. Google, telefon ve şifremi unuttum için önce basılamaz "Yakında" düğmeleri konmuştu; ekip kararıyla kaldırıldı. Şifre gücü testinde ilk beklenen değerler yanlış yazılmıştı, test yakaladı. Semih'in review'u, dönüş adresi kontrolünün `/\kotu.com` gibi adresleri geçirdiğini (açık yönlendirme) ve önbellek temizliğini koruyan test olmadığını buldu; ikisi de düzeltildi.
- **Bizim müdahalemiz:** Ekran düzenini örnek görüntüyle ben belirledim. Google/telefon/şifremi unuttum kararını ekibe sordum, yalnızca e-posta kalmasına karar verdik. Beni hatırla ve şifre gücünün gerçekten çalışmasını istedim. Semih'in önerisiyle İngilizce etiketleri kaldırıp uygulamanın geri kalanı gibi yalnızca Türkçe bıraktım.
- **Ders çıkarımı:** Backend'de olmayan bir özelliği arayüze koymadan önce ekipçe karar vermek, hem kapsamı hem kod donması planını korudu.

### 2026-12-02 — Özlem: anlamsal arama ve arama ekranı (#54)
- **Kim:** Özlem
- **Araç / model:** Claude Code
- **Amaç:** `GET /search` uç noktası (sayfa bazında gruplama) ve arama ekranı (US-10).
- **Prompt (özet):** "#54'ü yap: #62'deki RetrievalService'i kullan, Semih'in kararına göre 60 parça getir, her sayfanın en iyi parçasını al, ilk 20'yi döndür; sonra Umut'un menüsüne arama ekranı ekle."
- **Sonuç:** `SearchService` + `/search` (PR #70) ve `/search` ekranı (sonuç başlığı, bölüm yolu, vurgulanmış metin parçası, sayfaya bağlantı). AC-10.3 ve AC-10.4 gerçek PostgreSQL ile test edildi.
- **Yapay zekanın hataları / eksikleri:** İlk metin parçası kesme kodu, sınıra tam oturan son kelimeyi gereksiz yere atıyordu; testte görülüp düzeltildi.
- **Bizim müdahalemiz:** İşi arka taraf ve ekran olarak iki ayrı PR'a böldük; böylece her biri ayrı incelenebildi. Sonuçların sayfa bazında gruplanmasını Semih'in #62'deki kararına göre uyguladık (60 parça getir, her sayfadan en iyisini al, ilk 20'yi göster). Arama ekranının ekran görüntülerini inceledim, kodu ve testleri kontrol edip göndermeden önce onay verdim. Ekran PR'ının arka taraf PR'ına bağlı olduğunu ve önce onun merge edilmesi gerektiğini takip ettim.
- **Ders çıkarımı:** Anlamsal aramada sonuç sorgunun kelimelerini içermeyebilir; bu yüzden vurgulama sadece yardımcı olur, sonucun neden geldiğini bölüm yolu daha iyi anlatıyor.

### 2026-12-07 — Özlem: kabul kriteri ↔ test izlenebilirlik matrisi (#80)
- **Kim:** Özlem
- **Araç / model:** Claude Code
- **Amaç:** `docs/test-strategy.md` § 5'teki planlanan test adlarını gerçek test adlarıyla değiştirmek ve testi eksik Must kabul kriteri kalıp kalmadığını kontrol etmek (PLAN Sprint 4).
- **Prompt (özet):** "#80'i yap: `grep -rn 'pytest.mark.ac' backend/tests` çıktısından ve `frontend/tests` altındaki test adlarından her kabul kriterinin karşısına gerçek test adlarını yaz. Testi olmayan Must kriter varsa listele."
- **Sonuç:** PR #89. AC-07.1–07.3 dışındaki her Must kriterin karşısında en az bir gerçek test var. AC-07.x `@` sayfa bağlantısıyla (#79) gelecek; AC-10.1 karşısına ADR-006'ya göre "RAG değerlendirme" yazıldı. Yapılmış Should özellik olmadığı tabloda tek cümleyle belirtildi. Tablodaki her test adının repoda gerçekten var olduğu tek tek kontrol edildi.
- **Yapay zekanın hataları / eksikleri:** Tabloda yanlış ad bulunmadı. Ancak yöntem yalnızca AC işareti taşıyan testleri yakalıyor: `tests/unit/test_pages.py`'deki başlık, sürüm ve indeks durumu testleri işaretsiz olduğu için tabloya girmedi.
- **Bizim müdahalemiz:** Tabloyu göndermeden önce tam metin olarak okuyup onayladım. #79 henüz bitmediği için PR'ı açık tutup AC-07 satırını #79 merge olunca aynı PR'a eklemeye karar verdim.
- **Ders çıkarımı:** Testlere AC işareti koymak bu tabloyu ayrı bir betik yazmadan çıkarmayı sağladı; işaretsiz kalan test tabloda görünmediği için yeni testlerde işareti unutmamak gerekiyor.

### 2026-12-08 — Özlem: Sprint 3 kapanışı, README ve PLAN (#81)
- **Kim:** Özlem
- **Araç / model:** Claude Code
- **Amaç:** Sprint 3 bitince hocanın gördüğü yerlerdeki eskimiş satırları güncellemek: README'deki durum satırı ("Sprint 3" diyordu), README § 11 "Karşılaşılan zorluklar" ve PLAN § 7 "İlerleme".
- **Prompt (özet):** "#81'i hazırla: Sprint 3'te (30 Kas – 6 Ara) merge edilen PR'ları ve kapanan issue'ları GitHub'dan kontrol et; README durum satırını Sprint 4'e ve `main`'de gerçekten olanlara göre, PLAN § 7'yi merge edilen PR'larla yaz. § 11'e Sprint 3'te gerçekten yaşanan zorlukları ai-log kayıtlarına dayanarak ekle. Önce metni bana göster, onay vermeden gönderme."
- **Sonuç:** README durum satırı Sprint 4'e göre yazıldı (kod donması 13 Aralık, sıradaki işler). § 11'e 6 yeni satır: giriş ekranındaki açık yönlendirme (#66), aramada eski sürüm parçaları (#76), sohbette düzenli ifadenin yavaşlaması (#63), kapatılacak sohbet modeli (#64), etkisiz Sonar ayarı (#73, #78) ve takılan Dependabot PR'ı (#78). PLAN § 7'de Sprint 3 "Bitti (6 Ara)" olarak merge edilen PR'larla yazıldı, Sprint 4 satırı eklendi.
- **Yapay zekanın hataları / eksikleri:** Belirgin bir hata olmadı. Yalnızca PLAN'da #77 için "onaylı, merge bekliyor" yazılmıştı; PR aynı gün merge edilince cümle eskidi. Semih'in review'u üzerine "8 Aralık'ta merge edildi" olarak düzeltildi.
- **Bizim müdahalemiz:** Değişen satırları tek tek okudum; PR numaralarını GitHub'daki listeyle karşılaştırdım, § 11'deki zorlukların ekipte gerçekten yaşadıklarımızla uyuştuğunu kontrol ettim.
- **Ders çıkarımı:** Sprint kapanışında "zorluklar" tablosunu ai-log'dan doldurmak kolay oluyor; ai-log'u iş bittiği gün yazmak bu yüzden önemli.

### 2026-12-09 — Özlem: tehdit modeline eksik üç satır (#83)
- **Kim:** Özlem
- **Araç / model:** Claude Code
- **Amaç:** architecture.md § 9'daki tehdit modelinde eksik kalan, bilinçli kabul edilmiş üç riski yazmak: maliyet kötüye kullanımı, çalınan oturum çerezi, silinen içeriğin veritabanında kalması.
- **Prompt (özet):** "#83'ü hazırla: § 9, § 10, ADR-008 ve ADR-005'i oku; her satırı koda bakarak doğrula, kanıt sütununa gerçek AC ve test adlarını yaz; README § 10 ile çelişmesin. Önce metni bana göster."
- **Sonuç:** § 9'a üç satır eklendi. Kodda kontrol edildi: `/chat` ve `/search` giriş istiyor ama istek sınırı yok; çıkış token'ı iptal etmiyor; silinen sayfa aramadan hemen düşüyor (AC-06.1 testi).
- **Yapay zekanın hataları / eksikleri:** Belirgin bir hata olmadı. AC-02.5'in yalnızca giriş denemeleri için tanımlı olduğu, `/chat` ve `/search` için ayrı bir kabul ölçütü olmadığı satırda açıkça belirtildi.
- **Bizim müdahalemiz:** Üç satırı ADR-008 ve README § 10 ile karşılaştırarak okudum, çelişki olmadığını kontrol ettim.
- **Ders çıkarımı:** Bilinçli kabul edilen bir risk de tehdit modeline yazılmalı; yazılmazsa fark edilmemiş bir açık gibi görünür.

### 2026-12-11 — Özlem: README ve Sonar son kontrolü, payım (#87)
- **Kim:** Özlem
- **Araç / model:** Claude Code
- **Amaç:** Kod donmasından önce #87'deki maddeleri kendi payım için kontrol etmek: README § 12'deki kanıt bağlantıları, § 11'de kendi paketimden zorluk satırı, ai-log'umda boş alan, kimlik/içerik/arama belgelerinin kodla uyumu ve Sonar durumu.
- **Prompt (özet):** "#87'yi kontrol et: README'deki bütün bağlantıları ve başlık çapalarını dene, § 12'de bağlantısı olmayan kanıtları bul. ai-log'umda boş alan var mı bak. api-contract'taki kimlik ve arama satırlarını koddaki router ve şemalarla karşılaştır. Önce bulduklarını bana göster."
- **Sonuç:** Belgelerdeki göreli bağlantıların ve başlık çapalarının hepsi çalışıyor. § 12'de "GitHub Insights", "commit geçmişi", "Sonar raporu" ve § numaraları düz yazıydı; tıklanabilir bağlantı yapıldı. § 11'de paketimden iki satır var (7 ve 9), ai-log'umda boş alan yok. Kimlik ve arama uç noktaları sözleşmeyle uyumlu; yalnız boşluktan oluşan arama sorgusu 422 dönüyor. `main`'de Sonar kalite kapısı geçiyor (yeni kodda 0 bulgu, 0 güvenlik noktası).
- **Yapay zekanın hataları / eksikleri:** Belgelerin koddan farklı olduğu yerleri (yapılmayan uç noktalar, `mode=keyword`) Semih'in açık PR'ı (#96) zaten düzelttiği için bu PR'a almadı; ikisi aynı satırları değiştirip çakışmasın diye. Sonar'ın genel A derecelerini ve GitHub güvenlik uyarılarını erişimi olmadığı için kendisi göremedi.
- **Bizim müdahalemiz:** Sonar sayfasındaki genel dereceleri ve GitHub'daki güvenlik uyarıları sekmesini kendim açıp kontrol ettim. Bağlantıları telefondan tıklayarak denedim.
- **Ders çıkarımı:** "Kanıt" sütunundaki düz yazı hoca için kanıt değil; tıklanabilir bağlantı olunca kontrolü kolaylaşıyor.

### 2026-12-15 — Özlem: son incelemedeki giriş, kayıt ve arama bulguları (#103)
- **Kim:** Özlem
- **Araç / model:** Claude Code
- **Amaç:** Semih'in #103'e yazdığı, benim alanıma düşen bulguları düzeltmek: F5 (başarısız arama tekrar denenemiyor), F11 (kayıt sonrası giriş düşerse "zaten kayıtlı"), F12 (arama mesajları ekran okuyucuya duyurulmuyor), B3 (süresi dolmuş oturum testi süreyi sınamıyor), B4 (saklanamayan karakterler 500 veriyor).
- **Prompt (özet):** "#103'teki bulguları oku, her biri için önce kırmızı yanan test yaz, sonra düzelt. F2 Umut'un açık PR'larıyla aynı dosyaya dokunuyorsa bekle. B4'te başlık ve içerik dışında aynı hatanın olduğu başka yer var mı, gerçek PostgreSQL ile dene."
- **Sonuç:** F5: aynı metinle "Ara"ya basınca arama yeniden çalışıyor. F11: kayıt başarılıysa tekrar denemede yalnızca giriş yapılıyor. F12: "Aranıyor…" ve "sonuç yok" `role="status"`, hata `role="alert"`. B3: test kayıtlı kullanıcıya süresi dolmuş token veriyor; süre kontrolü kapatılınca artık kırmızı yanıyor. B4: başlıkta ve içerikte (`props` dahil) NUL karakteri, tek başına surrogate ve `NaN`/sonsuz sayı 422 dönüyor (`TITLE_INVALID`, `CONTENT_INVALID`). Aynı hata kayıtta (e-posta, görünen ad) ve girişte (e-posta) da vardı; onlar da 422/401 oldu. Bütün yeni testler önce kırmızı yandı; PostgreSQL'li testlerde eskiden 500 döndüğü görüldü. F2, Umut'un #113 ve #115'i aynı dosyayı değiştirdiği için ayrı PR'da yapılacak.
- **Yapay zekanın hataları / eksikleri:** B3 testinde ilk denemede eski çerez silinmediği için test yanlış sebeple kırmızı yandı; `cookies.clear()` eklenince düzeldi. B4'ün kabul testinde satırı kısaltırken bir an satır içi öğenin `type` alanını sildi, bu durumda test hatayı yanlış sebeple (tür eksik) yakalayacaktı; geri alındı.
- **Bizim müdahalemiz:** Düzeltmeleri göndermeden önce sohbette okudum; kayıt ve girişteki ek düzeltmeyi kendi alanım olduğu için aynı PR'a almaya karar verdim. F2'yi Umut'un PR'ları merge olana kadar beklettim.
- **Ders çıkarımı:** Bellekteki sahte depoyla çalışan testler veritabanının reddettiği değerleri yakalamıyor; bu tür hatalar ancak gerçek PostgreSQL'li testte görünüyor.

### 2026-12-17 — Özlem: otomatik kayıtta oturum düşünce giriş ekranına dönüş (#103, F2)
- **Kim:** Özlem
- **Araç / model:** Claude Code
- **Amaç:** Semih'in #103'teki F2 bulgusu: Oturumun süresi dolunca ya da başka sekmede çıkış yapılınca açık sayfadaki otomatik kayıt 401 alıyor, ekranda yalnızca "Kaydedilemedi" görünüyor ve kullanıcı giriş ekranına gönderilmiyordu.
- **Prompt (özet):** "F2'yi Umut'un #113 ve #115'i merge olduktan sonra yap: önce kırmızı test, sonra `useAutosave`'deki hata yakalamada oturumu yeniden kontrol ettir. Yanıltıcı test adını da düzelt."
- **Sonuç:** `useAutosave` kayıt hatasında `invalidateSessionOn401` çağırıyor; oturum düşmüşse mevcut akış (AC-02.4) kullanıcıyı giriş ekranına, girişten sonra da aynı sayfaya götürüyor. `EditorPanel.test.tsx`'e test eklendi (düzeltmeden önce kırmızıydı). `queryClient.test.ts`'deki "save or create gets 401" adı, yalnızca mutation'ları sınadığı için "a mutation gets 401" yapıldı. Yeni test `test-strategy.md` § 5'te AC-02.4 satırına eklendi.
- **Yapay zekanın hataları / eksikleri:** Belirgin bir hata olmadı. Oturum düştükten sonra yazılan son değişiklik yine kaydedilemiyor; giriş yapınca sayfa sunucudaki son sürümle açılıyor. Bu, oturumu olmayan bir isteği kaydetmemenin doğal sonucu, ayrıca çözülmedi.
- **Bizim müdahalemiz:** Değişikliği göndermeden önce sohbette okudum; Umut'un aynı dosyayı değiştiren PR'ları merge olana kadar bekletmeye karar verdim.
- **Ders çıkarımı:** Ortak bir hata işleyiciye (MutationCache) güvenen kod, API'yi doğrudan çağıran yerleri kaçırabiliyor; böyle yerlerde aynı işleyiciyi elle çağırmak gerekiyor.

### 2026-12-17 — Özlem: ikinci incelemenin kod bulguları (#103, Ö1–Ö4)
- **Kim:** Özlem
- **Araç / model:** Claude Code
- **Amaç:** Semih'in #103'teki ikinci incelemesinde benim alanıma düşen dört kod bulgusunu düzeltmek: köşeli parantezli bağlantının 500 vermesi (Ö1), şifrede ve blok türü adında tek başına surrogate'ın hâlâ 500 vermesi (Ö2), yalnızca boşluktan oluşan görünen adın kabul edilmesi (Ö3), `/giris?donus=//` ile girişte "Beklenmeyen bir hata" çıkması (Ö4).
- **Prompt (özet):** "Ö1–Ö4'ü #103'teki önerilere göre düzelt; her biri için önce kırmızı test yaz, PostgreSQL'li testleri de çalıştır. PR başlığında 'fix: #103' kullanma, issue erken kapanmasın."
- **Sonuç:** Ö1: `urlsplit`'in `ValueError`'ı yakalanıyor, bağlantı 422 `CONTENT_INVALID` alıyor. Ö2: Kayıtta şifre de saklanabilir metin olarak denetleniyor (422); girişte böyle bir şifre Argon2'ye gitmeden genel 401 alıyor; tür hata mesajlarında ad `!r` ile yazıldığı için yanıt yazılırken düşmüyor. Ö3: Görünen ad kırpılıp 2–50 karakter olarak denetleniyor, etikete "(en az 2 karakter)" eklendi. Ö4: `safeReturnPath` çözülemeyen adreste hata fırlatmak yerine ana sayfaya düşüyor. Yeni testlerin hepsi önce kırmızı yandı; backend 411, frontend 165 test geçiyor.
- **Yapay zekanın hataları / eksikleri:** İlk test çalıştırmasında Docker kapalı olduğu için PostgreSQL'li testler atlanmıştı ve şifre bulgusunun kırmızısı görünmedi; Docker açılıp testler yeniden çalıştırılınca görüldü.
- **Bizim müdahalemiz:** Bu iş için push öncesi onay adımını kaldırdım, değişiklikleri PR'da inceledim.
- **Ders çıkarımı:** Bir hata sınıfını (500 veren karakterler) düzeltirken aynı değerin geçtiği bütün yolları (kayıt, giriş, hata mesajı) baştan listelemek gerekiyor; ilk düzeltmede iki yol kaçmıştı.

### 2026-12-21 — Özlem: teslim öncesi son kontrol (#106)
- **Kim:** Özlem
- **Araç / model:** Claude Code
- **Amaç:** Semih'in #106'ya yazdığı son kontrol listesindeki belge ve kod maddelerini yapmak: README § 9 ve § 10'daki 13 Aralık sayılarını `main`'deki son CI çalışmasıyla güncellemek, sunum cümlesine kaynak eklemek, doküman haritasına `eval/README.md`'yi eklemek, § 11'e kendi paketimden bir zorluk satırı yazmak ve `session.ts`'deki `URL.parse`'ı eski tarayıcılarda da çalışır hâle getirmek.
- **Prompt (özet):** "#106'yı oku, listeyi doğrula. README'deki sayıları `main`'deki son CI logundan al, Docker kapalıyken de testleri çalıştırıp atlanan sayıyı bul. `URL.parse` için önce eski tarayıcıyı taklit eden kırmızı bir test yaz. Göndermeden önce bütün değişiklikleri bana göster."
- **Sonuç:** § 9: backend 418 test (Docker yokken 72'si atlanıyor, 346'sı geçiyor), frontend 178 test (23 dosya), frontend kapsamı satır %100, dal %96,5. § 10'daki Sonar ve güvenlik satırları 21 Aralık'a göre güncellendi. § 11'e 20. satır (NUL ve tek başına surrogate karakterlerinin 500 vermesi, #119, #124). README § 12 ve KURALLAR § 11'de sunum cümlesi "Ders hocası sunumun zorunlu olmadığını bildirdi" oldu; § 14'e `eval/README.md`, `eval/README.md`'de "sunum" yerine "demo". `safeReturnPath` `new URL` + `try/catch` kullanıyor; `URL.parse`'ı olmayan tarayıcıyı taklit eden 3 test eski kodla kırmızı yandı, yeni kodla geçiyor.
- **Yapay zekanın hataları / eksikleri:** Eski tarayıcıyı taklit etmek için ilk denemede `URL.parse`'ı `URL`'nin kendisinden sildi; test ortamında (jsdom) bu fonksiyon üst sınıftan geldiği için silme işe yaramadı ve test eski kodla da geçti. Testin önce kırmızı yanması kontrol edilince fark edildi; fonksiyon `undefined` ile örtülerek düzeltildi. Sonar'ın genel kapsam değerini ve GitHub güvenlik uyarılarını erişimi olmadığı için kendisi göremedi.
- **Bizim müdahalemiz:** Sonar sayfasındaki kapsam değerini ve GitHub'daki güvenlik uyarıları sekmesini kendim kontrol ettim. Değişiklikleri göndermeden önce sohbette okudum.
- **Ders çıkarımı:** Bir testin işe yaradığını görmenin yolu onu önce eski kodla çalıştırmak; yeşil yanan test her zaman doğru şeyi sınamıyor.

### 2026-12-23 — Özlem: v1.0 incelemesinden kalan küçük düzeltmeler (#106)
- **Kim:** Özlem
- **Araç / model:** Claude Code
- **Amaç:** Semih'in `v1.0` incelemesinden sonra #106'ya yazdığı küçük maddeleri tek PR'da kapatmak: README'deki eski durum satırı ve atlanan testleri anlatan cümle, PLAN'daki Sprint 5 PR numaraları, PLAN ve mimari-secimi'nde kalan "sunum" ve "demo" ifadeleri, giriş ekranında `/giris?donus=/.//kotu.com` ile çıkan "Beklenmeyen bir hata".
- **Prompt (özet):** "Semih'in #106'daki son yorumunu oku, maddeleri güncel `main`'den açılan tek dalda yap. Atlanan 72 testin kaçı entegrasyon kaçı kabul, Docker kapalıyken çalıştırıp say. `safeReturnPath` için önce kırmızı yanan test yaz. Göndermeden önce bana göster."
- **Sonuç:** `safeReturnPath` yolu `//` ile başlayan adresi ana sayfaya düşürüyor; `/.//kotu.com` ve `/..//kotu.com` testleri eski kodla kırmızı yandı (sonuç `//kotu.com`), düzeltmeyle geçiyor. Frontend 180 test. Docker kapalıyken atlanan 72 testin 41'i entegrasyon, 31'i kabul testi olduğu sayıldı; README cümlesi buna göre yazıldı. README durum satırı `v1.0`'a, PLAN Sprint 5 satırı (#130 aralıktan çıkarıldı, kapanışa PR #135 eklendi) ve son kontrol bilgisi güncellendi. Semih'in ikinci listesinden: README § 8'e fake modda örnek soruların neden boş döndüğü ve fake modda sonuç veren iki arama, port doluysa ne yapılacağı ve `docker compose down` eklendi; `architecture.md`'deki çakışma uyarısı ekrandaki metinle aynı yapıldı. PLAN'daki risk satırında "demo" yerine "değerlendirme", mimari-secimi'nde "Sunumda kullanılacak ad" yerine "Kısaca adı", "Sunumda gösterilecekler" yerine "Kanıt olarak gösterilebilecekler" yazıldı.
- **Yapay zekanın hataları / eksikleri:** Fake moddaki aramaları Docker olmadığı için uygulamayı açarak değil, değerlendirme setindeki bölümleri aynı fake vektörlerle karşılaştırarak denedi: "araba bakımı" en yüksek 0,22 ile eşiğin (0,25) altında kaldı, "eviren yükselteçte kazanç nasıl bulunur" 0,43 ve "gezi planı" 0,34 ile doğru sayfayı buldu. Bu hata #136'da `URL.parse`'ı değiştirirken de vardı; o zaman yalnızca eski tarayıcı sorununa bakıldığı için görülmedi, Semih'in incelemesi buldu.
- **Bizim müdahalemiz:** Değişiklikleri göndermeden önce sohbette okudum.
- **Ders çıkarımı:** Adres kontrolünde yalnızca adresin hangi siteye gittiğine değil, çözüldükten sonra yolun nasıl başladığına da bakmak gerekiyor; tarayıcı `//` ile başlayan yolu başka site sayıyor.
