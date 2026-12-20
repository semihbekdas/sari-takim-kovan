# Yapay Zeka Kullanım Günlüğü — Umut

> Umut'un (İP-A) kayıtları. Şablon ve kurallar: [README.md](README.md). Kayıtlar tarih sırasıyla, en yenisi en altta.

### 2026-11-20 — Umut: doküman okuma (#2)
- **Kim:** Umut
- **Araç / model:** Claude (claude.ai)
- **Amaç:** İP-A ile ilgili dokümanları (README, KURALLAR, PLAN, architecture, domain-design, ADR-003, ADR-004, ADR-007) okumak ve kendi işlerim (#3 docker-compose + Alembic, #4 frontend iskeleti) öncesi eksikleri görmek.
- **Prompt (özet):** "Bana atanan issue'ları ve ilgili dokümanları anlat; ilk doküman PR'ım için adım adım yardım et."
- **Sonuç:** İP-A kapsamı ve Sprint 1–2 işlerim netleşti. Dokümanlarda Alembic ve qdrant-client kullanılacağı yazıyor ama `backend/pyproject.toml`'da henüz bağımlılık olarak yoklar; Alembic #3'te, qdrant-client #14'te eklenecek.
- **Yapay zekanın hataları / eksikleri:** Önemli bir hata görmedim.
- **Bizim müdahalemiz:** Okundu, doküman değişikliği yok. Eksik bağımlılıkları #3'ün yapılacaklar listesine aldım.
- **Ders çıkarımı:** Kodlamaya başlamadan önce dokümanla repodaki mevcut durumu karşılaştırmak, hangi işin bende olduğunu netleştiriyor.

### 2026-11-20 — Umut: docker-compose ve Alembic (#3, PR #23)
- **Kim:** Umut
- **Araç / model:** Claude (claude.ai)
- **Amaç:** PostgreSQL + Qdrant için `docker-compose.yml`, Alembic kurulumu ve migration testlerini hazırlamak; Docker, WSL ve uv'yi ilk kez kurmak.
- **Prompt (özet):** "#3'ü adım adım yapalım; Docker ve Git'i ilk kez kullanıyorum."
- **Sonuç:** `docker-compose.yml` (kalıcı volume, healthcheck, portlar yalnızca 127.0.0.1), `backend/alembic.ini`, `backend/migrations/`, `tables.py` (naming convention), `tests/conftest.py`'de ortak `postgres_url` / `db_engine` fixture'ı, `test_migrations.py`. 65 test kendi bilgisayarımda Docker ile geçti, `/api/v1/health/ready` 200 döndü.
- **Yapay zekanın hataları / eksikleri:** İlk sürüm issue'daki maddelerin bir kısmını kaçırdı: Qdrant sürümü v1.20.2 yerine v1.20.0'dı, Qdrant'ta healthcheck yoktu, ortak fixture `conftest.py` yerine tek test dosyasındaydı. Kurulumda Docker'ın WSL gerektirdiğini önceden söylemedi; hatayı görünce çözüm adımlarını verdi.
- **Bizim müdahalemiz:** Takım arkadaşımın issue listesiyle yaptığı kontrol bu üç eksiği buldu; ertesi gün düzeltip ayrı commit'ler attım. Semih'in review'undaki "her test temiz veriyle başlasın" önerisini #9'a aldım.
- **Ders çıkarımı:** Yapay zekanın çıktısını PR'dan önce issue'daki "bitti tanımı" maddeleriyle tek tek karşılaştırmak gerekiyor.

### 2026-11-21 — Umut: frontend iskeleti (#4, PR #24)
- **Kim:** Umut
- **Araç / model:** Claude (claude.ai)
- **Amaç:** Vite + React + TypeScript (strict), React Router, TanStack Query; ana yerleşim, tipli API istemcisi, Vite proxy, eslint/prettier ve Vitest.
- **Prompt (özet):** "#4'ü adım adım yapalım."
- **Sonuç:** `frontend/` iskeleti; `src/api/client.ts` hata formatını tek `ApiError` tipine çeviriyor; 10 Vitest testi. Backend açıkken sol menüde "Sunucu: bağlı" göründü (istek Vite proxy'si üzerinden gitti).
- **Yapay zekanın hataları / eksikleri:** API istemcisinde `credentials: "include"` kullandı; Vite proxy ile istekler aynı origin'den gittiği için `"same-origin"` daha güvenli (Semih'in review'u). Sonar'ın PR'da %0 kapsam vermesinin sebebini bulamadı; sebep Sonar ayarıymış, Semih #25'te düzeltti.
- **Bizim müdahalemiz:** Uygulamayı backend kapalıyken ve açıkken elle denedim. `same-origin` düzeltmesi #10'da yapılacak.
- **Ders çıkarımı:** Kalite kapısı düşünce önce kendi kodumu değil, analizin neyi ölçtüğünü kontrol etmek gerekiyor.

### 2026-11-25 — Umut: sayfa domain'i (#9, 1/5, PR #31)
- **Kim:** Umut
- **Araç / model:** Claude (claude.ai)
- **Amaç:** `pages` tablosu `users`'a (#11) bağlı olduğu için #9'u 3 PR'a bölmek; ilk PR'da veritabanından bağımsız `Page` aggregate'ini yazmak.
- **Prompt (özet):** "#9'u yapalım; her adımı neden yaptığımızla birlikte anlat."
- **Sonuç:** `domain/pages.py`: R-03 başlık (boş → "Adsız", > 200 → 422 `TITLE_TOO_LONG`), R-07 sürüm çakışması (409 `VERSION_CONFLICT`), R-10/R-11 kayıtta sürüm artışı ve indeks sayacının sıfırlanması, `index_status`. 18 birim testi, kapsam %100. `api-contract.md`'ye `TITLE_TOO_LONG` eklendi.
- **Yapay zekanın hataları / eksikleri:** İlk açıklaması fazla hızlı ve teknikti; neyin neden yapıldığını adım adım anlatmasını istedim.
- **Bizim müdahalemiz:** Testleri ve CI kontrollerini (ruff, mypy, lint-imports, pytest) kendi bilgisayarımda çalıştırıp sonuçları okudum; PR'ı "Closes" değil "Part of #9" ile açtım ki #9 erken kapanmasın.
- **Ders çıkarımı:** Bağımlılığı olan büyük bir işi, bağımlılık gerektirmeyen parçadan başlayarak bölmek beklerken de ilerlemeyi sağlıyor.

### 2026-11-26 — Umut: pages tablosu ve repository (#9, 2/5)
- **Kim:** Umut
- **Araç / model:** Claude (claude.ai)
- **Amaç:** `pages` tablosunu Özlem'in `users` tablosunun (#34) üstüne kurmak; sayfaları veritabanına yazan/okuyan repository'yi ve Semih'in #23'te önerdiği "her test geri alınan işlem içinde" fixture'ını eklemek.
- **Prompt (özet):** "#9'un 2. parçasını hazırla; #34 merge olmadan da ilerleyebilelim."
- **Sonuç:** `tables.py`'de `pages` (domain-design § 9: FK'ler `ON DELETE CASCADE`, iki kısmi indeks), Alembic migration'ı, `SqlPageRepository` (`add`, `get`, `update`; `update` sürüm kontrolünü `UPDATE … WHERE version = :beklenen` ile tek adımda yapıyor, R-07), `db_connection` fixture'ı, 9 entegrasyon testi (sahiplik R-04, silinmiş sayfa R-08, sürüm çakışması R-07, bilinmeyen kullanıcı FK hatası).
- **Yapay zekanın hataları / eksikleri:** İlk taslakta `PageRepository` port'unu da ekledi; ama port'u kullanan servis henüz yok ("kullanılmayan kod commit'lenmez") ve aynı satırı Semih'in #30'u da değiştiriyordu. Port 3. parçaya, servisle birlikte bırakıldı. Ayrıca Özlem'in dalının #31'den önceki `main`'e dayandığını ilk denemede atladı (import hatası); dala `main` merge edilerek çözüldü.
- **Bizim müdahalemiz:** Testleri kendi bilgisayarımda Docker ile çalıştırdım; PR'ı #34'e bağlı olduğunu belirterek açtım.
- **Ders çıkarımı:** Başkasının dalının üstüne çalışırken önce o dalın hangi `main`'e dayandığına bakmak gerekiyor.

### 2026-11-27 — Umut: sayfa oluşturma ve görüntüleme API'si (#9, 3/5)
- **Kim:** Umut
- **Araç / model:** Claude (claude.ai)
- **Amaç:** Özlem'in giriş PR'ı (#38) gelince `POST /pages` ve `GET /pages/{id}`'yi `CurrentUser` üzerine kurmak; breadcrumb'ı (AC-05.2) eklemek.
- **Prompt (özet):** "#9'un API kısmını hazırla; her adımı neden yaptığımızla anlat."
- **Sonuç:** `PageRepository` ve `PageTransactions` port'ları, `PageService` (R-04: başkasının sayfası ve başkasının üst sayfası 404), istek başına tek veritabanı işlemi (`SqlPageTransactions`), breadcrumb için özyinelemeli sorgu (recursive CTE), 7 kabul + 2 entegrasyon testi.
- **Yapay zekanın hataları / eksikleri:** İlk taslak `PUT`'u da içeriyordu ve 495 satırdı (sınır 400); kaydetme 4. parçaya ayrıldı. Ayrıca önce kodu henüz PR'ı olmayan ve `main` ile çakışan giriş dalının üstüne kurmayı önerdi; Özlem'e PR'ı ne zaman açacağını GitHub'da sorup #38'i bekledik.
- **Bizim müdahalemiz:** #37 ve #38'i Claude ile birlikte inceledim; #37'de Sonar'ı düşüren aynı ifade karşılaştırmasını (S1764) Özlem'e yazdım. Testleri kendi bilgisayarımda Docker ile çalıştırdım.
- **Ders çıkarımı:** PR'ı baştan uç nokta bazında küçük planlamak, sonradan bölmekten kolay.

### 2026-11-27 — Umut: sayfa kaydetme API'si (#9, 4/5)
- **Kim:** Umut
- **Araç / model:** Claude (claude.ai)
- **Amaç:** 3. parçadan 400 satır sınırı yüzünden ayrılan `PUT /pages/{id}`'yi eklemek.
- **Prompt (özet):** "#9'un son parçasını hazırla."
- **Sonuç:** `PageService.update`: R-06 içerik kontrolü, R-07 sürüm kontrolü (eski sürümle 409, içerik ezilmez), kayıtta sürüm artar ve indeks durumu PENDING olur (AC-04.5). 4 kabul testi (AC-04.3, AC-04.4, AC-04.5, başka kullanıcı 404).
- **Yapay zekanın hataları / eksikleri:** Kodu ayırırken 3. parçada kısalttığı açıklama satırları bu parçada eski uzun hallerine geri geldi; fark edip düzeltti.
- **Bizim müdahalemiz:** 409 testinin "ikinci sekme" senaryosunu (aynı sürümle iki kayıt) okuyup gerçek kullanımla karşılaştırdım; testleri kendi bilgisayarımda çalıştırdım.
- **Ders çıkarımı:** Küçük PR'lar review'u da hızlandırıyor: 3. parça birkaç dakikada onaylandı.

### 2026-11-28 — Umut: sayfa ağacı (#9, 5/5)
- **Kim:** Umut
- **Araç / model:** Claude (claude.ai)
- **Amaç:** #9'un son maddesi `GET /pages/tree`: sol menü için kullanıcının silinmemiş sayfaları, `has_children` ve kardeşlerin Türkçe alfabetik sırası (AC-05.1).
- **Prompt (özet):** "#9'da başka ne kaldı? Ağacı hazırla."
- **Sonuç:** `PageRepository.tree` (`ORDER BY title COLLATE "tr-x-icu"`, alt sayfa kontrolü `EXISTS` ile, en fazla 1000 sayfa), `PageService.tree`, `/pages/tree` uç noktası (`/{page_id}`'den önce tanımlı). 2 entegrasyon + 1 kabul testi; 401 testine ağaç da eklendi.
- **Yapay zekanın hataları / eksikleri:** 4. parçayı "4/4" diye adlandırdı (başlıklar 15 Aralık'ta 1/5 … 5/5 olarak düzeltildi, #100); issue'daki listeyi kontrol etmeden #9'un bittiğini varsaymıştı. Issue'yu birlikte okuyunca ağacın eksik olduğu çıktı.
- **Bizim müdahalemiz:** #9'u açıp yapılacaklar listesini PR'larla karşılaştırdım; Türkçe sıralamanın (Cam < Çay < Işık < İz) testte gerçekten denendiğini kontrol ettim; testleri kendi bilgisayarımda çalıştırdım.
- **Ders çıkarımı:** "Bitti" demeden önce issue'daki "Bitti sayılır" listesine madde madde bakmak gerekiyor.

### 2026-11-28 — Umut: değerlendirme seti sayfaları ve soruları (#17)
- **Kim:** Umut
- **Araç / model:** Claude (claude.ai)
- **Amaç:** Ortak RAG değerlendirme setine (`eval/`, #29) kendi 5 kurgusal sayfamı ve 7 sorumu eklemek.
- **Prompt (özet):** "Alanıma yakın, gerçek kişisel bilgi içermeyen 5 konu öner; sayfaları ve soruları taslak olarak hazırla."
- **Sonuç:** `eval/dataset/umut/`: ESP32 sıcaklık projesi, Thevenin/Norton, op-amp devreleri, güneş paneli kurulumu ve kurgusal bir firmada staj notları. `eval/questions/umut.toml`: 3 normal, 2 eş anlamlı, 1 talimat sızdırma (staj sayfasına gizlendi), 1 "bulunamadı" (asenkron motor; hiçbir sayfada geçmiyor, kontrol edildi). `--provider fake` ile betik hatasız çalıştı; her bölüm 350 karakterin altında (sınır 1000).
- **Yapay zekanın hataları / eksikleri:** Sayfaları yapay zeka taslak olarak yazdı; konu seçimi ve teknik doğruluk benim kontrolümde. Sahte (fake) sağlayıcıyla eş anlamlı sorular bulunamadı; bu beklenen bir durum (sahte model kelime benzerliğine bakıyor), gerçek ölçüm Semih'in betiğiyle yapılacak.
- **Bizim müdahalemiz:** Konuları alanımdan (EEM) seçtim; formülleri (Av = −Rf/Rin, Pmax = Vth²/4Rth, RL = Rth) derslerimden kontrol ettim; eş anlamlı soruların sayfadaki kelimelerden gerçekten farklı olduğuna baktım.
- **Ders çıkarımı:** "Bulunamadı" sorusunun konusu başka üyelerin sayfalarında da geçmemeli; tüm sete aranarak seçildi.

### 2026-11-28 — Umut: sol menü sayfa ağacı (#10, 1/2)
- **Kim:** Umut
- **Araç / model:** Claude (claude.ai)
- **Amaç:** Sol menüyü `GET /pages/tree` (#44) ile doldurmak; yeni sayfa ve alt sayfa eklemek (AC-03.1, AC-05.1). Breadcrumb 2. parçada.
- **Prompt (özet):** "#10'u hazırla; 400 satırı geçerse böl."
- **Sonuç:** `api/pages.ts` (`getPageTree`, `createPage`), `PageTree` bileşeni (TanStack Query; sayfa eklenince ağaç yenilenir ve yeni sayfa açılır; oturum yoksa "giriş yap" mesajı), `groupByParent` yardımcısı (`groupPages.ts`) (backend'in Türkçe alfabetik sırasını korur), Semih'in #24'te önerdiği `credentials: "same-origin"` düzeltmesi. 6 yeni Vitest testi.
- **Yapay zekanın hataları / eksikleri:** Önce "bugünlük iş kalmadı" dedi; #10'un da Sprint 2'de bana atanmış olduğunu kontrol etmemişti, "emin misin" diye sorunca fark etti. İlk taslak 454 satırdı; breadcrumb 2. parçaya ayrıldı. Ayrıca aynı klasörde yalnızca büyük/küçük harfle ayrılan `PageTree.tsx` ve `pageTree.ts` dosyalarını oluşturdu; Windows bunları aynı dosya saydığı için testler benim bilgisayarımda 7 hatayla düştü. Yardımcı dosya `groupPages.ts` olarak yeniden adlandırıldı.
- **Bizim müdahalemiz:** Sprint 2'de bana atanmış issue'ları kontrol ettirdim; testleri kendi bilgisayarımda çalıştırdım ve menünün tarayıcıda göründüğünü kontrol ettim.
- **Ders çıkarımı:** "İş bitti" demeden önce sprintte bana atanmış tüm issue'lara bakmak gerekiyor.

### 2026-11-28 — Umut: breadcrumb ve sayfa görünümü (#10, 2/2)
- **Kim:** Umut
- **Araç / model:** Claude (claude.ai)
- **Amaç:** `/pages/:pageId` adresinde açık sayfanın üstünde breadcrumb göstermek (AC-05.2); 1. parçada eklenen sayfaya gidince "bulunamadı" yerine sayfanın açılması.
- **Prompt (özet):** "#10'un 2. parçasını hazırla."
- **Sonuç:** `PageView` bileşeni (`GET /pages/{id}`; breadcrumb'daki üst sayfalar tıklanabilir bağlantı, açık sayfa `aria-current`), 404'te "Bu sayfa bulunamadı." (başkasının sayfası da aynı mesajı alır, R-04). 2 yeni Vitest testi. Editör (BlockNote) Sprint 3'te bu sayfaya eklenecek.
- **Yapay zekanın hataları / eksikleri:** Bu parçada yeni bir hata çıkmadı; 1. parçadaki dosya adı hatasından sonra yeni dosya adlarının Windows'ta çakışmadığı kontrol edildi.
- **Bizim müdahalemiz:** Testleri, lint ve tip kontrolünü kendi bilgisayarımda çalıştırdım.
- **Ders çıkarımı:** Bir özelliği ikiye bölerken ilk parçanın tek başına da tutarlı çalışması gerekiyor (1. parçada yeni sayfa "bulunamadı" ekranına gidiyordu; bu parça onu tamamlıyor).

### 2026-11-30 — Umut: BlockNote editörü ve otomatik kaydetme (#51, 1/2)
- **Kim:** Umut
- **Araç / model:** Claude (claude.ai)
- **Amaç:** Sayfa görünümüne BlockNote editörünü eklemek; yazma durunca 1 sn sonra `PUT /pages/{id}` ile kaydetmek ve "Kaydedildi" göstermek (AC-04.1). 409 uyarısı, indeks durumu ve AC-04.2 etiketi 2. parçada.
- **Prompt (özet):** "#51'i hazırla; 400 satırı geçerse anlamlı yerden böl."
- **Sonuç:** `@blocknote/*` 0.57.0 (MPL-2.0; sürüm ADR-007'deki gibi sabitlendi), yalnızca backend'in kabul ettiği 7 blok türü ve H1–H3 ile kısıtlı şema (`schema.ts`), `PageEditor`, `useAutosave` (1 sn bekleme; aynı anda tek kayıt, kayıt sürerken gelen değişiklik yeni sürümle gönderilir; 409'da kaydetme durur), `updatePage`. 5 yeni Vitest testi; jsdom'da eksik olan `matchMedia` test kurulumuna eklendi. `package-lock.json` değişikliği kütüphane kurulumundan geliyor, elle yazılmadı.
- **Yapay zekanın hataları / eksikleri:** İlk taslakta kaydetme fonksiyonu kendini çağırıyordu; React'ın lint kuralı (`react-hooks/immutability`) hata verdi ve döngüyle yeniden yazıldı. İlk sürüm 420 satıra çıktı; 409 uyarısı ve indeks durumu 2. parçaya ayrıldı. Testlerin gerçekten hata yakaladığını görmek için kod bilerek bozuldu: "aynı anda tek kayıt" ve "409'da dur" satırları silinince ilgili testler düştü.
- **Bizim müdahalemiz:** İzin verilen blok listesini backend'deki `ALLOWED_BLOCK_TYPES` ile karşılaştırdım; testleri ve build'i kendi bilgisayarımda çalıştırdım. Giriş ekranı henüz olmadığı için (Özlem, Sprint 3) editörü tarayıcıda gerçek backend'le deneyemedim.
- **Ders çıkarımı:** Otomatik kaydetmede asıl zorluk zamanlama: üst üste gelen kayıtlar kendi eski sürümümüzle 409'a düşebilirdi.

### 2026-11-30 — Umut: çakışma uyarısı ve indeks durumu (#51, 2/2)
- **Kim:** Umut
- **Araç / model:** Claude (claude.ai)
- **Amaç:** 409'da kullanıcıya sayfanın başka yerde değiştiğini söyleyip yenileme seçeneği sunmak (AC-04.3, arayüz kısmı); sayfada indeks durumunu göstermek (AC-12.1); API'deki geri okuma testini AC-04.2 ile etiketlemek.
- **Prompt (özet):** "#51'in 2. parçasını hazırla."
- **Sonuç:** `EditorPanel`: "İndeks: Güncel / İndeksleniyor / Hata" etiketi; 409'da uyarı kutusu ve "Sayfayı yenile" düğmesi (sayfa yeniden çekilir, editör güncel içerik ve sürümle yeniden kurulur; uyarı metni kaydedilmemiş değişikliklerin kaybolacağını açıkça söyler). 2 yeni Vitest testi; backend kabul testine `AC-04.2` etiketi.
- **Yapay zekanın hataları / eksikleri:** Yenileme mekanizması önce 1. parçadaydı ama orada kullanılmıyordu ("kullanılmayan kod commit'lenmez" kuralı); bu parçaya taşındı. 409 testi, "409'da dur" satırı bozulunca düştüğü görülerek doğrulandı.
- **Bizim müdahalemiz:** Uyarı metnini okuyup kullanıcının ne kaybedeceğini açıkça yazdığını kontrol ettim; testleri kendi bilgisayarımda çalıştırdım.
- **Ders çıkarımı:** Çakışmada içeriği sessizce ezmek yerine kararı kullanıcıya bırakmak gerekiyor.

### 2026-11-30 — Umut: sayfa silme API'si (#52, 1/2)
- **Kim:** Umut
- **Araç / model:** Claude (claude.ai)
- **Amaç:** `DELETE /pages/{id}`: sayfa ve bütün alt sayfaları silinmiş işaretlenir, sürümleri 1 artar (R-08, R-10); başkasının ya da olmayan sayfa 404 (R-04). Arayüz (onay penceresi, menüden kalkma) 2. parçada.
- **Prompt (özet):** "#52'nin backend kısmını hazırla; #36'daki `deleted_at` notunu da kontrol et."
- **Sonuç:** `delete_tree` (özyinelemeli sorgu ile alt sayfalar; indeks deneme sayacı da sıfırlanır ki eski bir başarısızlık vektör silmeyi engellemesin), `PageService.delete`, `DELETE` uç noktası. #36'daki review notu düzeltildi: `update` sorgusuna `deleted_at IS NULL` eklendi; yoksa silinmiş bir sayfaya gelen kayıt `deleted_at`'i NULL yazıp sayfayı geri getirebilirdi. Semih'in AC-06.2 testi elle yazılmış SQL yerine artık gerçek `PageService.delete` ile, alt sayfayla birlikte çalışıyor. 3 entegrasyon + 2 kabul testi.
- **Yapay zekanın hataları / eksikleri:** Testleri doğrulamak için kodu bilerek bozarken ilk denemede yanlış satırı (başka bir sorgunun filtresini) sildi; doğru satır silinince "silinmiş sayfa kaydedilemez" testinin düştüğü görüldü. Sürüm artışı kaldırılınca da vektör silme testi düştü.
- **Bizim müdahalemiz:** Silmenin ağaçtaki kardeş ve üst sayfalara dokunmadığını testte kontrol ettim; testleri Docker ile kendi bilgisayarımda çalıştırdım.
- **Ders çıkarımı:** "Geri alma yok" durumlarında (silinmiş sayfanın kaydedilmesi) korumayı veritabanı sorgusunun kendisine koymak en güvenlisi.

### 2026-11-30 — Umut: arayüzde sayfa silme (#52, 2/2)
- **Kim:** Umut
- **Araç / model:** Claude (claude.ai)
- **Amaç:** Sayfada "Sayfayı sil" düğmesi; onay kutusunda onaylanınca sayfa ve alt sayfaları silinir, sol menüden hemen kalkar (AC-06.1, arayüz kısmı).
- **Prompt (özet):** "#52'nin arayüz kısmını hazırla."
- **Sonuç:** `deletePage` (API istemcisi), `DeletePageButton`: onay kutusu alt sayfaların da silineceğini açıkça söyler; silince kullanıcı üst sayfaya (üst sayfa yoksa ana sayfaya) götürülür, sol menü yenilenir. Hata olursa sayfada kalınır ve "Sayfa silinemedi." yazar. 4 yeni Vitest testi.
- **Yapay zekanın hataları / eksikleri:** İlk taslakta `apiRequest<void>` yazdı; ESLint (`no-invalid-void-type`) hata verdi, `undefined` ile düzeltildi. Testlerin gerçekten hata yakaladığını görmek için kod bilerek bozuldu: menü yenileme satırı silinince ve hep ana sayfaya gidilince AC-06.1 testi düştü.
- **Bizim müdahalemiz:** Sıralamayı kontrol ettim: önce sayfadan çıkılıyor, sonra önbellek temizleniyor; tersi olsaydı açık sayfa kendini yeniden çekip bir anlığına "Bu sayfa bulunamadı." gösterirdi. Testleri kendi bilgisayarımda çalıştırdım.
- **Ders çıkarımı:** Silme gibi geri alınamayan işlemlerde onay metni neyin kaybolacağını (alt sayfalar dahil) açıkça söylemeli.

### 2026-12-02 — Umut: başlık düzenleme ve sayfadan çıkarken kaydetme (#61)
- **Kim:** Umut
- **Araç / model:** Claude (claude.ai)
- **Amaç:** Semih'in #57 incelemesinde bulduğu iki eksik: Sayfa başlığı değiştirilemiyordu (her sayfa "Adsız" kalıyordu); yazdıktan sonra 1 sn dolmadan başka sayfaya geçilirse son değişiklik kayboluyordu.
- **Prompt (özet):** "#61'i hazırla."
- **Sonuç:** Editörün üstünde düzenlenebilir başlık (en çok 200 karakter; boşsa backend "Adsız" yapar, R-03). `useAutosave` artık başlığı ve içeriği aynı `PUT` ile gönderiyor; başlık değişince sol menü yenileniyor, breadcrumb kaydedilen sayfadan güncelleniyor. Bileşen kaldırılırken bekleyen değişiklik beklemeden gönderiliyor; 409 alınmışsa ya da değişiklik yoksa hiçbir şey gönderilmiyor. 5 yeni Vitest testi.
- **Yapay zekanın hataları / eksikleri:** #51'de otomatik kaydetmeyi yazarken çıkışta değişikliğin kaybolacağını gözden kaçırmıştı; başlığı da hep eski değeriyle gönderiyordu. Bunları Semih incelemede yakaladı. Bu sefer kod bilerek bozularak denendi: çıkışta kaydetme, menü yenileme ve başlık gönderme satırları bozulunca ilgili testler düştü. Bir koşulun bozulması hiçbir testi düşürmedi; bakınca o koşulun gereksiz olduğu (kaydetme fonksiyonu zaten aynı kontrolü yapıyor) anlaşıldı ve kaldırıldı.
- **Bizim müdahalemiz:** Silme ve "Sayfayı yenile" durumlarında çıkışta gereksiz kayıt gitmediğini kontrol ettim (409 sonrası kaydetme durmuş oluyor). Testleri kendi bilgisayarımda çalıştırdım.
- **Ders çıkarımı:** İnceleme işe yarıyor: Kendi yazdığımız kodda "kullanıcı sayfadan çıkarsa ne olur?" sorusunu sormamıştık.

### 2026-12-02 — Umut: Sprint 2 kapanışı, README ve PLAN (#56)
- **Kim:** Umut
- **Araç / model:** Claude (claude.ai)
- **Amaç:** Hocanın gördüğü yerlerdeki eskimiş satırları güncellemek: README'deki durum satırı ("Sprint 1" diyordu), § 8'deki "(planlanan)" frontend notu, § 11 "Karşılaşılan zorluklar" ve PLAN § 7 "İlerleme".
- **Prompt (özet):** "#56'yı hazırla; `main`'deki merge'lere ve ai-log'lara dayan."
- **Sonuç:** README durum satırı Sprint 3'e ve `main`'de gerçekten olanlara göre yazıldı; § 8'deki frontend notu kalktı; § 11'e 4 yeni satır (SonarQube'un yeni analiz düzeni, review'larda yakalanan yapay zeka hataları, `True == 1` tuzağı, üst üste kurulu dallar). PLAN § 7'de Sprint 2 "bitti" olarak, merge edilen PR'larla yazıldı; Sprint 3 satırı eklendi.
- **Yapay zekanın hataları / eksikleri:** Her satırı `git log`'daki merge kayıtlarına ve ai-log'lara bakarak yazdı; henüz merge edilmemiş işleri (#63 sohbet, #66 giriş ekranları) "`main`'de" listesine koymamaya dikkat edildi.
- **Bizim müdahalemiz:** Değişen satırları tek tek okudum; README ve PLAN'daki durumun benim bildiğim durumla uyuştuğunu kontrol ettim.
- **Ders çıkarımı:** README hocanın ilk baktığı yer; durumu "planlanan" ile "yapılan"ı karıştırmadan yazmak gerekiyor.

### 2026-12-02 — Umut: güvenlik gözden geçirmesi (#55, Ortak)
- **Kim:** Umut (inceleme); bulguyu Semih issue'ya yazmıştı
- **Araç / model:** Claude (claude.ai)
- **Amaç:** `docs/architecture.md` § 9'daki tehdit modelini kodla tek tek karşılaştırmak, SonarQube ve GitHub güvenlik uyarılarına bakmak, bulunanları düzeltmek ve özeti README § 10'a yazmak.
- **Prompt (özet):** "#55'i yürüt; Semih'in issue'daki bulgusunu da düzelt."
- **Sonuç:** `owner_id` filtreleri, çerez ayarları (`HttpOnly`, `SameSite=Strict`), HTML basılmaması, parametreli SQL ve 422 yanıtlarında girilen değerin geri yazılmaması kodda kontrol edildi; hepsi yerinde. Semih'in bulgusu doğrulandı ve düzeltildi: `Settings`'te geçersiz bir değer görülünce açılıştaki hata mesajı değerin kendisini yazıyordu; `hide_input_in_errors=True` eklendi, birim testi yazıldı. SonarQube Cloud (`main`): 0 açık bulgu, üç derece de A, hotspot 0, kapsam %99,1. GitHub: Dependabot ve kod taraması 0 açık uyarı. Açık kalan: rate limit (Should). Özet README § 10'da.
- **Yapay zekanın hataları / eksikleri:** Test önce yazıldı ve düzeltmeden önce düştüğü görüldü. Testteki bir yorum satırı 100 karakter sınırını aştığı için ruff hata verdi, kısaltıldı. SonarQube ve GitHub sayılarını kendisi göremediği için bana sordu; tabloya ekran görüntülerindeki sayılar yazıldı.
- **Bizim müdahalemiz:** SonarQube Cloud ve GitHub güvenlik sayfalarını kendim açıp sayıları kontrol ettim; testleri kendi bilgisayarımda çalıştırdım.
- **Ders çıkarımı:** Hata mesajları da bir sızıntı yolu olabiliyor; gizli değer taşıyabilecek her yerde girilen değerin mesaja yazılıp yazılmadığına bakmak gerekiyor.

### 2026-12-08 — Umut: `@` sayfa bağlantısı (#79)
- **Kim:** Umut
- **Araç / model:** Claude (claude.ai)
- **Amaç:** Editörde `@` yazınca sayfa seçip bağlantı eklemek, bağlantıya tıklayınca o sayfaya gitmek, silinmiş sayfaya giden bağlantıyı "silinmiş sayfa" diye göstermek (US-07, AC-07.1–07.3).
- **Prompt (özet):** "#79'u hazırla; issue'daki 'Bitti sayılır' maddelerine ve api-contract'taki `@` notuna uy."
- **Sonuç:** Şemaya `pageMention` satır içi türü (props: `pageId`) eklendi. `@` menüsü sayfa listesini ayrı istek atmadan sol menünün `/pages/tree` önbelleğinden alıyor. Bağlantı güncel başlığı gösteriyor; ağaçta olmayan hedef (silinmiş ya da başkasının sayfası) üstü çizili "silinmiş sayfa" olarak görünüyor, tıklanamıyor ve başlığı gösterilmiyor. 4 yeni Vitest testi (`page-mention.test.tsx`); ilk test gerçekten klavyeden `@Norm` yazıp menüden seçiyor.
- **Yapay zekanın hataları / eksikleri:** İlk denemede jsdom'da öneri menüsü açılmadı: BlockNote menünün konumunu `elementFromPoint`, `getClientRects` gibi tarayıcı fonksiyonlarıyla hesaplıyor, jsdom'da bunlar yok. `tests/setup.ts`'e boş değer döndüren yer tutucular eklendi. Bileşen ile yardımcıları aynı dosyaya koyduğu için ESLint (react-refresh) uyardı; dosyalar ayrıldı. Mevcut `PageEditor` testi artık sayfa ağacını okuduğu için `QueryClientProvider` olmadan çalışmadı, düzeltildi.
- **Bizim müdahalemiz:** Testlerin hata yakaladığı kod bilerek bozularak denendi: Tıklama hedefi, silinmiş sayfa kontrolü ve eklenen sayfa kimliği tek tek bozulunca ilgili test düştü. Editörün ürettiği JSON backend'in `PageContent` doğrulamasından geçirildi; kabul edildi ve `mentioned_page_ids()` doğru kimliği buldu. Testleri kendi bilgisayarımda çalıştırdım ve kodu satır satır okudum.
- **Ders çıkarımı:** Başka kullanıcının sayfasına giden bağlantıda başlığı göstermemek, "silinmiş sayfa" ile aynı görünüm sayesinde ek bir uç nokta olmadan bilgi sızıntısını da önlüyor.

### 2026-12-11 — Umut: README ekran görüntüleri (#85)
- **Kim:** Umut
- **Araç / model:** Claude (claude.ai)
- **Amaç:** README § 3'e uygulamanın son hâlinden ekran görüntüleri eklemek: giriş ekranı, sol menü + editör (indeks durumuyla), `@` bağlantısı ve arama sonuçları. Gerçek kişisel veri kullanmamak.
- **Prompt (özet):** "#85'i adım adım yürüt; görüntüleri ben alacağım."
- **Sonuç:** Uygulama kendi bilgisayarımda fake modda çalıştırıldı; uydurma bir demo hesapla kurgusal elektronik notları (Op-Amp, ESP32) oluşturuldu. Dört görüntü `docs/img/` altına kondu, README § 3'e kısa açıklamalarla eklendi. Arama görüntüsünün fake modda alındığı açıklamada yazıyor. `@` bağlantısı gerçek tarayıcıda da denendi: Tıklayınca hedef sayfa açılıyor. "Sayfalarına Sor" görüntüsü fake modda hep aynı sahte cevabı verdiği için gerçek anahtarı olan Semih'ten #85'te istendi; Semih görüntüyü (`docs/img/sor.png`) aynı dala ekledi, README'deki açıklaması sonradan yazıldı.
- **Yapay zekanın hataları / eksikleri:** Arama için önce tek kelimelik "kazanç" sorgusunu önerdi; sonuç gelmedi. Sebebi: Fake embedding kelime örtüşmesine bakıyor, tek kelime uzun bir sayfaya karşı 0,23 puan alıyor ve `SEARCH_MIN_SCORE` eşiği 0,25. Puanları fake embedding koduyla hesaplayıp daha uzun bir sorgu ("eviren yükselteçte kazanç nasıl bulunur", 0,31) önerdi ve sonuç geldi. Görüntüleri kopyalamak için yazdığı komut dosyaların yeniden adlandırıldığını varsaydı, üçü bulunamadı; bunun yerine sohbete gönderdiğim tam çözünürlüklü görüntüleri kırpıp kullandı.
- **Bizim müdahalemiz:** Görüntüleri kendim aldım; "Windows'u Etkinleştir" yazısı giren giriş ekranı görüntüsünü yeniden çektim. Kırpılmış görüntülere ve README metnine baktım; görüntülerde gerçek kişisel veri olmadığını kontrol ettim.
- **Ders çıkarımı:** Fake modda arama gerçek anlamsal arama gibi davranmıyor; README'de bu görüntünün fake modda alındığını açıkça yazmak gerekiyor.

### 2026-12-12 — Umut: README § 11'e zorluk satırı (#87)
- **Kim:** Umut
- **Araç / model:** Claude (claude.ai)
- **Amaç:** #87'deki kendi payım: README § 11 "Karşılaşılan Zorluklar" tablosuna yaşadığım bir zorluğu eklemek ve ai-log'umda boş alan kalmadığını kontrol etmek.
- **Prompt (özet):** "#87'de bana düşeni hazırla; ai-log'umdaki kayıtlara dayan."
- **Sonuç:** § 11'e 15. satır eklendi: Aynı klasörde yalnızca büyük/küçük harfle ayrılan `PageTree.tsx` ve `pageTree.ts` dosyaları Windows'ta çakıştı, yardımcı dosya `groupPages.ts` yapıldı (PR #46). ai-log'umdaki 20 kayıtta boş alan yok.
- **Yapay zekanın hataları / eksikleri:** Bu satırda anlatılan hatayı da yapay zeka yapmıştı (#46 kaydında yazıyor). İlk taslağı #94 merge edilmeden, README'nin eski hâli üzerine hazırladı; bu hâliyle verilseydi #94'teki ekran görüntüleri bölümü silinirdi. Fark edip dosyayı #94 merge edildikten sonra güncel `main`'den yeniden hazırladı.
- **Bizim müdahalemiz:** Satırın #46'daki ai-log kaydıyla ve PR numarasıyla uyuştuğunu kontrol ettim.
- **Ders çıkarımı:** CI Linux'ta çalıştığı için Windows'a özgü sorunları yakalamıyor; ekipte farklı işletim sistemleri olması bu yüzden faydalı.

### 2026-12-15 — Umut: Yapıştırılan içerik backend kurallarına uyduruldu (#102, F1)
- **Kim:** Umut
- **Araç / model:** Claude (claude.ai)
- **Amaç:** #100'deki son incelemenin F1 bulgusu: Editöre e-posta adresi ya da `<h4>`/`<h5>` içeren bir web sayfası parçası yapıştırılınca `mailto:` bağlantısı veya 4–5. seviye başlık oluşuyor, backend bunları reddettiği için (R-06) sayfanın her kaydı 422 alıyordu.
- **Prompt (özet):** "#102'deki F1'i önce kırmızı testle düzelt."
- **Sonuç:** Önce gerçek yapıştırmayı (`fireEvent.paste`) deneyen üç test yazıldı ve üçü de beklenen sebeple kırmızı oldu (seviye 4/5, `mailto:` ve `ftp:` bağlantıları). Düzeltme: BlockNote'un `links.isValidLink` seçeneği yalnızca http/https'e izin veriyor (yapıştırma, HTML içe aktarma ve otomatik bağlantının hepsinde geçerli); 3'ten derin başlıklar değişiklik anında 3. seviyeye indiriliyor. Kurallar `contentRules.ts`'te, birim testleriyle.
- **Yapay zekanın hataları / eksikleri:** Testin ilk hâlinde başlık seviyesine erişim TypeScript'te tip hatası verdi; Vitest bunu yakalamadığı için yalnızca `tsc -b` ile görüldü ve düzeltildi. jsdom'da `ClipboardEvent` olmadığı için yapıştırma testi önce hiç çalışmadı; `tests/setup.ts`'e yer tutucu eklendi.
- **Bizim müdahalemiz:** Testlerin hatayı gerçekten yakaladığı, düzeltme tek tek geri alınarak denendi: `isValidLink` kaldırılınca 2, başlık düzeltmesi kaldırılınca 1 test kırmızı oluyor.
- **Ders çıkarımı:** Şemada yalnızca 1–3. seviye başlık tanımlamak menüyü sınırlıyor ama yapıştırmayı sınırlamıyor; kurallar içeriğin editöre girdiği her yolda uygulanmalı.

### 2026-12-15 — Umut: Kayıt hatası, 409 sonrası yenileme ve sayfa açma (#102, F3, F4, F6, F7, F8)
- **Kim:** Umut
- **Araç / model:** Claude (claude.ai)
- **Amaç:** #100'deki son incelemenin orta ve düşük önemli bulguları: Ağ ya da sunucu hatasından sonra değişikliğin kaybolması (F3), editörün önbellekteki eski sürümle açılması (F4), "409'da yenile" testinin yenilemeyi sınamaması (F6), adres satırındaki geçersiz sayfa kimliğiyle uygulamanın çökmesi (F7), arka plandaki tazeleme başarısız olunca açık editörün ekrandan kalkması (F8).
- **Prompt (özet):** "#102'deki bulguları önce kırmızı testle, küçük PR'lara bölerek düzelt."
- **Sonuç:** İki PR (#113, #114). Her birinde önce kırmızı testler, sonra düzeltme. F3: Hata 409 değilse değişiklik "gönderilmedi" sayılıyor. F4: Sayfa her açılışta tazeleniyor, editör yalnızca tazelenmiş veriyle kuruluyor. F7: Kimlik UUID değilse istek atılmıyor. F8: Veri varsa hata yerine sayfa gösteriliyor.
- **Yapay zekanın hataları / eksikleri:** F6 için yazılan gerçekçi test (sayfayı uygulamadaki gibi önbellekten okuyan panel) beklenmedik şekilde kırmızı çıktı ve gerçek bir hatayı gösterdi: Yenilemeden sonra editör yine eski sürümle kuruluyordu, çünkü önbellek güncellense de bileşene gelen sayfa henüz eskiydi. Bu, F6'nın "test yenilemeyi sınamıyor" bulgusunun arkasındaki asıl hataydı; yenilemede güncel hâl önbellekten okunarak düzeltildi. Ayrıca F7 düzeltmesi, eski testlerde sayfa kimliği olarak kullanılan "n", "v", "abc" gibi değerleri geçersiz kıldı; bu testler gerçek UUID'lerle güncellendi. Workspace'te bir önceki dalın commit'lenmemiş dosyaları yeni dala taşınmıştı; paketlemeden önce fark edilip ayıklandı.
- **Bizim müdahalemiz:** Testlerin hatayı gerçekten yakaladığı, düzeltmeler tek tek geri alınarak denendi. `tests/main.test.tsx` benim bilgisayarımda iki kez 5 sn sınırını aştı; bunu fark edip ayrı bir düzeltme istedim (#115).
- **Ders çıkarımı:** Bileşeni tek başına deneyen bir test, uygulamadaki veri akışını (önbellek ve bileşen güncellemesinin sırası) göremeyebilir; testi gerçek kullanıma yakın kurmak gizli hatayı ortaya çıkardı.

### 2026-12-15 — Umut: Çıkıştan önce kayıt, çift tıklama, silme onayında odak (#102, F9, F10, F12)
- **Kim:** Umut
- **Araç / model:** Claude (claude.ai)
- **Amaç:** #100'deki düşük önemli bulgular: Yazdıktan sonraki 1 sn içinde çıkış yapılınca son değişikliğin kaybolması (F9), alt sayfa "+" düğmesine çift tıklamanın iki sayfa açması (F10), "Sayfayı sil"e basınca klavye odağının kaybolması (F12). Ek olarak Windows'ta zaman aşımına uğrayan `main.test.tsx`.
- **Prompt (özet):** "Kalan küçük bulguları da kırmızı testle düzelt; diğer açık PR'larla çakışmasın."
- **Sonuç:** PR #115. F9: Çıkış önce açık editörlerin bekleyen kayıtlarını gönderiyor ve bitmesini bekliyor (`flushPendingSaves`). F10: Oluşturma sürerken "+" düğmeleri kapalı. F12: Onay açılınca odak "Vazgeç"e, vazgeçince "Sayfayı sil"e geçiyor. `main.test.tsx`'in süre sınırı yalnızca o test için 15 sn yapıldı.
- **Yapay zekanın hataları / eksikleri:** İlk denemede kullanılan bir TypeScript yazımı ESLint'in `no-invalid-void-type` kuralına takıldı; lint'te görülüp düzeltildi. F9'da "süren bir kaydın bitmesini bekleme" kısmını sınayan ayrı bir test yok; mevcut test yalnızca bekleyen değişikliğin çıkıştan önce gittiğini doğruluyor.
- **Bizim müdahalemiz:** Dört PR'ın (#112–#115) birlikte merge edilmiş hâli de denendi: çakışma yok, 159 frontend testi geçiyor.
- **Ders çıkarımı:** Aynı dosyalara dokunan küçük PR'ları birlikte merge edilmiş hâliyle önceden denemek, sırayla merge ederken sürpriz çakışmaları önlüyor.

### 2026-12-15 — Umut: Sprint 4 kapanışı, README ve PLAN (#104)
- **Kim:** Umut
- **Araç / model:** Claude (claude.ai)
- **Amaç:** Sprint 4 ve kod dondurma bitince hocanın gördüğü yerlerdeki eskimiş satırları güncellemek: README'nin başındaki durum satırı, PLAN § 7'deki Sprint 4 satırı ve README § 11'e Sprint 4'te gerçekten yaşanan zorluklar.
- **Prompt (özet):** "#104'ü hazırla; PR listesini ve zorlukları git geçmişinden ve ai-log'dan doğrula."
- **Sonuç:** README durum satırı Sprint 5 (kararlılık haftası) olarak güncellendi. PLAN § 7'de Sprint 4 "✅ Bitti (13 Ara)" oldu ve 7–13 Aralık arasında merge edilen PR'lar `git log` ile listelendi; Sprint 5 "Devam ediyor" yapıldı. § 11'e üç satır eklendi: Docker olmadan kapsamın düşük görünmesi (#98), belgelerin yapılmayan özellikleri anlatması (#96) ve aynı kişinin paralel PR'larının ai-log'da çakışması.
- **Yapay zekanın hataları / eksikleri:** ai-log çakışması satırında önce "11–13 Aralık" yazdı; çakışan merge commit'lerinin tarihlerine bakınca hepsinin 11 Aralık olduğu görüldü ve düzeltildi. Hazırlarken workspace'te önceki dalın commit'lenmemiş dosyaları kalmıştı; fark edilip temizlendi.
- **Bizim müdahalemiz:** Çakışma sayısını tahmin etmek yerine `git merge-tree` ile dallara `main`'in alındığı merge'ler tek tek yeniden denendi; `docs/ai-log/semih.md`'de en az beş çakışma doğrulandı. Diğer iki satırın sayıları Semih'in ai-log kayıtlarından alındı.
- **Ders çıkarımı:** Bir zorluğu "olmuştu" diye yazmadan önce kanıtını git geçmişinde bulmak, satırın hem doğru hem savunulabilir olmasını sağlıyor.

### 2026-12-18 — Umut: Çift tıklama düzeltmesi tamamlandı (#102, F10 / U4)
- **Kim:** Umut
- **Araç / model:** Claude (claude.ai)
- **Amaç:** #102 elle testinde "+" düğmesine çift tıklamanın hâlâ iki alt sayfa açtığı görüldü. #115'teki düzeltmeyi tamamlamak.
- **Prompt (özet):** "Tarayıcıda çift tıklayınca yine iki 'Adsız' sayfa açıldı; önce bunu yakalayan kırmızı test yaz, sonra düzelt."
- **Sonuç:** "+ Yeni sayfa" ve alt sayfa "+" düğmeleri artık çift tıklamanın ikinci tıkını (`event.detail > 1`) yok sayıyor. Yeni test, ilk sayfa ikinci tık gelmeden oluşsa bile tek sayfa açıldığını doğruluyor.
- **Yapay zekanın hataları / eksikleri:** #115'teki düzeltme yalnızca "oluşturma sürerken düğmeyi kapat" yaklaşımıydı. Testte sunucu yanıtı yavaş kurgulandığı için geçti; ancak gerçek uygulamada sunucu hızlı yanıt verince düğme ikinci tıktan önce yeniden açılıyordu. Test, hatanın gerçekte nasıl oluştuğunu sınamıyordu.
- **Bizim müdahalemiz:** Hatayı elle testte ben buldum; Semih de 17 Aralık'taki ikinci incelemesinde (#102, U4) aynı sonuca ulaştı. Yeni testin düzeltme olmadan kırmızı, düzeltmeyle yeşil olduğu denendi; 167 frontend testi ve lint geçiyor.
- **Ders çıkarımı:** Testteki zamanlama varsayımı (sunucu yavaş) gerçeği yansıtmayınca test yanlış güven veriyor; elle test bu yüzden hâlâ gerekli.

### 2026-12-19 — Umut: #102 elle testi ve ikinci inceleme bulguları (U1–U3, U5–U8)
- **Kim:** Umut
- **Araç / model:** Claude (claude.ai)
- **Amaç:** #102'nin elle uçtan uca testini bitirmek ve Semih'in 17 Aralık'taki ikinci incelemesindeki bulguları (U1–U8) düzeltmek. U4 ayrı kayıtta (#126).
- **Prompt (özet):** "Kalan senaryoları adım adım test edelim; U bulgularını önce kırmızı testle, küçük PR'lara bölerek düzelt."
- **Sonuç:** Elle test 6 senaryonun hepsinde geçti; sonuçlar #102'ye yazıldı. Testte U2 ve U3 de gözle görüldü. Dört PR: #127 (U1: bağlantı penceresinden eklenen `mailto:`/`tel:`/şemasız bağlantılar düz metne iniyor), #128 (U2: silinmiş sayfa önbellekten açılmıyor; U3: indeks durumu `PENDING` iken 5 sn'de bir yenileniyor), #129 (U7: çıkış testinin kaydın bitmesini beklediğini sınaması; U8: backend kapalıyken kayıp bilinen sınır olarak yazıldı), #131 (U5: Türkçe harfleri olmayan `inter.css` kaldırıldı, README görüntüleri yenilendi; U6: editör Türkçe).
- **Yapay zekanın hataları / eksikleri:** Bulguların bir kısmı yapay zekanın önceki düzeltmelerinden çıktı. F1'de `isValidLink`'in bağlantının eklendiği bütün yollarda çalıştığını varsaymıştı; bağlantı penceresi bu kontrole uğramıyordu (U1). F8'de "veri varsa hata yerine sayfayı göster" kuralı 404'ü de kapsadığı için silinmiş sayfa eski kopyasıyla açılıyordu (U2). F3'te `useAutosave.ts`'e yazdığı yorum, sayfadan çıkarken başarısız olan kaydın kaybolduğunu söylemiyordu (U8). F9'un testi `await` silinse de geçiyordu (U7; #115 kaydında eksik olarak not edilmişti). U6 testinin ilk hâli boş satır yazısını sayfa HTML'inde arıyordu; BlockNote bu yazıyı CSS kuralı olarak eklediği için test İngilizce metinle de kırmızıydı, yani hiçbir şeyi sınamıyordu. Bu, testin İngilizce hâli denenince fark edildi ve test CSS kurallarını okuyacak şekilde yeniden yazıldı. U5–U6 dalı ilk hâlinde U1 ile aynı test dosyasının sonuna eklediği için çakışıyordu; `git merge-tree` ile görülüp U1'in üzerine yeniden kuruldu.
- **Bizim müdahalemiz:** Elle testi ben yaptım: iki sekmede çakışma uyarısı, silinmiş sayfaya `@` bağlantısı, alt sayfalarıyla silme. U2'yi Semih'in tarif ettiği yoldan (üst sayfayı silip geri tuşuyla alt sayfaya dönerek) tarayıcıda yeniden ürettim; U1 ve U5–U6 düzeltmelerini de tarayıcıda denedim. Her testin düzeltme geri alınınca kırmızı olduğu denendi. ai-log kayıtlarını, paralel PR'larda aynı dosyada çakışmasınlar diye bu ayrı PR'da topladım (#117'deki § 11 satırı 18).
- **Ders çıkarımı:** Bir kuralı "her yerde geçerli" diye kabul etmeden, içeriğin girebildiği her yolu (yapıştırma, pencere, klavye) ayrı ayrı denemek gerekiyor. Bir test, düzeltme yokken kırmızı olduğu görülmeden güvenilir sayılmamalı.

### 2026-12-20 — Umut: Sprint 5 kapanışı ve önbellek bulgusu (#133)
- **Kim:** Umut
- **Araç / model:** Claude (claude.ai)
- **Amaç:** Sprint 5'i README ve PLAN'da kapatmak (#104'teki gibi) ve Semih'in #133 yorumundaki bulguları gidermek: PLAN § 4'te kalan "sunum provaları" ifadesi, README § 7.2'deki Claude Code iddiası ve `useAutosave.ts`'teki önbellek yarışı.
- **Prompt (özet):** "#133'ü hazırla; PR listesini git geçmişinden çıkar, kod bulgusunu önce kırmızı testle düzelt."
- **Sonuç:** İki PR. Kod (#134): kayıt bitince o sayfanın süren okumaları iptal ediliyor (`cancelQueries`), sonra kaydedilen sayfa önbelleğe yazılıyor; yeni test önce kırmızı, sonra yeşil. Belgeler: README durum satırı "Sprint 5 bitti", PLAN § 7'de Sprint 5 satırı merge edilen PR'larla "✅ Bitti", PLAN § 4'te "sunum provaları" yerine "teslim öncesi son kontrol", README § 11'e Sprint 5 satırı (19).
- **Yapay zekanın hataları / eksikleri:** Önbellek yarışını büyük ölçüde yapay zekanın U3 düzeltmesi (#128) tetikliyor: indeks durumu için 5 sn'de bir yapılan okuma, kayıtla aynı anda sürme ihtimalini artırdı; #128 hazırlanırken bu etkileşim düşünülmemişti. Testin ilk hâli de hatayı yakalamadı: `refetchQueries` yalnızca ekranda kullanılan sorguları yeniler, testte sorguyu kullanan bileşen olmadığı için okuma hiç başlamıyordu ve test yeşil kaldı. Okuma doğrudan başlatılınca test beklenen sebeple kırmızı oldu.
- **Bizim müdahalemiz:** README'deki "bir işte Claude Code kullanıldı (Umut)" cümlesini kontrol ettim: Bu projede Claude Code kullanmadım; hep claude.ai'den çalıştım, kodu VS Code'da kendim de düzenledim. Satır buna göre düzeltildi.
- **Ders çıkarımı:** Bir düzeltme yeni bir arka plan işi (zamanlayıcı, tekrar eden istek) ekliyorsa, onun mevcut akışlarla (burada otomatik kayıt) aynı anda çalıştığında ne olacağı ayrıca düşünülmeli.
