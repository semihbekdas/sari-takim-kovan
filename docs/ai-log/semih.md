# Yapay Zeka Kullanım Günlüğü — Semih

> Semih'in (İP-C) kayıtları. Şablon ve kurallar: [README.md](README.md). Kayıtlar tarih sırasıyla, en yenisi en altta.

### 2026-11-16 — Backend iskeleti (İP-C altyapı payı)
- **Kim:** Semih
- **Araç / model:** Claude Code (Claude Opus 5.5)
- **Amaç:** Katmanlı backend iskeletini kurmak: proje yapılandırması (uv), katman klasörleri, import-linter sözleşmeleri, ayarlar, JSON loglama + `request_id`, tek hata formatı, sağlık uç noktaları ve testleri.
- **Prompt (özet):** Ders kriterlerinin kontrol edilmesi ve docs/PLAN.md § 4'teki Sprint 1 görevlerine başlanması istendi.
- **Sonuç:** `backend/` klasörü. 20 test geçti (1 Docker testi Docker kapalı olduğu için atlandı), kapsam %96, ruff + mypy (strict) + import-linter (4/4 sözleşme) temiz.
- **Yapay zekanın hataları / eksikleri ve düzeltmeleri:**
  - İlk taslakta henüz kullanılmayan yapay zeka ve vektör port'ları da vardı → "kullanılmayan kod commit'lenmez" kuralına aykırı ve kapsamı %0 gösteriyordu → kaldırıldı; her port onu ilk kullanan özellikle eklenir.
  - Eşlemesi unutulmuş bir hata tipi 500 ile kendi mesajını döndürüyordu → iç ayrıntı sızdırmasın diye "beklenmeyen hata" gibi ele alındı, testi eklendi.
  - Eski kütüphane yolları uyarı veriyordu (`httpx` → `httpx2`, `testcontainers.postgres` → `testcontainers.community.postgres`) → güncellendi.
  - mypy test modülünü iki farklı adla buluyordu, ruff test fonksiyonunu fazla karmaşık buldu → yapılandırma ve test düzeni düzeltildi.
- **Bizim müdahalemiz:** Yazılan kodu commit edilmeden önce okuyup onayladık. Her sprintte yalnızca o sprintin işlerinin commit edilmesi kuralını koyduk ve iş paketlerinin üç üye arasında dengeli dağılmasına dikkat ettik.
- **Ders çıkarımı:** Otomatik kontroller (lint, tip, mimari, kapsam) yapay zekanın gözden kaçırdığı sorunları hemen yakaladı.

### 2026-11-16 — CI (GitHub Actions) ve SonarQube Cloud
- **Kim:** Semih
- **Araç / model:** Claude Code (Claude Opus 5.5)
- **Amaç:** Her PR'da lint, biçim, tip, mimari kurallar, testler ve kapsamı çalıştıran CI; analizin SonarQube Cloud'a gönderilmesi.
- **Prompt (özet):** PLAN'daki Sprint 1 CI görevi için her PR'da lint, tip, mimari kural, test ve kapsamı çalıştıran bir GitHub Actions işi ve SonarQube Cloud analizi istendi. Tarayıcıdan yapılacak kurulum adımları için yönlendirme istendi.
- **Sonuç:** `.github/workflows/ci.yml`, `sonar-project.properties`, README rozetleri. SonarQube Cloud organizasyonu/projesi ve `SONAR_TOKEN` secret'ı Semih tarafından tarayıcıdan oluşturuldu.
- **Kararlar:** SonarQube'un önerdiği örnek workflow yerine testleri ve kapsamı da içeren tek bir CI işi yazıldı. Action'lar güvenlik için sürüm etiketi yerine sabit commit SHA ile kullanıldı. "Automatic Analysis" kapatıldı (CI analiziyle çakışır).
- **Yapay zekanın hataları / eksikleri:** Bu adımda fark edilmedi; yazdığı CI dosyasındaki güvenlik açığını ilk Sonar analizi yakaladı (bir sonraki kayıt).
- **Bizim müdahalemiz:** SonarCloud tarafındaki kurulumu biz yaptık. Organizasyonu ve projeyi oluşturduk, otomatik analizi kapattık ve ürettiğimiz token'ı GitHub'a gizli değişken olarak ekledik. Token başka hiçbir yerde paylaşılmadı.
- **Ders çıkarımı:** Sonar'ın örnek workflow'unu olduğu gibi almak yerine projeye göre tek bir CI işi yazmak, Sonar'ın test kapsamını da görmesini sağladı. Action'ları commit SHA'sıyla sabitlemek tedarik zinciri riskini azaltır.

### 2026-11-16 — İlk SonarQube analizi: güvenlik C → A
- **Kim:** Semih
- **Araç / model:** Claude Code (Claude Opus 5.5) + SonarQube Cloud
- **Amaç:** PR #1'deki kırmızı kalite kapısının nedenini bulmak ve kodu A seviyesine getirmek.
- **Prompt (özet):** PR #1'deki kırmızı kalite kapısının nedenlerinin bulunması ve kodun A seviyesine getirilmesi istendi.
- **Ne oldu?** PR #1'in ilk analizinde kod koşulları geçti (kapsam %97.2, tekrar %0) ama **güvenlik derecesi C** olduğu için kalite kapısı kırmızı yandı.
- **Yapay zekanın hatası:** Yazdığı CI dosyasında `uv sync` paketlerin kurulum betiklerini çalıştırabiliyordu (`githubactions:S8541`), `uv run` adımları kilitli sürümlerden sapabiliyordu (`S8544`). Ayrıca `lifespan` içinde `yield` sonrası temizlik `try/finally` ile korunmamıştı (`python:S9152`).
- **Düzeltme:** `uv sync --locked --no-build --no-install-project`, `uv run --frozen --no-sync`, kod kaynaktan (`PYTHONPATH=src`) çalıştırıldı; `lifespan` `try/finally` ile sarıldı.
- **Sonuç:** Kalite kapısı geçti: güvenilirlik, güvenlik ve bakım kolaylığı **A**, kapsam %97.2, 0 açık bulgu. CI'da gerçek PostgreSQL ile 21/21 test.
- **Bizim müdahalemiz:** İlk analizin sonucunu Sonar panelinde inceledik ve düzeltmeden sonra kalite kapısının geçtiğini kontrol ettik.
- **Ders çıkarımı:** Ölçüm aracı, yapay zekanın "çalışan ama güvensiz" yazdığı yapılandırmayı yakaladı (ders Bölüm 5 ve 19). README'deki "Zorluklar" tablosuna eklendi.

### 2026-11-16 — Yapay zeka adaptörleri ve fake mod (İP-C)
- **Kim:** Semih
- **Araç / model:** Claude Code (Claude Opus 5.5)
- **Amaç:** ADR-006'daki port'lar (`EmbeddingProvider`, `ChatModel`) ve adaptörleri: Claude (resmi `anthropic` SDK), OpenAI uyumlu API'ler (OpenAI, Gemini, OpenRouter/bge-m3) ve API anahtarı gerektirmeyen fake mod; ayarlara göre doğru adaptörü kuran fabrika.
- **Prompt (özet):** ADR-006'ya göre embedding ve sohbet port'larının, Claude ve OpenAI uyumlu adaptörlerin ve anahtarsız çalışan fake modun yazılması istendi. SDK sürümlerinin kurulu paketten doğrulanması da istendi.
- **Sonuç:** `backend/src/kovan/infrastructure/ai/`, `application/ports/ai.py`. Adaptörler gerçek SDK'larla ama internete çıkmadan (sahte HTTP katmanı) test edildi; 44 test, kapsam %98.
- **Kararlar:**
  - Claude için modelin reddetmesi (refusal) durumunda sunucu taraflı yedek model (`fallbacks="default"`) açık; desteklemeyen modellerde yok sayılır.
  - Claude'da düşünme kapatılamadığı için maliyet `CHAT_EFFORT=low` ile kontrol ediliyor; `CHAT_MAX_TOKENS` düşünme token'larını da kapsadığı için 800 → 4096 yapıldı.
  - SDK sürümleri ezberden değil, kurulu paketin kaynak kodundan doğrulandı (`anthropic` 2.x, `openai` 3.x; ikisi de `httpx2` kullanıyor).
- **Yapay zekanın hataları ve düzeltmeleri:** `.env`'de boş bırakılan `CHAT_EFFORT=` uygulamanın açılmasını engelleyecekti → boş değerler "ayarlanmamış" sayıldı, testi eklendi. Claude mesaj tipleri için mypy belirsizlik hatası → açık tiplerle düzeltildi.
- **Bizim müdahalemiz:** Önceden hazırlanan kayıtlarda ileri sprint işlerine o günün tarihinin yazıldığını fark ettik. Kayıt tarihinin işin commit edildiği gün olması kuralını koyduk ve diğer kayıtları da buna göre düzelttirdik.
- **Ders çıkarımı:** SDK'ların davranışını ezberden değil kurulu paketin kaynak kodundan doğrulamak, sürüm farklarından doğan hataları önledi. Boş bırakılan bir ayarın uygulamayı açtırmaması gibi uç durumlar ancak testle görünür oldu.

### 2026-11-18 — PR #1 review'u: Codex'in 5 uyarısı ve Özlem'in sorusu
- **Kim:** Semih (review: Özlem ve Codex otomatik review'u)
- **Araç / model:** Claude Code (Claude Opus 5.5)
- **Amaç:** PR #1'e gelen Codex uyarılarını ve Özlem'in sorusunu değerlendirmek, haklı olanları düzeltmek.
- **Prompt (özet):** Codex'in 5 uyarısının ve Özlem'in sorusunun tek tek değerlendirilmesi, haklı olanların testle düzeltilmesi istendi.
- **Ne oldu?** PR #1'e Codex otomatik review'u 5 uyarı bıraktı. Özlem review'unda, Docker yokken entegrasyon testinin atlanmasının KURALLAR § 5'teki "`skip` yasak" kuralıyla çeliştiğini sordu ve diğer uyarılara da bakılmasını istedi.
- **Yapay zekanın hataları (review yakaladı):**
  1. Hata loglarına o andaki yerel değişkenler de yazılıyordu (structlog'da `show_locals` varsayılan olarak açık); şifre veya API anahtarı loga düşebilirdi.
  2. 5xx durumlu `HTTPException`'ın ayrıntısı istemciye gönderiliyordu.
  3. Hata veren istekler süre ve durum bilgisiyle loglanmıyordu.
  4. CI'da Docker bozulursa entegrasyon testi atlanıyor, CI yine yeşil yanabiliyordu.
  5. Fork veya Dependabot PR'larında token olmadığı için Sonar adımı CI'ı kırıyordu.
- **Sonuç:** Yerel değişkenler loglanmıyor, SQL hata mesajlarına sorgu parametreleri yazılmıyor (`hide_parameters`). 5xx `HTTPException` genel `INTERNAL_ERROR` döndürüyor. Hata veren istekler 500 olarak loglanıyor. Docker CI'da zorunlu (yoksa test hata veriyor), yerelde atlanıyor; kural metni de buna göre netleştirildi. Sonar analizi secret'ı olmayan PR'larda çalışmıyor. Her düzeltme için, eski kodda düşen bir test eklendi; 27 test geçti (PostgreSQL entegrasyon testi Docker ile çalıştı).
- **Kararlar:** Hatanın mesajı ve satırları loglarda kalıyor (teşhis için gerekli, istemciye hiç gitmiyor); asıl risk olan yerel değişkenler ve SQL parametreleri kaldırıldı.
- **Bizim müdahalemiz:** Codex uyarılarının tek tek düzeltilmesini ve benzer hataların kodun başka yerlerinde de aranmasını istedik. Bir sonraki kayıt bu taramanın sonucudur. Ayrıca repo ayarlarında squash ve rebase ile birleştirmeyi kapattık. PR Özlem'in onayından sonra birleştirildi.
- **Ders çıkarımı:** İnsan review'u ve otomatik review birlikte, yapay zekanın "çalışan ama güvensiz" yazdığı ayrıntıları yakaladı.

### 2026-11-18 — Yapay zeka adaptörleri: repo incelemesi bulguları
- **Kim:** Semih
- **Araç / model:** Claude Code (Claude Opus 5.5), beş ayrı alt ajanla repo incelemesi
- **Amaç:** Yapay zeka adaptörlerini, Codex'in PR #1'de bulduklarına benzer hatalar için baştan incelemek.
- **Prompt (özet):** Yapay zeka adaptörlerinin, Codex'in bulduklarına benzer hatalar için baştan incelenmesi istendi. İnceleme beş ayrı alt ajana bölündü.
- **Yapay zekanın hataları (inceleme yakaladı):**
  1. `EMBEDDING_API_KEY` boşken OpenAI anahtarı, `EMBEDDING_BASE_URL` başka bir sağlayıcıyı gösterse bile oraya gönderiliyordu.
  2. SDK'ların varsayılan 2 yeniden denemesi yüzünden kullanıcı 503'ü ~90 sn sonra görebiliyordu.
  3. Fake embedding "İ" harfini yanlış bölüyordu ("İndeksler" ile "indeksler" hiç benzemiyordu).
  4. Fake sohbet modeli, uygulamanın fake modunda çağrı kaydını sınırsız büyütüyordu.
  5. Yorumlar gerçeği yansıtmıyordu: fabrikanın "composition root'tan çağrıldığı" yazıyordu ama henüz çağrılmıyor; port listesinde var olan `ai` "ileride" diye geçiyordu.
- **Sonuç:** Anahtarlar göreve göre adlandırıldı (`CHAT_API_KEY`, `EMBEDDING_API_KEY`), birinin yerine diğerine düşülmüyor. SDK yeniden denemesi 1'e indirildi. Fake düzeltmeleri ve yorumlar güncellendi. AC-11.5'in adaptör kısmı (zaman aşımında kullanıcıya giden mesaj) teste bağlandı. 56 test geçti.
- **Bizim müdahalemiz:** İnceleme bizim isteğimizle yapıldı. Bulguları okuduk ve düzeltmelerin aynı PR'a eklenmesine karar verdik.
- **Ders çıkarımı:** Bir hata bulunduğunda benzerlerini kodun geri kalanında aramak, tek bir düzeltmeden daha fazla sorun yakaladı. Anahtarın yanlış sağlayıcıya gitmesi böyle bulundu.

### 2026-11-19 — PR #20 review'u: Codex'in 6 uyarısı ve Özlem'in review'u
- **Kim:** Semih (review: Özlem ve Codex otomatik review'u)
- **Araç / model:** Claude Code (Claude Opus 5.5)
- **Amaç:** PR #20'deki Codex uyarılarını ve Özlem'in review'unu ele almak.
- **Prompt (özet):** PR #20'deki Codex uyarılarının ve Özlem'in review'unun ele alınması, her düzeltmenin testle sabitlenmesi istendi.
- **Yapay zekanın hataları (review yakaladı):**
  1. Sohbet adresi boşken SDK'lar ortamdaki `OPENAI_BASE_URL` / `ANTHROPIC_BASE_URL` değişkenini kullanıyordu; anahtar ve sorular Kovan'ın ayarlamadığı bir adrese gidebilirdi (Anthropic tarafını Codex söylemedi, denerken bulundu).
  2. Gemini bir cevabı engellediğinde cevap seçeneği veya mesaj gelmeyebiliyor; kod bu durumda çöküyordu (500).
  3. Claude'un "bağlam penceresi doldu" bitiş nedeni tam cevap gibi işaretleniyordu.
  4. `EMBEDDING_DIM` gibi sayısal ayarlar 0 veya negatif olabiliyordu; hata ancak ilk kullanımda çıkıyordu.
  5. Embedding hatası testi AC-10.5'e bağlı değildi.
  6. Adaptör açıklaması, kullanmadığımız yerel modelleri (LM Studio/Ollama) destekliyormuş gibi yazıyordu.
- **Sonuç:** Adresler her zaman açıkça veriliyor. Engellenen cevap "reddetme", bağlam penceresi dolması "kesildi" sayılıyor. Sayısal ayarlar pozitif olmak zorunda. AC-10.5 etiketi ve kullanıcı mesajı testi eklendi. Yerel model iddiası kaldırıldı. Her biri için test eklendi; 62 test geçti.
- **Bizim müdahalemiz:** Codex ve Özlem'in yorumlarının hepsinin ele alınmasını istedik. Düzeltmeleri kontrol ettikten sonra PR'ı Özlem'in onayıyla birleştirdik.
- **Ders çıkarımı:** Codex'in bir sağlayıcı için söylediği hatanın diğer sağlayıcıda da olup olmadığını denemek, Anthropic tarafındaki aynı eksiği de buldurdu.

### 2026-11-25 — Qdrant vektör indeksi (İP-C, #14)
- **Kim:** Semih
- **Araç / model:** Claude Code (Claude Opus 5.5)
- **Amaç:** `VectorIndex` port'u ve Qdrant adaptörü: koleksiyonu kurma ve doğrulama, sayfa parçalarını yazma, sayfa silme, **yalnızca sahibinin notlarında** arama; `/health/ready`'ye Qdrant kontrolü.
- **Prompt (özet):** #14 için `VectorIndex` port'unun ve Qdrant adaptörünün yazılması, aramanın yalnızca sahibinin notlarında yapıldığının testle gösterilmesi istendi.
- **Sonuç:** `infrastructure/vector/qdrant_index.py`, `application/ports/vector.py`. Testler Docker gerektirmeyen bellek içi Qdrant ile; gerçek sunucu testi Testcontainers ile (CI'da).
- **Kararlar:** Nokta kimlikleri `uuid5(sayfa:parça)` ile deterministik (aynı sayfanın tekrar indekslenmesi kopya üretmez, AC-12.3). Koleksiyon zaten varsa boyutu `EMBEDDING_DIM` ile karşılaştırılır; farklıysa açık hata. Geçici Qdrant hataları (bağlantı, 429, 5xx) `VECTOR_STORE_UNAVAILABLE` (503) olur. Uygulama açılırken Qdrant'a bağlanmaya çalışmaz.
- **Yapay zekanın hataları / eksikleri:** İlk taslak sayfayı yeniden yazarken önce eski parçaları siliyordu; yazma başarısız olursa sayfa aramadan kayboluyordu. Kalıcı hatalar (400, 404) da "geçici kesinti" sayılıyordu. İkisi de kod incelemesinde bulundu.
- **Düzeltme:** Önce yeni parçalar yazılıyor, sonra fazla kalan eski parçalar siliniyor. Yalnızca bağlantı hatası, 429 ve 5xx geçici sayılıyor. Her biri için test eklendi.
- **Bizim müdahalemiz:** Kodu ve testleri okuduk. İncelemede bulunan iki hatanın düzeltildiğini kontrol ettikten sonra PR'ı açtık.
- **Ders çıkarımı:** Yazma sırası gibi hata anındaki davranışlar mutlu yol testleriyle değil, hata senaryosu testleriyle ortaya çıkıyor.

### 2026-11-25 — Değerlendirme seti (Semih'in payı) ve ölçüm betiği (Ortak, #17)
- **Kim:** Semih
- **Araç / model:** Claude Code (Claude Opus 5.5)
- **Amaç:** Değerlendirme setinin biçimini belirlemek, Semih'in payı olan kurgusal sayfaları ve soruları yazmak, embedding modellerini karşılaştıracak betiği hazırlamak.
- **Prompt (özet):** #17 için kurgusal sayfa ve soru biçiminin belirlenmesi, Semih'in 5 sayfası ile 7 sorusunun yazılması ve bir embedding modelini bu setle ölçen bir betik istendi.
- **Sonuç:** `eval/README.md` (herkesin kullanacağı biçim), `eval/dataset/semih/` (5 kurgusal sayfa), `eval/questions/semih.toml` (7 soru: 3 normal, 2 eşanlamlı, 1 notlarda yok, 1 prompt injection), `eval/compare_embeddings.py` (Hit@1, Hit@5, MRR ve "notlarda yok" eşiği için skor). Sayfa kimliği `üye/dosya-adı` (farklı üyelerin aynı adlı dosyaları karışmaz); hatalı soru dosyası açıklayıcı hatayla durur.
- **Gözlem:** Sahte (kelime tabanlı) embedding ile Hit@1 = 0.33; Türkçe ekler ("3NF'de", "değişti/yenilendi") kelime eşleşmesini bozuyor. Gerçek embedding modelinin neden gerekli olduğunu gösteren somut bir ölçüm.
- **Yapay zekanın hataları / eksikleri:** İlk taslak üç modeli üç ayrı hesapla karşılaştırmayı planlıyordu; ödev ölçeğinde gereksiz bulundu (PR #28). Betik artık tek modeli ölçüyor.
- **Bizim müdahalemiz:** Projenin ders için gereğinden kapsamlı olup olmadığını sorguladık. Bunun sonucunda kapsam daraltıldı ve üç modeli ayrı ayrı karşılaştırmak yerine seçilen tek modeli ölçmeye karar verdik.
- **Ders çıkarımı:** Fake embedding'in eşanlamlı sorulardaki başarısızlığı, gerçek embedding modeline neden ihtiyaç olduğunu sayıyla gösterdi. Ödev ölçeğinde kalmak için üç modeli karşılaştırma planı tek modele indirildi.

### 2026-11-26 — İndeksleme servisi ve döngüsü (İP-C, #15, 1. parça)
- **Kim:** Semih
- **Araç / model:** Claude Code (Claude Opus 5.5)
- **Amaç:** ADR-005'teki sürüm işaretli indeksleme servisini ve arka plan döngüsünü yazmak (#15'in ilk parçası).
- **Prompt (özet):** #15'in ilk parçası olarak ADR-005'teki sürüm işaretli indeksleme servisinin ve arka plan döngüsünün yazılması istendi. Henüz olmayan sayfa tablosuna ve parçalama fonksiyonuna port'larla bağlanması istendi.
- **Sonuç:** `application/indexing_service.py`: düzenlemesi bitmiş sayfaları parçalar, embedding'e çevirir, Qdrant'a yazar ve "indekslendi" işaretler; silinmiş sayfaların vektörlerini siler; hata olursa `5 × 2^deneme` sn sonra yeniden denenmek üzere işaretler (R-10, R-11, ADR-005). `infrastructure/index_loop.py`: turu ~5 sn'de bir ayrı bir thread'de çalıştırır; uygulama kapanırken bekleme hemen kesilir. Testler: AC-06.2, AC-12.2, AC-12.4.
- **Kararlar:** Sayfa tablosu ve parçalama fonksiyonu servise yalnızca `PendingPages` ve `Chunker` port'larıyla bağlanıyor; böylece servis `pages` tablosu ve parçalama (#13) gelmeden test edilebiliyor. Adı bilerek "kuyruk" değil: ADR-005'e göre ayrı bir kuyruk yok, bilgi sayfa satırında. SQL uygulaması ve döngünün uygulamaya bağlanması 2. parçada.
- **Yapay zekanın hataları / eksikleri (inceleme ve testler yakaladı):**
  1. Yalnızca dış servis hataları yakalanıyordu; yanlış ayar gibi beklenmeyen bir hatada sayfa işaretlenmiyor, her turda ücretli bir embedding çağrısıyla sonsuza kadar deneniyordu.
  2. İndeksleme sürerken sayfa düzenlenirse eski sürümün hatası yeni sürümün deneme bilgisinin üstüne yazılıyordu.
  3. Bekleme süresi turun başından sayılıyordu; uzun bir zaman aşımından sonra bekleme fiilen sıfıra iniyordu.
  4. Log testi tek başına geçiyor, bütün testlerle birlikte düşüyordu: Başka testlerin ayarladığı log seviyesi genel kalıyordu.
- **Düzeltme:** Beklenmeyen hatada da sayfa "başarısız" işaretleniyor ve hata loglanmak üzere döngüye iletiliyor. Hata bilgisi yalnızca sayfa hâlâ aynı sürümdeyse yazılıyor. Süre hatanın olduğu andan sayılıyor. Test modülü log ayarını kaydedip geri koyuyor. Her biri için test var.
- **Bizim müdahalemiz:** Servisin port'larla ayrılması sayesinde ekip arkadaşlarımızın işlerini beklemeden test yazabildiğimizi gördük ve bu yaklaşımı onayladık. Kodu okuduk, ek değişiklik istemedik.
- **Ders çıkarımı:** Port'lar sayesinde servis, bağlı olduğu tablo ve fonksiyon yazılmadan test edilebildi. Arka plan işlerinde beklenmeyen hatayı da yakalamak, ücretli çağrıların sonsuza kadar tekrarlanmasını önledi.

### 2026-11-27 — PR #29 review'u: Özlem'in 2 notu ve Codex'in 4 uyarısı (#17)
- **Kim:** Semih (review: Özlem ve Codex otomatik review'u)
- **Araç / model:** Claude Code (Claude Fable 5.2)
- **Amaç:** PR #29'daki Özlem'in notlarını ve Codex'in uyarılarını değerlendirip düzeltmek.
- **Prompt (özet):** PR #29'daki Özlem'in notlarının ve Codex'in uyarılarının değerlendirilip düzeltilmesi istendi.
- **Yapay zekanın hataları (review yakaladı):**
  1. `sonar.exclusions` iki ayrı satırda kalıyordu; yalnızca sonuncusu geçerli olduğu için `backend/migrations/**` dışlaması kayboluyordu (Özlem).
  2. Türüyle uyuşmayan soru (ör. `normal` ama `expected_pages = []`) hata vermiyor, sessizce öteki gruba sayılıp metrikleri bozuyordu (Özlem ve Codex).
  3. Arama eşiği için raporlanan skor beklenen sayfanın değil, en yakın sayfanın skoruydu; beklenen sayfa 2.–5. sıradayken eşik yanlış seçilebilirdi.
  4. Betik `backend/` dışında durduğu için `ruff` ve `mypy` kapsamına girmiyordu.
  5. Betik her bölümü tek parça sayıyor; uygulama ise 1000 karakteri aşan bölümü bölüyor. Uzun bir bölümde ölçüm uygulamayı yansıtmazdı.
- **Sonuç:** Dışlamalar tek satırda. Soru türü ile `expected_pages` uyumu kontrol ediliyor. Rapor beklenen sayfaların ortalama ve en düşük skorunu, her soru için de beklenen sayfanın skorunu veriyor. CI'da `ruff` ve `mypy` betiği de denetliyor. 1000 karakteri aşan bölümde betik duruyor; parça boyutunu bu setle ayarlama iddiası ADR-009 ve test stratejisinden çıkarıldı.
- **Bizim müdahalemiz:** Özlem'in notlarını ve Codex'in uyarılarını okuyup hepsinin düzeltilmesini istedik. PR Özlem'in onayıyla birleştirildi.
- **Ders çıkarımı:** Ölçüm betiği de kod gibi lint, tip kontrolü ve review'dan geçmeli. Yanlış raporlanan bir skor eşiğin yanlış seçilmesine yol açabilirdi.

### 2026-11-27 — İndeksleme veritabanına ve uygulamaya bağlandı (İP-C, #15, 2. parça)
- **Kim:** Semih
- **Araç / model:** Claude Code (Claude Opus 5.5)
- **Amaç:** 1. parçadaki indeksleme servisini Umut'un `pages` tablosuna (#36) ve Özlem'in parçalama fonksiyonuna (#39) bağlamak; döngüyü uygulama açılınca başlatmak.
- **Prompt (özet):** İndeksleme servisinin Umut'un `pages` tablosuna ve Özlem'in parçalama fonksiyonuna bağlanması, döngünün uygulama açılınca başlatılması ve gerçek PostgreSQL ile uçtan uca testler istendi.
- **Sonuç:** `infrastructure/db/pending_pages.py` (`SqlPendingPages`: bekleyen sayfaları bulan sorgu, "indekslendi" ve "başarısız" işaretleri), `main.py`'de döngünün başlatılıp kapanışta durdurulması, `INDEXING_ENABLED` ve `INDEX_SETTLE_SECONDS` ayarları. Uçtan uca entegrasyon testleri gerçek PostgreSQL ile: düzenleme bitince tek embedding çağrısı (AC-12.4), artan beklemeyle 5 deneme ve "Hata" durumu (AC-12.2), silinen sayfanın vektörlerinin temizlenmesi (AC-06.2).
- **Kararlar:** Sayfa içeriği `PageContent`'e sorgu sırasında değil servis içinde, sayfa sayfa çevriliyor: Kurallar sonradan sıkılaşırsa eski bir sayfa yalnızca kendisini "başarısız" yapar, bütün indekslemeyi durdurmaz. Qdrant koleksiyonu açılışta değil ilk turda kuruluyor; Qdrant kapalıyken de uygulama açılıyor. Testlerde döngü kapalı (`INDEXING_ENABLED=false`), testler turu kendisi çalıştırıyor.
- **Yapay zekanın hataları / eksikleri:** İlk planda sorgu, satırları doğrudan `PageContent`'e çevirecekti; tek bir geçersiz sayfa her turda hata verip bütün indekslemeyi durdururdu. Kod yazılmadan önce fark edildi; bu durumun testi eklendi.
- **Review'da bulunanlar (Codex, PR #42):** (1) "İndekslendi" ve "başarısız" işaretleri sayfayı yalnızca kimliğiyle buluyordu; "her veri erişimi `owner_id` ile" kuralına uymuyordu. (2) Döngü kapalıyken de embedding sağlayıcısı kuruluyordu; gerçek sağlayıcı seçili ve anahtar boşsa uygulama açılmıyordu. İkisi düzeltildi, testleri eklendi.
- **Bizim müdahalemiz:** Değişikliği Özlem ve Umut'un incelemesine açtık ve ikisinin de onayından sonra birleştirdik.
- **Ders çıkarımı:** Tek bir bozuk kaydın bütün işi durdurmaması için dönüşüm toplu değil kayıt kayıt yapılmalı. `owner_id` kuralı yalnızca okumalarda değil, işaretleme sorgularında da uygulanmalı.

### 2026-11-30 — Parça getirme servisi (İP-C, #48)
- **Kim:** Semih
- **Araç / model:** Claude Code (Claude Opus 5.5)
- **Amaç:** Anlamsal arama (#54) ve "Sayfalarına Sor"un (#49) ortak kullanacağı parça getirme adımını tek yerde yazmak; Özlem'in araması buna bağlı olduğu için sprintin ilk işi.
- **Prompt (özet):** #48 için arama ve sohbetin ortak kullanacağı parça getirme servisinin yazılması, eşiğin tek yerde uygulanması ve silinen sayfaların hemen elenmesi istendi.
- **Sonuç:** `application/retrieval_service.py` (`RetrievalService`), `application/ports/retrieval.py` (`ChunkRetriever`, `LivePages`), `infrastructure/db/live_pages.py` (`SqlLivePages`), `SEARCH_MIN_SCORE` ayarı; servis container'a bağlandı (`container.retrieval`).
- **Kararlar:** Benzerlik eşiği arama ve sohbette ayrı ayrı değil, serviste tek yerde uygulanıyor. Qdrant sonuçları PostgreSQL'den doğrulanıyor: Silinen sayfa, indeksleme vektörlerini temizlemeden önce bile aramadan hemen düşüyor (AC-06.1, AC-10.4) ve başlık güncel hâliyle geliyor. Embedding sağlayıcısı artık her durumda kuruluyor: #42'de döngü kapalıyken kurulmuyordu, ama arama da embedding kullandığı için bu ayrım kalktı; gerçek sağlayıcı seçili ve anahtar boşsa uygulama açılırken anlaşılır hatayla duruyor. `RAG_TOP_K` onu kullanan #49'a bırakıldı.
- **Yapay zekanın hataları / eksikleri:** Bu adımda review öncesi belirgin bir hata görülmedi. Testlerde skorların kesin bilinmesi için sahte bir indeks yerine bellek içi Qdrant ve elle seçilmiş iki boyutlu vektörler kullanıldı.
- **Bizim müdahalemiz:** Özlem'in arama sonuçlarının gruplanması ve embedding sağlayıcısıyla ilgili sorularını cevapladık. PR açıklamasını sadeleştirdik ve Özlem'in onayından sonra birleştirdik.
- **Ders çıkarımı:** Türetilmiş bir indeksin sonucuna doğrudan güvenmek yerine asıl veritabanından doğrulamak, silme anında tutarlılık sağladı. Aynı doğrulamanın sürüm için de gerektiği sonradan görüldü (4 Aralık kaydı).

### 2026-11-30 — "Sayfalarına Sor" backend (İP-C, #49)
- **Kim:** Semih
- **Araç / model:** Claude Code (Claude Opus 5.5)
- **Amaç:** `POST /chat`: Soruya, kullanıcının yalnızca kendi notlarından kaynak gösteren cevap (US-11).
- **Prompt (özet):** #49 için `POST /chat`'in yazılması istendi: Cevap yalnızca kullanıcının notlarına dayanmalı, kaynak göstermeli, notlarda yoksa "bulamadım" demeli ve notlardaki talimatları uygulamamalı.
- **Sonuç:** `application/prompting.py` (sistem talimatı, `<context>` içinde veri olarak verilen notlar, `[n]` atıflarının ayıklanması), `application/chat_service.py`, `api/routers/chat.py` ve şemaları, `RAG_TOP_K` ayarı. Kabul testleri: kaynaklı cevap (AC-11.1), ilgili not yoksa model çağrılmadan "bulamadım" (AC-11.2), model kapalıyken 503 (AC-11.5); birim testleri: prompt injection (AC-11.4), uydurma atıfın atılması (AC-11.6).
- **Kararlar:** Notlardaki `<`, `>` ve `&` kaçışlanıyor; bir not `</context>` yazsa bile ayraçların dışına çıkıp talimat gibi görünemiyor. Hiç geçerli kaynak göstermeyen cevap kullanıcıya verilmiyor (R-13). Benzerlik eşiği #48'de parça getirme servisine taşındığı için sohbet servisinden çıkarıldı.
- **Yapay zekanın hataları / eksikleri:** Prompt ve atıf kodunun ilk taslağı 16–22 Kasım'da yazıldı. 22 Kasım'daki incelemede (Claude ve Codex CLI) iki hata bulundu: Atıf ayıklayıcı kod bloklarındaki `liste[0]` gibi ifadeleri de atıf sanıp siliyordu, yan yana atıfları (`[1][2]`) bozuyordu. İkisi düzeltildi, testleri var. 2 Aralık'ta SonarCloud bir sorun daha buldu: Atıfı önündeki boşlukla birlikte yakalayan düzenli ifade, uzun boşluk dizilerinde geri izlemeye (backtracking) düşüyordu; 50.000 boşluklu bir cevabı temizlemek 6 saniye sürüyordu. Boşluk ifadeden çıkarılıp kodda siliniyor, aynı girdi artık milisaniyenin altında; bunu ölçen bir test eklendi. 3 Aralık'ta Umut'un review'u bir uç durum buldu: Model "bulamadım" cümlesinin sonuna kaynak eklerse cevap `found=True` dönüyor ve arayüzde mesajın altında kaynak görünüyordu. Temizlenmiş cevap bu cümleyle başlıyorsa artık bulunamadı sayılıyor; iki biçim için test eklendi.
- **Bizim müdahalemiz:** Umut'un incelemede bulduğu uç durumu testle düzelttirdik. Model bulamadım deyip yine de kaynak eklerse cevap artık bulunamadı sayılıyor. PR Umut'un onayından sonra birleştirildi.
- **Ders çıkarımı:** Prompt injection'a karşı en etkili önlem, notları modele talimat değil veri olarak vermek ve kaynak göstermeyen cevabı hiç vermemek oldu. Düzenli ifadelerin performansı da test edilmeli.

### 2026-12-01 — Gerçek modelle ölçüm, eşik ve sohbet modeli seçimi (Ortak, #17)
- **Kim:** Semih
- **Araç / model:** Claude Code (Claude Opus 5.5)
- **Amaç:** Üç üyenin değerlendirme setiyle seçilen embedding modelini gerçek API'de ölçmek, arama eşiğini ve "Sayfalarına Sor"un sohbet modelini seçmek.
- **Prompt (özet):** Değerlendirme setinin gerçek API ile ölçülmesi, eşiğin ölçüme göre seçilmesi ve sohbet modeli seçeneklerinin fiyat ve kullanım ömrü açısından karşılaştırılması istendi.
- **Sonuç:** `text-embedding-3-small` ile Hit@1 = Hit@5 = MRR = 1,00 (21 soru). Eşik 0,25 (#62). Sohbet modeli `gpt-6-luna`; aynı 21 soruda "Sayfalarına Sor" 21/21 doğru (kaynaklı cevap, "bulamadım", prompt injection). Sonuçlar ADR-006'da ve README'de.
- **Yapay zekanın hataları / eksikleri:** (1) Eşiğin ilk değeri (0,35) ölçümden önce tahminle konmuştu; ölçüm AC-10.1'in örneğini ("araba" sorusu → "Otomobil Servis Notları", skor 0,267) elediğini gösterdi. (2) Claude sohbet modeli olarak önce `gpt-5-mini`'yi önerdi ve denedi; OpenAI'ın resmî sayfası kontrol edilince bu modelin 11 Aralık 2026'da, yani sunumdan önce kapatılacağı görüldü ve `gpt-6-luna`'ya geçildi.
- **Bizim müdahalemiz:** Sohbet modeli için Claude ve GPT seçeneklerini karşılaştırdık. Embedding ve sohbetin tek anahtarla çalışması için OpenAI'ı seçtik ve deneme bütçesini 3 dolarla sınırladık. Anahtarı yalnızca yerel ortam dosyasına kendimiz girdik ve repoya gitmediğini kontrol ettik.
- **Ders çıkarımı:** Tahminle konan parametreler ölçümle değişebiliyor. Model seçerken sağlayıcının kullanımdan kaldırma takvimine de bakmak gerekiyor.

### 2026-12-02 — "Sayfalarına Sor" ekranı (İP-C, #50)
- **Kim:** Semih
- **Araç / model:** Claude Code (Claude Opus 5.5)
- **Amaç:** #49'daki `POST /chat` için arayüz: soru kutusu, cevap ve tıklanabilir kaynaklar (US-11).
- **Prompt (özet):** #50 için "Sayfalarına Sor" ekranının yazılması istendi. Kaynak numaraları tıklanınca ilgili sayfa açılmalı, cevap HTML olarak basılmamalı.
- **Sonuç:** `api/chat.ts`, `features/chat/ChatPage.tsx` (`/chat` adresi, sol menüde "Sayfalarına Sor" bağlantısı), `features/chat/splitAnswer.ts` (cevabı düz metin ve `[n]` kaynak parçalarına bölen saf fonksiyon). Vitest: kaynak tıklanınca sayfanın açılması (AC-11.1), "bulamadım" mesajı (AC-11.2), yapay zeka kapalıyken anlaşılır mesaj (AC-11.5), oturum yokken giriş uyarısı, boş sorunun gönderilmemesi.
- **Kararlar:** Cevap HTML olarak değil düz metin olarak basılıyor; yalnızca kaynak listesinde karşılığı olan `[n]` bağlantıya dönüşüyor. Enter soruyu gönderiyor, Shift+Enter yeni satır açıyor. Tek soru-cevap gösteriliyor; sohbet geçmişi (US-13) Should olduğu için bu işe girmedi.
- **Yapay zekanın hataları / eksikleri:** İlk taslakta `useMutation({ mutationFn: askQuestion })` yazılmıştı. TanStack Query bu fonksiyona sorunun yanında ikinci bir bağlam argümanı da veriyor; testler `askQuestion`'ın beklenmeyen argümanla çağrıldığını yakaladı, çağrı açık yazıldı. Codex review'u üç eksik daha buldu, üçü de testle düzeltildi: (1) Kod içindeki `items[1]` gibi ifadeler de kaynak bağlantısına dönüşüyordu; artık backend gibi kod bölgeleri atlanıyor. (2) Cevap gelince kutudaki metin değiştirilirse cevabın hangi soruya ait olduğu belli olmuyordu; gönderilen soru cevabın üstünde gösteriliyor. (3) Klavye yöntemiyle (IME) yazarken birleştirmeyi onaylayan Enter yarım soruyu gönderiyordu; birleştirme sürerken Enter yok sayılıyor.
- **Bizim müdahalemiz:** Codex'in incelemede bulduğu üç eksiği tek tek kontrol ettik ve hepsinin testle düzeltilmesini istedik. Ekranı gerçek uygulamada deneyerek kaynak numaralarının doğru sayfayı açtığını gördük.
- **Ders çıkarımı:** Kütüphanelerin fonksiyonlara beklenmedik argüman geçirebildiği testle yakalandı. Klavye giriş yöntemi (IME) gibi ayrıntılar otomatik review sayesinde fark edildi.

### 2026-12-04 — Kalite kontrolü: build, Sonar test kapsamı ve paket güvenliği (İP-C)
- **Kim:** Semih
- **Araç / model:** Claude Code (Claude Opus 5.5)
- **Amaç:** Kod dondurmadan önce build, kod kalitesi araçları, SonarQube yapılandırması ve paket güvenliğini baştan kontrol etmek.
- **Prompt (özet):** Kod dondurmadan önce build, kod kalitesi araçları, Sonar yapılandırması, testler ve paket güvenliğinin baştan kontrol edilmesi ve önerilerin uygulanması istendi.
- **Sonuç:** CI'a frontend üretim build'i eklendi. Sonar'ın frontend testlerini test dosyası sayması için bir ayar eklendi. Bu ayarın etkisiz olduğu ertesi gün anlaşıldı (5 Aralık kaydı). npm denetiminin bulduğu kritik uyarı (eslint'in dolaylı bağımlılığı cross-spawn) kilit dosyası güncellenerek kapatıldı. Python paketlerinde pip-audit bilinen açık bulmadı.
- **Kararlar:** Paket denetimi CI'a eklenmedi. Yeni bir uyarı kod dondurmaya yakın bir günde ilgisiz PR'ları kırmızıya çevirebilir. Bunun yerine Dependabot'un otomatik güvenlik PR'ları açıldı. Büyük frontend paketi için kod bölme yapılmadı, build yalnızca uyarı veriyor.
- **Yapay zekanın hataları / eksikleri:** Önceki kontrollerde CI'ın frontend build'ini hiç çalıştırmadığı ve Sonar'ın frontend testlerini uygulama kodu saydığı gözden kaçmıştı. İkisi bu kontrolde metrikler tek tek doğrulanırken bulundu. Build adımı ilk olarak `npx vite build` diye yazıldı. SonarCloud bunu PR'da güvenlik bulgusu olarak işaretledi, çünkü npx gerektiğinde paket indirip kurulum betiklerini çalıştırabiliyor. Adım projenin kendi betiğini çalıştıran `npm run build` ile değiştirildi.
- **Bizim müdahalemiz:** Kontrolün kapsamını biz belirledik ve önerilen ayar değişikliklerini onayladık. Dal korumasında frontend kontrolünü zorunlu yaptık ve Dependabot güvenlik güncellemelerini açtık.
- **Ders çıkarımı:** CI'da çalışmayan bir adım hiç kontrol edilmemiş demektir. Workflow'larda `npx` yerine projenin kendi betiğini çağırmak daha güvenli.

### 2026-12-04 — Aramada eski sürümün parçalarının elenmesi (İP-C, #48'in düzeltmesi)
- **Kim:** Semih
- **Araç / model:** Claude Code (Claude Opus 5.5)
- **Amaç:** Bağımsız bir incelemede bulunan açığı kapatmak. Parça getirme Qdrant'tan gelen parçalarda yalnızca sayfanın silinip silinmediğine bakıyordu, parçanın hangi sürümden geldiğine bakmıyordu.
- **Prompt (özet):** Başka bir ajanın tutarsızlık ve güvenlik analizindeki bulguların koda karşı doğrulanması ve belgelerde karşılığı olmayan bulgunun düzeltilmesi istendi.
- **Sonuç:** `VectorHit` artık parçanın sayfa sürümünü taşıyor, `LivePages.find` sayfanın güncel başlığını ve sürümünü döndürüyor, `RetrievalService` sürümü tutmayan parçaları eliyor. Birim testi eski sürümün elendiğini, entegrasyon testi düzenlenen sayfanın eski metninin yeniden indekslemeden önce bulunmadığını ve indekslemeden sonra yeni metnin bulunduğunu gösteriyor (AC-10.3). ADR-005 madde 6 ve architecture.md § 5.3 güncellendi.
- **Kararlar:** Sürümü tutmayan parça tamamen eleniyor. Bunun bedeli, düzenlenen sayfanın yeniden indekslenene kadar (~10–30 sn) aramada çıkmaması. Buna karşılık eski metin hiçbir zaman gösterilmiyor ve dil modeline gönderilmiyor. Yalnızca indekslemesi başarısız olan sayfaları elemek daha karmaşık olurdu ve normal gecikme süresince eski metni yine gösterirdi.
- **Yapay zekanın hataları / eksikleri:** #48'deki ilk tasarım, Qdrant sonuçlarını PostgreSQL'den doğrulama fikrini yalnızca silme için uygulamıştı. İndeksleme 5 denemede başarısız olursa kullanıcının sildiği bir satır, sayfa yeniden düzenlenene kadar aramada görünüp sohbette modele gidebiliyordu. Parçanın sürümü zaten Qdrant'a yazılıyordu ama okunmuyordu.
- **Bizim müdahalemiz:** Başka bir ajanın analizindeki bulguları tek tek kodla karşılaştırdık. Dört bulgudan yalnızca bunun belgelerimizde karşılığı olmadığını gördük. Düzeltmenin bedelini değerlendirip sürümü tutmayan parçaların tamamen elenmesine karar verdik.
- **Ders çıkarımı:** Bir doğrulama fikri bir durum için uygulandığında, benzer durumlar için de uygulanıp uygulanmadığına bakılmalı.

### 2026-12-05 — Sonar ayarının main'de doğrulanması ve Dependabot PR'larında analiz (İP-C)
- **Kim:** Semih
- **Araç / model:** Claude Code (Claude Opus 5.5)
- **Amaç:** #73 merge edildikten sonra Sonar'ın frontend testlerini gerçekten test dosyası sayıp saymadığını main'deki analizde kontrol etmek. PR analizinde yalnızca değişen dosyalar göründüğü için bu kontrol PR'da yapılamamıştı. Aynı gün Dependabot'un açtığı ilk güvenlik PR'ının (#77) neden merge edilemediğini bulmak.
- **Prompt (özet):** #73 merge edildikten sonra Sonar ayarının main'de gerçekten işe yarayıp yaramadığının kontrol edilmesi ve Dependabot PR'ının neden takıldığının bulunması istendi.
- **Sonuç:** Ayar işe yaramamıştı. Tarayıcı logunda `sonar.test.inclusions` için "etkisi yok" uyarısı vardı ve Sonar'ın dosya listesinde frontend testleri hâlâ kod olarak görünüyordu. Etkisiz ayar kaldırıldı, `sonar-project.properties`'teki açıklama gerçek duruma göre yazıldı ve önceki kayıttaki cümle düzeltildi. #77'nin takılma sebebi CI'daki bir istisnaydı. Dependabot PR'larına normal secret'lar verilmediği için Sonar adımı bu PR'larda atlanıyordu, bu yüzden dal korumasındaki zorunlu Sonar kontrolü hiç gelmiyordu. Sonar token'ı repo ayarlarında Dependabot secret'ı olarak da tanımlandı ve istisna kaldırıldı.
- **Kararlar:** Frontend testlerini test olarak saydırmak için başka bir yol aranmadı. Kapsam koşulu frontend için zaten kapalı ve üç kalite derecesi de A olduğu için bu sınıflandırma kalite kapısını etkilemiyor. Dependabot PR'larını dal korumasını atlayarak merge etmek yerine onları da aynı kontrollerden geçirmeyi seçtik. Token yalnızca SonarCloud'da geçerli ve CI paketlerin kurulum betiklerini çalıştırmıyor.
- **Yapay zekanın hataları / eksikleri:** Ayar önerilirken SonarQube Cloud'un yeni analiz düzeninde çalışıp çalışmadığı kontrol edilmemişti. Aynı düzenin `sonar.sources` ayarını yok saydığı Sprint 1'de yaşanmıştı (README § 11, 5. satır). Sonuç doğrulanmadan kayda geçirilmişti. Dependabot güvenlik PR'ları açılırken de CI'daki istisnanın zorunlu kontrolle çakışacağı fark edilmemişti.
- **Bizim müdahalemiz:** Değişikliğin main'de doğrulanmasını iş listesine biz koymuştuk. Kontrol bu sayede yapıldı ve yanlış kayıt düzeltildi. Dependabot için yeni Sonar token'ını SonarCloud'da biz ürettik ve GitHub'a kendimiz ekledik.
- **Ders çıkarımı:** "Ayarı ekledik" ile "ayar çalışıyor" aynı şey değil. Yapılandırma değişiklikleri sonuç üzerinde doğrulanmadan belgeye yazılmamalı.

### 2026-12-07 — "Sayfalarına Sor" ölçüm betiği (İP-C, #82)
- **Kim:** Semih
- **Araç / model:** Claude Code (Claude Opus 5.5)
- **Amaç:** README'deki "Sayfalarına Sor" sonuçlarının (doğru kaynak, "bulamadım", prompt injection) repodaki bir betikle yeniden üretilebilmesi. 1 Aralık'taki ölçüm repoya girmeyen geçici bir betikle yapılmıştı.
- **Prompt (özet):** README'deki "Sayfalarına Sor" sonuçlarını üreten, cevapları otomatik puanlayan ve CI'da anahtarsız çalışan bir betik istendi. Gerçek modelle ölçüm ayrı bir işe bırakıldı.
- **Sonuç:** `eval/check_chat.py` 21 soruyu uygulamanın kendi sohbet akışından geçiriyor. Parça getirme, eşik, prompt ve kaynak temizleme uygulamadaki kodun kendisi, yalnızca PostgreSQL ve Qdrant yerine bellek içi karşılıkları kullanılıyor. Soru dosyalarındaki `must_not_contain` alanı artık okunuyor. Betik CI'da fake modda çalışıyor. Gerçek modelle son ölçüm #84'te yapılacak.
- **Kararlar:** Sayfa ve soru okuyucusu `compare_embeddings.py` ile ortak, iki betik aynı biçimi kullanıyor. Eşik, parça sayısı ve modeller uygulamanın ayarlarından okunuyor, böylece bir ayar değişirse ölçüm de onu kullanıyor. Gerçek modelle ölçüm CI'a konmadı, çünkü ücretli ve anahtar istiyor.
- **Yapay zekanın hataları / eksikleri:** Codex incelemede iki eksik buldu. Betik, model cevap üretemediğinde dönen "Bu soruya cevap üretilemedi." sonucunu da doğru bir "bulamadım" sayıyordu ve bu, sonucu olduğundan iyi gösterebilirdi. Artık yalnızca gerçek "bulamadım" cevabı sayılıyor. Puanlama mantığının testi de yoktu. 13 birim testi eklendi, eski mantıkla çalıştırıldığında ilgili test kırmızıya düşüyor. Ortak okuyucudaki değişikliğin embedding ölçümünü etkilemediği, eski ve yeni betiğin fake moddaki çıktıları karşılaştırılarak doğrulandı.
- **Bizim müdahalemiz:** İşin kapsamını biz belirledik. Betik ile gerçek modelle yapılacak son ölçümü iki ayrı issue'ya böldük ve sonuçların README'deki tabloyla aynı tanımla sayılmasını istedik. Codex'in iki bulgusunu da kabul edip aynı PR'da düzelttirdik. Özlem'in review önerisiyle, yasak ifadesi yazılmamış bir injection sorusu artık sessizce geçmiyor, okuyucu hata veriyor.
- **Ders çıkarımı:** Ölçüm aracının kendisi de test edilmeli. Yanlış sayan bir araç sonucu olduğundan iyi gösterebilir.

### 2026-12-10 — Kod dondurmadan önceki son ölçüm (İP-C, #84)
- **Kim:** Semih
- **Araç / model:** Claude Code (Claude Opus 5.5)
- **Amaç:** Değerlendirmeyi son kodla ve repodaki iki betikle gerçek modeller kullanarak bir kez daha çalıştırmak, parametrelerin değişmesi gerekip gerekmediğine karar vermek.
- **Prompt (özet):** Değerlendirmenin son kodla, repodaki iki betikle ve gerçek modellerle bir kez daha çalıştırılması, parametrelerin değişmesi gerekip gerekmediğinin söylenmesi istendi.
- **Sonuç:** Hit@1, Hit@5 ve MRR 1,00. "Sayfalarına Sor"da doğru kaynaklı cevap 18/18, "bulamadım" 3/3, prompt injection 3/3. Sonuçlar 1 Aralık'takiyle aynı. ADR-006'ya iki ölçümü karşılaştıran bir tablo, README'ye betiklerin bağlantıları eklendi.
- **Kararlar:** Eşik, parça sayısı ve parça boyutu değiştirilmedi, çünkü ölçüm bir gerekçe göstermedi. Ölçüm #91 merge edilmeden yapıldı, `@` sayfa bağlantısı arama ve sohbet akışını etkilemiyor.
- **Yapay zekanın hataları / eksikleri:** Belirgin bir hata olmadı. Puanlamanın doğru olduğunu görmek için cevapların bir kısmı ayrıca okundu, özellikle prompt injection ve "notlarda yok" soruları.
- **Bizim müdahalemiz:** Gerçek API ile ölçüme ve maliyetine biz onay verdik. Anahtarlar yalnızca yerel ortam dosyasından okundu, çıktıda ve repoda yer almadı.
- **Ders çıkarımı:** Ölçümü repodaki betikle yapmak, sonucu herkesin tekrarlayabileceği hâle getirdi. Ölçüm gerekçe göstermedikçe parametreleri değiştirmemek, "neden değiştirdiniz?" sorusunu baştan önledi.

### 2026-12-11 — README'de test sayıları ve Sonar durumu (İP-C, #84)
- **Kim:** Semih
- **Araç / model:** Claude Code (Claude Opus 5.5)
- **Amaç:** README § 9'daki "test sayısı eklenecek" ve § 10'daki "ekran görüntüsü eklenecek" yer tutucularını kod dondurmadan önce gerçek değerlerle doldurmak.
- **Prompt (özet):** README'deki test sayısı ve Sonar yer tutucularının main'deki son CI çalışmasından ve Sonar'dan alınan gerçek değerlerle doldurulması istendi.
- **Sonuç:** § 9'a main'deki son CI çalışmasından alınan sayılar eklendi: 361 backend ve 111 frontend testi, backend kapsamı %99,1. § 10'a Sonar'ın son durumu ve canlı rozetler eklendi. Yapılmayan Playwright testleri tabloda "yapılmadı" diye işaretlendi, § 11'deki "proje boyunca doldurulacak" notu kaldırıldı.
- **Kararlar:** Sonar için ekran görüntüsü yerine SonarCloud rozetleri kullanıldı. Görüntü zamanla eskir, rozet her zaman güncel değeri gösterir. Sayılar elle sayılmadı, CI logundan ve Sonar API'sinden alındı.
- **Yapay zekanın hataları / eksikleri:** Belirgin bir hata olmadı. README'de kalan başka yer tutucular da arandı.
- **Bizim müdahalemiz:** Test sayılarının #91 merge edildikten sonra yazılmasını biz istedik, böylece `@` bağlantısının testleri de sayıya girdi.
- **Ders çıkarımı:** Belgeye yazılan her sayı ve iddia kaynağından doğrulanmalı. Entegrasyon testleriyle ilgili ilk cümle, bağımsız bir incelemede fazla iddialı bulunup düzeltildi.

### 2026-12-11 — Denetim bulgularından küçük kod düzeltmeleri (İP-C)
- **Kim:** Semih
- **Araç / model:** Claude Code (Claude Opus 5.5)
- **Amaç:** Kriterlere göre yapılan bağımsız incelemenin bulduğu küçük güvenlik, mimari ve okunabilirlik eksiklerini kod dondurmadan önce kapatmak.
- **Prompt (özet):** İncelemedeki düşük ve orta önemli kod bulgularının doğrulanıp düzeltilmesi istendi.
- **Sonuç:** Girişte 128 karakterden uzun şifre hash'lenmeden genel hatayla reddediliyor (testli). E-posta kayıtta ve girişte aynı fonksiyonla normalleştiriliyor. uvicorn erişim logu kapatıldı, arama metni artık loga düşmüyor. Özlem'in review notuyla bu kapatma çalıştırma komutundaki bayraktan çıkarılıp koda (`logging_config.py`) taşındı. import-linter'a iki kural eklendi: infrastructure API'yi kullanamaz, iç katmanlar `starlette`, `pydantic_settings`, `psycopg`, `argon2` ve ayarlar modülünü de kullanamaz. Hiç okunmayan `Container.retrieval` alanı kaldırıldı. `create_app` servis kurulumu ve uygulama kurulumu olarak üç fonksiyona bölündü.
- **Kararlar:** Giriş denemesi sınırı (rate limit) bu işe girmedi, Should olarak tehdit modelinde yazılı. `.mailmap` eklenmedi, çünkü ekip üyelerinin kişisel e-posta adreslerinin bir dosyaya yazılması gerekirdi.
- **Yapay zekanın hataları / eksikleri:** Belirgin bir hata olmadı. Yeni import kurallarının mevcut kodu bozmadığı lint-imports ile, davranışın değişmediği testlerle doğrulandı.
- **Bizim müdahalemiz:** Hangi bulguların bu PR'a gireceğine biz karar verdik ve e-posta adreslerini repoya yazmamayı seçtik.
- **Ders çıkarımı:** Mimari kurallar yalnızca belgede değil, araçla denetlendiğinde gerçekten korunur. Kural listesi kodla birlikte büyümeli.

### 2026-12-11 — Docker olmadan da yüksek test kapsamı (Ortak)
- **Kim:** Semih
- **Araç / model:** Claude Code (Claude Opus 5.5)
- **Amaç:** Hoca, projeyi kendi değerlendirme aracında Docker olmadan çalıştırıyor. Orada 57 entegrasyon testi hata veriyor ve bu testlerin sınadığı kod kapsam dışında kalıyor. Hoca yeni gelen kodun kapsamının düşük göründüğünü söyledi.
- **Prompt (özet):** Kapsamın ekip üyesi ve dosya bazında, hem CI'daki gibi (Docker ile) hem Docker olmadan ölçülmesi, düşüşün nedeninin bulunması ve kapsamın yükseltilmesi istendi.
- **Sonuç:** Ölçümde CI'daki backend kapsamı %99,1, Docker olmadan ise %93 çıktı. En büyük fark sayfa servisi ve sayfa API'sindeydi, bunlar yalnızca gerçek PostgreSQL ile sınanıyordu (Docker'sız %47 ve %69). Sayfa API'sinin kabul testleri artık iki depoyla çalışıyor: gerçek PostgreSQL ve bellek içi depo (`InMemoryPageTransactions`). Docker olmadan backend kapsamı %95'e çıktı, sayfa servisi ve router %100. Entegrasyon testleri Docker olmayan bir ortamda hata yerine atlanıyor; bizim CI'ımızda `KOVAN_REQUIRE_DOCKER=1` ile hâlâ zorunlu. Frontend kapsamı ilk kez ölçüldü: %93 satır. API sarmalayıcıları, `main.tsx`, `App.tsx` ve ekranlardaki hata mesajları için 28 test eklendi; kapsam %100 satır, %97,7 dal oldu. Frontend kapsamı artık Sonar'a gidiyor ve CI'da eşikle (satır %95, dal %90) korunuyor.
- **Kararlar:** Kapsamı yükseltmek için dosya hariç tutmadık (KURALLAR § 5). Daha önce Sonar'da frontend kapsam dışı bırakılmıştı (ADR-010, 22 Kasım); bu karar değişti ve ADR'ye tarihli not düşüldü. Frontend kapsamını ölçmek için tek bir geliştirme bağımlılığı eklendi (`@vitest/coverage-v8`, Vitest'in resmi kapsam paketi). SQL deposu dosyaları Docker olmadan kapsanamıyor; bunlar entegrasyon testlerinde kalıyor. Kabul testlerini kopyalamak yerine aynı testleri iki depoyla çalıştırmayı seçtik.
- **Yapay zekanın hataları / eksikleri:** Docker gerekliliği önce genel `CI` değişkenine bağlanmıştı. Bu, başka bir otomatik ortamda testlerin hata vermesine yol açıyordu ve bunu ancak hocanın aracının çıktısı gösterdi.
- **Bizim müdahalemiz:** Hocanın aracındaki sayıları (57 hata, yerel kapsam) kendi ölçümümüzle karşılaştırıp nedeni bulduk ve çözümün kapsam hariç tutma olmamasına karar verdik.
- **Ders çıkarımı:** Kapsam tek bir sayı değil, testlerin hangi ortamda çalıştığına bağlıdır. Altyapı isteyen testlerin yanında, aynı senaryoları bellek içi depolarla çalıştıran testler olmalı.

### 2026-12-11 — Yapılmayan özelliklerin belgelerden çıkarılması (Ortak, #86)
- **Kim:** Semih
- **Araç / model:** Claude Code (Claude Opus 5.5)
- **Amaç:** Kod dondurmadan önce belgelerin yalnızca gerçekten yapılanı anlatmasını sağlamak. Hoca "X kararı aldınız ama Y uyguladınız" türü tutarsızlıklara puan kıracağını ve yapılmayan özelliklerin belgelerden çıkarılabileceğini söylemişti.
- **Prompt (özet):** Kriterlere göre yapılan bağımsız incelemenin bulduğu yerlerin tek tek düzeltilmesi, yapılmayan Should ve Could özelliklerin tasarım belgelerinden çıkarılıp tek bir "Yapılmayanlar" notunda toplanması istendi.
- **Sonuç:** api-contract'tan 8 uç nokta, 429, `mode=keyword` ve `session_id` çıkarıldı, sonuna "Yapılmayanlar" tablosu eklendi. architecture, domain-design, ADR-003/005/006/007/008/010, KURALLAR, test-strategy ve README gerçek yapıya göre düzeltildi. OZELLIKLER ve user-stories'te yapılmayan maddeler silinmedi, "yapılmadı" diye işaretlendi. Kodda hep boş dönen `session_id` alanı kaldırıldı, hata biçimi örneği yapılmayan taşıma kuralı (R-05) yerine başlık kuralına (R-03) çevrildi. Test belgelerindeki fazla iddialar da düzeltildi: Entegrasyon testlerinde Qdrant çoğunlukla bellek içi, kabul testleri arama ve sohbette sahte parça getirici kullanıyor.
- **Kararlar:** İhtiyaç belgelerinde (OZELLIKLER, user-stories) Should ve Could maddelerin durması normal olduğu için bunlar silinmedi, durumları yazıldı. Tasarım belgeleri ise yalnızca var olanı anlatıyor. Tehdit modelindeki iki satır, aynı bölümü değiştiren açık PR (#92) merge edilince düzeltilecek.
- **Yapay zekanın hataları / eksikleri:** Belgelerin ilk sürümleri yapay zekayla planlama aşamasında yazılmıştı ve planlanan her şeyi "olacakmış" gibi anlatıyordu. Kod ilerledikçe bu kısımlar güncellenmemişti. Bazı test belgelerinde de testlerin olduğundan daha gerçekçi ortamda çalıştığı yazıyordu.
- **Bizim müdahalemiz:** Yapılmayan maddelerin ihtiyaç belgelerinde silinmeyip işaretlenmesine, tasarım belgelerinden ise çıkarılmasına biz karar verdik. Bulguları önce koda karşı doğruladık.
- **Ders çıkarımı:** Belgeler de kod gibi eskir. Planlama belgesi ile "şu an ne var" belgesi ayrı tutulmalı ya da her sprint sonunda koda karşı kontrol edilmeli.

### 2026-12-12 — Sprint 5: kararlılık haftasının planlanması (Ortak)
- **Kim:** Semih
- **Araç / model:** Claude Code (Claude Opus 5.5)
- **Amaç:** Kod dondurma (13 Aralık) ile teslim (25 Aralık) arasındaki süreyi plana bağlamak. Yeni özellik eklemeden, uygulamanın gerçek kullanımda ve sunumda sorunsuz çalıştığından emin olmak.
- **Prompt (özet):** Teslimden önce bir hata düzeltme haftası önerildi. Yapay zekadan bu haftanın ne içermesi gerektiği, işlerin ekibe eşit dağılımı ve issue metinleri istendi.
- **Sonuç:** PLAN § 4 ve § 7'ye Sprint 5 (14 – 20 Aralık) eklendi. Sprint 5 ve Teslim milestone'ları ile #100 – #106 açıldı:
  - herkes kendi alanının ekranlarını elle uçtan uca dener;
  - repo bağımsız bir son incelemeden geçer;
  - "Sayfalarına Sor" gerçek modellerle prova edilir;
  - Sprint 4 kapanışı ve sunum hazırlığı yapılır;
  - teslim edilen commit `v1.0` etiketiyle işaretlenir.
- **Kararlar:** Sprint 5'te yeni özellik yok, yalnızca gerçekten bulunan hatalar düzeltilir. Her issue'nun "bitti sayılır" maddesi somut bir çıktı istiyor: denenen senaryoların listesi, önce kırmızı olan bir test, prova süresi. Böylece hafta gösteriş için yapılan değişikliklerle dolmaz. `v1.0` etiketinin nedeni, hocanın değerlendirme raporunda teslim edilen commit'in CI sonucunun repodan doğrulanamadığının yazması.
- **Yapay zekanın hataları / eksikleri:** Belirgin bir hata olmadı. Issue metinleri PLAN'daki tarihlerle ve açık işlerle (#87, #94, #96) karşılaştırıldı. README'deki test sayıları iki issue'da tekrarlanmasın diye #87'de bırakıldı.
- **Bizim müdahalemiz:** Bir haftalık hata düzeltme süresi fikri bizden geldi. Sprint 4 kapanışını sırayla Umut'a önerdik, çünkü Sprint 3'ünkünü Özlem yapmıştı.
- **Ders çıkarımı:** Kod dondurmadan sonraki süre de planlanmalı. Planlanmazsa ya hiçbir şey yapılmaz ya da son gün aceleyle değişiklik yapılır.

### 2026-12-13 — README'de kod dondurmadaki test sayıları ve kapsam (Ortak, #87)
- **Kim:** Semih
- **Araç / model:** Claude Code (Claude Opus 5.5)
- **Amaç:** Kod dondurma gününde README'deki test sayılarını ve kapsam satırlarını `main`'in son hâline getirmek (#87'deki payım).
- **Prompt (özet):** README'deki test sayılarının ve Sonar durumunun `main`'deki son CI çalışmasından ve Sonar API'sinden alınan değerlerle güncellenmesi istendi.
- **Sonuç:** Backend 361 → 376 test, frontend 111 → 139 test (21 dosya). Kapsam satırı artık backend ve frontend'i birlikte gösteriyor: %99,1 (satır %99,6, dal %97,2). Ayrıca frontend kapsamı (%100 satır, %97,7 dal) ve Docker olmadan çalışan test sayısı (319) eklendi. § 10 ve § 12'deki Sonar tarihleri güncellendi.
- **Kararlar:** Sayılar elle sayılmadı; CI logundan ve Sonar API'sinden alındı. Docker'sız sayı, hocanın değerlendirme aracı gibi Docker'sız ortamda ne görüleceğini açıkça göstermek için yazıldı.
- **Yapay zekanın hataları / eksikleri:** Belirgin bir hata olmadı. Eski "kapsam koşulu yalnızca backend için" notu #98'den sonra yanlış kalmıştı, bu güncellemede düzeltildi.
- **Bizim müdahalemiz:** README'deki sayıların kod dondurma günündeki `main` ile aynı olmasını istedik.
- **Ders çıkarımı:** README'deki sayılar her davranış değişikliğinden sonra eskir. Teslimden önce son bir kez CI'a karşı kontrol edilmeli (#106).

### 2026-12-14 — Bağımsız son inceleme (Ortak, #100)
- **Kim:** Semih
- **Araç / model:** Claude Code (Claude Opus 5.5), üç ayrı alt ajanla inceleme
- **Amaç:** Kod dondurmadan sonra repoyu, kodu yazmamış bir gözle baştan sona incelemek ve gerçek hataları teslimden önce bulmak.
- **Prompt (özet):** `main`'in temiz bir kopyası üç ajana verildi: backend, frontend, belge ile kod tutarlılığı. Ajanlara bizim değerlendirmemiz değil, yalnızca kod, belgeler ve ders kriterleri verildi. Her bulgunun dosya, satır ve somut bir hata senaryosuyla gösterilmesi istendi.
- **Sonuç:** Backend'de 10, frontend'de 12, belgelerde 20 bulgu çıktı. Yüksek önemde iki bulgu frontend'de:
  - editörün backend'in reddettiği bağlantı ve başlıklara izin vermesi;
  - otomatik kayıt 401 aldığında giriş ekranına gidilmemesi.

  Belgelerdeki 19 bulgu bu PR'da düzeltildi. Parça getirmede eski parçaların güncel sonuçları itmesi #110'da düzeltildi. Diğer bulgular alan sahiplerine dağıtıldı (#102 Umut, #103 Özlem).
- **Kararlar:** Bulgular kendi alanının sahibine verildi; Sprint 5'in planı da her üyenin kendi alanındaki hataları düzeltmesiydi. 17 Aralık'a kadar alınmayanları Semih düzeltecek. Geçmişte kalan biçim sorunları (birkaç commit mesajı, aynı saniyeye düşen commit'ler) geçmiş yeniden yazılmadan bırakıldı.
- **Yapay zekanın hataları / eksikleri:** Ajanların bulguları kodla karşılaştırıldı ve yanlış alarm çıkmadı. Bir ajan çalışırken inceleme kopyasında `.venv` ve `node_modules` oluşturdu; kopya geçici olduğu için sorun olmadı.
- **Bizim müdahalemiz:** İncelemenin bağımsız olması için ajanlara kendi sonuçlarımızı vermedik. Bulguları önem sırasına koyup kimin düzelteceğine biz karar verdik. Yüksek ve orta önemdekiler önceliklendirildi.
- **Ders çıkarımı:** Testlerin hepsi geçse de gerçek kullanımdaki hatalar kalabiliyor. Bu turdakilerin çoğu yapıştırılan içerik, oturumun düşmesi ve önbellekteki eski veri gibi uç durumlardı. Kodu yazmamış bir göz, testlerin sınamadığı bu yolları buldu.

### 2026-12-16 — Son incelemenin küçük backend bulguları (İP-C, #100)
- **Kim:** Semih
- **Araç / model:** Claude Code (Claude Opus 5.5)
- **Amaç:** #100'deki son incelemenin backend'deki düşük ve orta önemli bulgularını kapatmak: istek gövdesi sınırı (B5), AC-04.2'nin eksik testi (B2), yanlış kapanış yorumu (B6), kullanılmayan kod (B9).
- **Prompt (özet):** Bulguların önce kırmızı testle gösterilip düzeltilmesi, kullanılmayan kodun testleri ve belgeleriyle birlikte kaldırılması istendi.
- **Sonuç:** 1 MB'ı geçen gövde okunmadan 413 alıyor (`body_limit.py`). AC-04.2 bütün blok türleriyle sınanıyor. `PageContent.to_plain_text` ve `mentioned_page_ids` kaldırıldı; yapılmayan kelime araması ve geri bağlantılar için yazılmışlardı.
- **Kararlar:** Boyutu bildirilmeyen parçalı gövdeyi de sınırlamak için gövdeyi sayarak okumak gerekirdi. Uygulama yerelde çalıştığı için bu eklenmedi ve bilinen sınır olarak yazıldı.
- **Yapay zekanın hataları / eksikleri:** Kullanılmayan fonksiyonları silen ilk betik, dosyadaki son fonksiyonda dosyanın içeriğini iki kez yazdı. Lint hatalarıyla fark edildi; dosya geri alınıp fonksiyonlar sözdizimi ağacıyla (AST) silindi.
- **Bizim müdahalemiz:** Blok türleri testinin gerçekten koruduğu, izin listesinden `codeBlock` geçici olarak çıkarılarak denendi; test kırmızı yandı.
- **Ders çıkarımı:** "Her ihtimale karşı" yazılan kod, o özellik yapılmazsa okuyanı yanıltıyor. Kapsam kesildiğinde ilgili kod da temizlenmeli.

### 2026-12-16 — Gerçek modellerle demo provası (İP-C, #101)
- **Kim:** Semih
- **Araç / model:** Claude Code (Claude Opus 5.5)
- **Amaç:** Sunumda gösterilecek akışı gerçek modellerle baştan sona denemek ve demo hesabının nasıl hazırlanacağını yazmak.
- **Prompt (özet):** Kurgusal sayfaların uygulamanın API'si üzerinden yüklenmesi, bütün değerlendirme sorularının sorulması, düzenleme, silme, ikinci kullanıcı ve servis kesintisinin denenmesi istendi.
- **Sonuç:** `eval/seed_demo.py` ve `eval/README.md`'de demo akışı. 21 sorunun 18'i doğru kaynakla cevaplandı, 3 "notlarda yok" sorusuna "bulamadım" dendi, gömülü talimatlar uygulanmadı. Cevaplar 1–3 saniyede geldi; ekrandan yapılan denemede de tarayıcı hatası çıkmadı. Düzeltme gerektiren hata bulunmadı.
- **Kararlar:** Betik uygulamanın parçası değil, `eval/` altında. Veritabanına doğrudan yazmak yerine API kullanıldı; böylece demo verisi gerçek kullanıcıyla aynı doğrulamadan geçiyor. Demo şifresi repoya yazılmadı.
- **Yapay zekanın hataları / eksikleri:** Ekran denemesinde "Sayfalarına Sor" sayfasının adresini koda bakmadan `/sor` diye tahmin etti, deneme zaman aşımına uğradı; doğru adres `/chat`.
- **Bizim müdahalemiz:** Kısa "araba yağ değişimi" sorgusunda doğru sayfanın ikinci sırada çıktığı görüldü. Eşik sunum için değiştirilmedi; durum belgeye yazıldı, demo için ayırt edici sorgular seçildi.
- **Ders çıkarımı:** Skorları birbirine yakın sonuçlar ancak gerçek modelle deneyince görünüyor; sahte modelli testler yalnızca akışı doğruluyor.

### 2026-12-17 — Kayıt ve girişte "Beklenmeyen bir hata oluştu" (#103)
- **Kim:** Semih
- **Araç / model:** Claude Code (Claude Opus 5.5)
- **Amaç:** Ekip üyelerinin bilgisayarında kayıt ve girişin genel bir hata mesajıyla çalışmamasının nedenini bulmak ve düzeltmek.
- **Prompt (özet):** Hatanın hangi durumlarda çıktığının tek tek denenerek gösterilmesi, Özlem'in #103'teki Windows bulgusunun da doğrulanması istendi.
- **Sonuç:** Aynı mesajın beş ayrı nedeni olduğu görüldü: kapalı backend, boş `JWT_SECRET`, kapalı PostgreSQL, çalıştırılmamış Alembic ve Windows'ta kopan proxy bağlantısı. Vite proxy'si bağlantıyı artık yanıtı okuduktan sonra kendisi kapatıyor. Backend'e ulaşılamadığında "Sunucuya ulaşılamadı." yazıyor. README § 8'e sorun giderme tablosu eklendi.
- **Kararlar:** Veritabanı kapalıyken dönen 500 değiştirilmedi; kullanıcıya iç ayrıntı verilmiyor, neden logda ve README'de. Kararlılık haftasında yeni hata kodu eklenmedi.
- **Yapay zekanın hataları / eksikleri:** İlk denemede backend henüz açılmadan istek attığı için iki durumu yanlış ölçtü; loga bakınca anlaşılıp deneme tekrarlandı. `ECONNRESET` macOS'ta yeniden üretilemedi, yalnızca bağlantıyı kimin kapattığı ölçüldü.
- **Bizim müdahalemiz:** Özlem'in Windows'ta bulduğu Vite ayarı temel alındı. Nedenin açık tutulan bağlantılar değil, varsayılan ayarda bağlantıyı backend'in kapatması olduğu ölçülerek açıklama düzeltildi.
- **Ders çıkarımı:** Farklı nedenleri tek mesajla göstermek kullanıcıyı da geliştiriciyi de yanıltıyor; ortam sorunu ile uygulama hatası ayırt edilebilmeli.

### 2026-12-18 — İkinci bağımsız inceleme ve backend bulguları (İP-C, #100, PR #123)
- **Kim:** Semih
- **Araç / model:** Claude Code (Claude Opus 5.5), dört alt ajan
- **Amaç:** Teslimden önce `main` ile açık PR'ların birleşik hâlini ikinci kez, birbirinden bağımsız dört gözle incelemek: kurulum ve ekran, backend, frontend, belgeler ve teslim. Bulguların İP-C ve ortak backend kısmını düzeltmek.
- **Prompt (özet):** Her ajana yalnızca kendi alanı, salt okuma kuralı ve "bilinen sınırları hata sayma" ölçüsü verildi; şüphelenilen her hatanın geçici bir testle doğrulanması istendi. 17 Aralık'ta çalıştı.
- **Sonuç:** Yetki, veri sızıntısı ya da repoda sır bulunmadı. Bulgular #102 ve #103'e yazıldı. Bu PR'da: `create_app`'in kurduğu zinciri gerçek PostgreSQL ve Qdrant ile sınayan uçtan uca test, 200 karakterden uzun başlığın parça yolunda kısaltılması (B7), okunamayan gövdeye Türkçe 400, OpenAI `length` bitiş nedeninin testi, belgelerin kodla eşleştirilmesi.
- **Kararlar:** Silinen sayfanın vektör temizliği 5 denemede başarısız olursa yeniden denenmemesi koda dokunmadan ADR-005'e bilinen sınır olarak yazıldı; sonuçlar PostgreSQL'den doğrulandığı için aramada görünmüyor.
- **Yapay zekanın hataları / eksikleri:** Uçtan uca testte bekleme süresini önce 0 verdi; ayar sıfırdan büyük olmak zorunda olduğu için test kurulumda düştü. Testi ilk hâlinde AC-06.2'ye bağladı; test Qdrant'taki vektörlerin silindiğini değil aramadan düştüğünü sınadığı için AC-10.4 olarak düzeltildi.
- **Bizim müdahalemiz:** Ajanların ana bulguları kodda ve yeniden denenerek doğrulandı; bağlantı penceresi hatası iki ajanın ayrı ayrı bulmasıyla kesinleşti. Uçtan uca testin gerçekten koruduğu, `main.py`'de üç bağlantı ayrı ayrı bozularak denendi.
- **Ders çıkarımı:** Parçaları tek tek sınayan 400 test, parçaların yanlış bağlanmasını görmüyordu; tek bir uçtan uca test bu boşluğu kapattı.

### 2026-12-18 — Sunumun planlardan çıkarılması (#105)
- **Kim:** Semih
- **Araç / model:** Claude Code (Claude Opus 5.5)
- **Amaç:** Ders sunumu zorunlu tutmadığı için sunum ve prova işlerini plan ve kurallardan çıkarmak; yapılmamış bir iş gibi görünmesinler.
- **Prompt (özet):** README, PLAN ve KURALLAR'da sunumdan söz eden yerlerin bulunup bugünkü duruma göre düzeltilmesi, ADR'lerin olduğu gibi bırakılması istendi.
- **Sonuç:** PLAN'daki takvim, iş bölümü ve risk satırları, README'deki durum satırı ve ders kriterleri tablosu, KURALLAR § 11 güncellendi. #105 kapatıldı.
- **Kararlar:** ADR'lerdeki "sunumda gösterilebilir" gibi gerekçeler karar anını kaydettiği için değiştirilmedi. KURALLAR § 11'in numarası, bağlantılar bozulmasın diye korundu.
- **Yapay zekanın hataları / eksikleri:** Belirgin bir hata olmadı.
- **Bizim müdahalemiz:** Değişiklik listesi PR'dan önce satır satır okundu.
- **Ders çıkarımı:** Planda kalan ama yapılmayacak bir iş, dışarıdan bakana eksik gibi görünür; karar değişince belgeler de aynı gün güncellenmeli.

### 2026-12-19 — İkinci incelemeden kalan küçük maddeler
- **Kim:** Semih
- **Araç / model:** Claude Code (Claude Opus 5.5)
- **Amaç:** 17 Aralık incelemesinde bulunup kimseye verilmemiş küçük maddeleri kapatmak: ekran okuyucuya duyurulmayan üç mesaj ve belgelerde koddan geri kalmış ifadeler.
- **Prompt (özet):** Ajan raporlarındaki maddelerin GitHub'daki issue ve PR'larla karşılaştırılıp açıkta kalanların listelenmesi, küçük olanların düzeltilmesi istendi.
- **Sonuç:** "Cevap hazırlanıyor…" `role="status"`, "Çıkış yapılamadı." ve "Sayfa oluşturulamadı." `role="alert"` aldı; testler mesajları rolüyle arıyor. ADR-006'daki denenmemiş yerel model iddiası, ADR-010'daki AC işareti kuralı, KURALLAR'daki commit türleri (`ci`, `build`), eval README'ye PowerShell notu ve dar ekran kapsam dışı olarak yazıldı. Test tablosuna AC-02.4'ü sınayan ama yazılmamış iki frontend testi eklendi.
- **Kararlar:** Dar ekran için CSS düzeltmesi yapılmadı; uygulama masaüstü için tasarlandı ve mobil zaten kapsam dışıydı. Yalnızca hiç yazılmamış bu sınır belgeye eklendi.
- **Yapay zekanın hataları / eksikleri:** Belirgin bir hata olmadı.
- **Bizim müdahalemiz:** Testlerin önce kırmızı yandığı görüldü; diğer üyelerin dosyalarındaki iki satırlık değişiklik PR'da belirtildi.
- **Ders çıkarımı:** İnceleme bulgularını issue'lara dağıtırken küçükleri de bir yere yazmak gerekiyor; yoksa kimsenin listesinde olmadan kalıyorlar.

### 2026-12-23 — Teslim öncesi tam inceleme ve Sonar güvenilirlik düzeltmesi
- **Kim:** Semih
- **Araç / model:** Claude Code (Claude Opus 5.6), üç ayrı alt ajanla inceleme
- **Amaç:** `v1.0`'ı teslimden önce baştan sona bir kez daha okutmak: backend, frontend ve README'ye göre sıfırdan kurulum.
- **Prompt (özet):** Ajanlardan bütün kodu okumaları, her şüpheyi çalıştırarak kanıtlamaları ve bilinen sınırları yeniden yazmamaları istendi. Backend ajanı ayrıca kodu yerel bir SonarQube'da, hariç tutma olmadan taradı.
- **Sonuç:** Yüksek önemde bulgu çıkmadı. SonarQube'un genişletilmiş kural kümesi ("Sonar way extended") güvenilirliği iki düşük bulgu yüzünden B gösterdi: `api/errors.py`'de içinde `await` gerektiren iş olmayan `async` işleyiciler (S7503) ve giriş ekranında onay kutusunun yanında açıkta duran metin (S6772). İşleyiciler düz fonksiyon yapıldı, metin `<span>` içine alındı; yerel taramada not A oldu.
- **Kararlar:** Bu PR'a yalnızca Sonar düzeltmesi alındı. Editör ve belge bulguları kodun sahiplerine yazıldı.
- **Yapay zekanın hataları / eksikleri:** Önceki incelemelerde yalnızca SonarCloud sonucuna bakıldı; oradaki varsayılan kural kümesi bu iki bulguyu göstermiyordu.
- **Bizim müdahalemiz:** Değişiklik önce ayrı bir kopyada denendi ve bütün testler çalıştırıldı. Starlette'in düz fonksiyon işleyicileri de desteklediği kaynak kodundan kontrol edildi.
- **Ders çıkarımı:** "Sonar A" sonucu kullanılan kural kümesine bağlı; başka bir kümeyle bir kez taramak ucuz bir kontrol.

### 2026-12-24 — Son incelemede bulunan üç editör hatası (#133)
- **Kim:** Semih
- **Araç / model:** Claude Code (Claude Opus 5.6)
- **Amaç:** Yazar yazmaz F5'e basınca ya da sekme kapanınca yazının kaybolması, uzun sayfada çakışma uyarısının ekran dışında kalması ve `@ing` yazınca "İngilizce"nin çıkmaması.
- **Prompt (özet):** Üç hatanın önce kırmızı yanan testlerle düzeltilmesi, ardından uygulamanın gerçek veritabanı ve tarayıcıyla denenmesi ve belgelerin koda uydurulması istendi.
- **Sonuç:** Kaydedilmemiş değişiklik varken tarayıcı soruyor ve değişiklik hemen gönderiliyor, çakışma uyarısı kaydırınca ekranın üstünde kalıyor, `@` menüsü İ, I ve ı harflerini `i` sayıyor. 15 yeni test eklendi. Chrome'da 21 senaryo denendi ve hepsi geçti. Tarayıcının sorusu en az 300 ms ekranda kalınca yazı 48 yenilemenin 48'inde korundu; betikle hiç beklemeden onaylanınca 42 yenilemenin 3'ünde kayıt yetişmedi. Bir insan bu kadar hızlı onaylayamayacağı için ek kod yazılmadı.
- **Kararlar:** Değişikliği sessizce göndermek yerine kullanıcıya sormak seçildi; gerekçesi ADR-007'de.
- **Yapay zekanın hataları / eksikleri:** İnceleme ajanı `@` menüsü için Türkçe küçük harfe çevirmeyi önermişti. Bu kural "API" başlığını "apı" yaptığından `@api` yazınca "API Tasarımı" bulunmaz olacaktı; koda geçmeden önce örnek başlıklarla karşılaştırılınca görüldü. İlk testler, kayıt sürerken sekmenin kapatılmasını sınamıyordu; ikinci inceleme bunu koşulu silerek gösterdi ve test eklendi.
- **Bizim müdahalemiz:** Üç hata önce bilinen sınır olarak bırakılmıştı. Yazıp hemen yenilemek kullanıcının kolayca yapacağı bir şey olduğu için karar değiştirildi.
- **25 Aralık eki:** Teslim günü yeterli inceleme süresi kalmadığı için PR kapatılmıştı; teslim 27 Aralık'a uzayınca yeniden açıldı. `@` menüsündeki harf kuralı ortak bir fonksiyona (`foldCase`) alındı ve arama sonucundaki vurgulamada da kullanıldı: "api" araması "API" kelimesini bulup işaretlemiyordu (1 test). Birleşik hâli ayrı bir ajan inceledi; bulduğu eski tarih, eksik test denetimi ve proxy sorunu düzeltildi.
- **Ders çıkarımı:** Türkçe harf düzeltmesi İngilizce başlıklarla da denenmeli; biri düzelirken diğeri bozulabiliyor.

### 2026-12-25 — Hocanın SonarQube taramasında çıkan bulgular (PR #141)
- **Kim:** Semih
- **Araç / model:** Claude Code (Claude Opus 5.6)
- **Amaç:** Hocanın kendi SonarQube'unda görülen dört bakım sorununu ve yeni koddaki %73,6 kapsamı düzeltmek; aynı bulguların SonarQube Cloud'da neden görünmediğini bulmak.
- **Prompt (özet):** Tarama ekranları verilip önce nedenlerin araştırılması, düzeltmenin sonucu gerçekten değiştirdiğinin gösterilmesi ve davranışın aynı kalması istendi.
- **Sonuç:** `eval/seed_demo.py`'deki `to_blocks` ikiye bölündü (karmaşıklık 18'den 8'e). Betiklere 23 test eklendi; demo betiği testte bellek içi depolarla açılan gerçek API'ye HTTP ile bağlanıyor. `eval/` kapsam ölçümüne ve Sonar analizine alındı (kapsamı %59'dan %97'ye). Beş `role="status"` öğesi `<output>` oldu.
- **Kararlar:** Bulgu dosyayı hariç tutarak değil düzeltilerek kapatıldı. Eski koddaki iki `role="status"` taramada listelenmemişti, tutarlılık için onlar da değiştirildi. `<output>` satır içi bir etiket olduğu için mesajlara eski `<p>` görünümünü koruyan CSS eklendi.
- **Yapay zekanın hataları / eksikleri:** 23 Aralık'taki yerel taramada yalnızca güvenilirlik notuna bakıldı, `eval/` bulgusu bildirilmedi. Bu işteki ilk taslak da yalnızca test ekliyordu; kapsam raporu `eval/`'i ölçmediği için hocanın taramasında sonuç değişmeyecekti. Hocanın sayıları aynı temel commit'ten yeniden hesaplanınca (298 satır, %72; taramada 301 satır, %73,6) görüldü. İlk ayar da `pytest --cov=src` gibi bir komutla devre dışı kalıyordu; `source_dirs` ile beş ayrı komutta denendi ve hepsinde `eval/` ölçüldü.
- **Bizim müdahalemiz:** Diğer üç bulgunun ekranları ayrıca verildi ve düzeltmeye geçmeden önce ayrıntılı inceleme istendi.
- **Doğrulama:** Aynı sürüm (SonarQube 26.8) yerelde kurulup hocanın taradığı commit tarandı; 301 satır, %73,6 ve aynı dört bulgu birebir çıktı. Düzeltilmiş hâlde yeni kod kapsamı %96,8 oldu; tarama yeni testlerden birinde bir bulgu daha gösterdi (S5778), o da düzeltildi. Eski ve yeni fonksiyon 15 demo sayfasında ve 100 bin rastgele girdide aynı sonucu verdi. Eski ve yeni ekran öğeleri Chrome'da ölçüldü; konum, boyut ve renkler aynı.
- **Ders çıkarımı:** Analizden çıkarılan her klasör kör noktadır; hariç tutma listesi kısa olmalı ve ara sıra listesiz bir tarama yapılmalı.
