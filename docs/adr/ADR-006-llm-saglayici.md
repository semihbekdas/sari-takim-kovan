# ADR-006: Bulut Dil Modeli ve Embedding Sağlayıcıları, Fake Çalışma Modu

## Durum

Kabul Edildi *(Accepted)* — 2026-11-13: port'lar, fake mod ve hata yönetimi. **2026-11-22:** Embedding modeli seçildi (OpenAI `text-embedding-3-small`). **2026-12-01:** Embedding seçimi kendi değerlendirme setimizle doğrulandı (Hit@5 = 1,00), benzerlik eşiği 0,25 seçildi, sohbet modeli seçildi (OpenAI `gpt-6-luna`). **2026-12-10:** Kod dondurmadan önceki son ölçüm repodaki betiklerle yapıldı, sonuçlar ve parametreler değişmedi.

## Bağlam

- Ekip üyelerinin hepsinde yerel model çalıştıracak güçlü bilgisayar olmayabilir → **bulut API** tercih edildi (Claude, GPT, Gemini gibi).
- RAG için iki ayrı yapay zeka yeteneği gerekiyor: **embedding** (metin → vektör) ve **sohbet tamamlama** (kaynaklı cevap).
- **Anthropic'in kendi embedding modeli yok.** Resmi dokümanı embedding için Voyage AI'ı öneriyor. Yani Claude kullanılsa bile embedding için ayrı bir sağlayıcı gerekir.
- Testler ve CI para harcamamalı, internete çıkmamalı, deterministik olmalı. API anahtarı olmayan bir üye de uygulamayı çalıştırabilmeli.
- Repo **public**: Anahtarlar asla koda veya CI'a girmemeli.
- Kişisel notlar buluta gider → gizlilik (ders reposunun README'sindeki "Aman Dikkat" bölümü).

> "Claude Code" ve "Codex" **geliştirme araçlarıdır** (kodu yazmamıza yardım eder). Ürünün içindeki yapay zeka ise ilgili sağlayıcının **API**'si üzerinden, ayrı bir API anahtarı ve kullanım başı ücretle çalışır.

## Karar

1. `application` katmanında iki ayrı port: `EmbeddingProvider.embed(texts) -> vectors` ve `ChatModel.complete(system, messages, max_tokens) -> ChatCompletion` (metin, bitiş nedeni ve token kullanımı). Sağlayıcılar birbirinden bağımsız seçilir.
2. `infrastructure/ai/` altında **üç gerçek adaptör + fake'ler**:

| Adaptör | Kütüphane | Kapsadığı sağlayıcılar |
| --- | --- | --- |
| `AnthropicChatModel` | Resmi `anthropic` Python SDK | Claude |
| `OpenAICompatibleChatModel` | Resmi `openai` Python SDK + `base_url` | OpenAI (GPT), Google Gemini (OpenAI uyumlu uç nokta), OpenRouter |
| `OpenAICompatibleEmbeddingProvider` | Resmi `openai` Python SDK + `base_url` | OpenAI embedding, Gemini embedding, OpenRouter üzerinden BAAI `bge-m3` |
| `FakeChatModel`, `FakeEmbeddingProvider` | — | Testler ve **fake çalışma modu** |

3. **Varsayılan mod `fake`** (`CHAT_PROVIDER=fake`, `EMBEDDING_PROVIDER=fake`): Anahtarsız çalışır; testler, CI ve günlük geliştirme bu modda. Gerçek yapay zeka `.env`'ye anahtar ve sağlayıcı girilince devreye girer.
4. Dış servis hataları (zaman aşımı `AI_TIMEOUT_SECONDS` = 30 sn, 429, 5xx, bağlantı hatası) SDK'nın tek yeniden denemesinden sonra (en kötü durumda ~60 sn) `ExternalServiceError`'a çevrilir → API'de **503**, indeksleme döngüsünde yeniden deneme (ADR-005). Model güvenlik nedeniyle cevap vermeyi reddederse (`stop_reason == "refusal"`) kullanıcıya "Bu soruya cevap üretilemedi" mesajı döner.
5. Embedding modeli değişirse vektör boyutu değişebilir → `EMBEDDING_DIM` güncellenir ve indeks yeniden üretilir (ADR-005, "Kurtarma").
6. Token kullanımının loglanması ve raporlanması Should'du (US-16), yapılmadı. Adaptörler token sayılarını `ChatCompletion` içinde döndürüyor ama loglamıyor.

## Seçenekler ve maliyet

### Sohbet modeli (cevap üretme)

| Sağlayıcı / model | Model kimliği | Fiyat (girdi / çıktı, 1M token başına) | Soru başına tahmini maliyet* |
| --- | --- | --- | --- |
| Claude Opus 5.5 | `claude-opus-5-5` | $4 / $20 | ~$0.022 |
| Claude Sonnet 5.5 | `claude-sonnet-5-5` | $2 / $10 | ~$0.011 |
| Claude Haiku 5.5 | `claude-haiku-5-5` | $0.10 / $0.50 | ~$0.0006 |
| **OpenAI GPT-6 Luna** ✅ *seçildi* | `gpt-6-luna` | $0.10 / $0.50 | ~$0.0006 |
| OpenAI GPT-5.4 mini | `gpt-5.4-mini` | $0.75 / $4.50 | ~$0.0045 |
| ~~OpenAI GPT-5 mini~~ | `gpt-5-mini` | $0.25 / $2.00 | **11 Aralık 2026'da kapatılıyor** |
| Google Gemini | güncel model, Google AI Studio dokümantasyonundan | ücretsiz katman + ücretli | — |

\* ~3.000 girdi token'ı (6 parça + talimat + soru) ve ~500 çıktı token'ı varsayımıyla; modelin düşünme (thinking) token'ları hariç. Claude fiyatları Anthropic'in birinci taraf API fiyatlarıdır (Kasım 2026); OpenAI fiyatları OpenAI'ın model sayfalarından (Aralık 2026).

**Örnek:** Geliştirme + demo boyunca 500 soru → Opus 5.5 ≈ $11, Sonnet 5.5 ≈ $5.5, Haiku 5.5 ≈ $0.3.

Claude 5.5 modelleriyle ilgili uygulama notları: Opus 5.5'te düşünme kapatılamaz; maliyet/gecikme `effort` ayarıyla (sohbet için `low`) yönetilir. Kullanılan modele göre Anthropic'in reddetme (refusal) durumları için önerdiği yedek model (fallback) ayarı `infrastructure/ai/anthropic_chat.py`'de açıktır (`fallbacks="default"`).

### Embedding modeli (metin → vektör)

> **Claude'un embedding modeli yoktur.** "Claude mu, GPT mi?" sorusu sadece sohbet modeli için geçerli. Embedding için aşağıdakilerden biri seçilir. Notlarımız **Türkçe** olduğu için Türkçe performansı belirleyici.

| Aday | Boyut | Fiyat (1M token) | Türkçe arama (yayımlanmış sonuç) | Not |
| --- | --- | --- | --- | --- |
| **OpenAI `text-embedding-3-small`** ✅ *seçildi* | 1536 | $0.02 | TR-MTEB'de arama puanı **64,99**: tablonun en yükseği (`multilingual-e5-large` 60,62). Model 768 boyuta indirilmiş hâliyle ölçülmüş | Kodda varsayılan model: ek adaptör ve ayar gerekmez, kararlı, iyi belgelenmiş. Hesaba en az $5 kredi yüklenir (1 yıl geçerli) |
| BAAI `bge-m3` (açık kaynak; OpenRouter üzerinden `baai/bge-m3`) · *yedek* | 1024 | $0.01 | TR-TEB'de arama puanı 59,30: açık kaynak modeller arasında ikinci (`multilingual-e5-large` 58,57). TR-TEB yalnızca açık kaynak modelleri ölçer | Sorguya ayrı talimat gerektirmez, yani `embed(texts)` arayüzümüze doğrudan uyar. OpenRouter kredi alımında %5,5 (en az $0.80) ücret alır |
| Qwen `qwen3-embedding-8b` (OpenRouter) | 4096 | $0.01 | TR-TEB'de genel sıralamada birinci (64,58), aramada 59,62 | Sorgular için talimat metni öneriyor; talimatsız kullanımda %1–5 düşüş bildiriyor. Arayüzümüze sorgu/doküman ayrımı eklemek gerekir |
| Voyage AI `voyage-4-lite` | 1024 | $0.02; **ilk 200M token ücretsiz** | Yayımlanmış Türkçe sonuç bulunamadı | Anthropic'in önerdiği sağlayıcı. Anahtar MongoDB Atlas'tan alınır; OpenAI uyumlu adaptörümüzle çalışıp çalışmadığı denenmedi |
| Google `gemini-embedding-001` | 3072 (küçültülebilir) | $0.15; ücretsiz katman var | Yayımlanmış Türkçe sonuç bulunamadı | Ücretsiz katmanda kota düşük, 429 hataları bildiriliyor |

Fiyatlar 22 Kasım 2026'da sağlayıcıların kendi sayfalarından alındı (Kaynaklar).

Bizim ölçeğimizde (birkaç yüz sayfa) **hepsi pratikte bedava**: Tüm proje boyunca 1–2 milyon token'ı geçmemesi beklenir, yani adayların hepsi < $0.05 tutar. Bu yüzden seçimi fiyat değil **Türkçe arama kalitesi** belirler.

#### Embedding seçimi (22 Kasım 2026)

**Karar: OpenAI `text-embedding-3-small`.** Gerekçe:

1. **Türkçe kanıt.** TR-MTEB (EMNLP 2025, Tablo 2) Türkçe arama görevlerinde bu modele 64,99 veriyor; tablodaki en yüksek puan. `bge-m3`'ün ölçüldüğü TR-TEB'de (LREC 2026, Tablo 4) `bge-m3` ile `multilingual-e5-large` arasındaki fark 0,7 puan. İki tabloda da bulunan `multilingual-e5-large` ölçü alınırsa `text-embedding-3-small` en az `bge-m3` kadar iyi görünüyor. Bu dolaylı bir karşılaştırmadır: İki ayrı çalışma, iki ayrı veri kümesi.
2. **Basitlik.** Kodda varsayılan model; `.env`'ye yalnızca `EMBEDDING_PROVIDER=openai_compatible` ve anahtar girilir.
3. **Maliyet.** Proje boyunca beklenen 1–2 milyon token yaklaşık $0.02–0.04 tutar.

**Karşı kanıt.** Türkçe içermeyen çok dilli arama ölçümü MIRACL tersini gösteriyor: `bge-m3` 69,2; `text-embedding-3-large` 54,9; `text-embedding-3-small` 44,0. Karar bu yüzden Türkçe ölçümlere dayandırıldı ve kendi verimizle doğrulanacak.

**Vazgeçilen plan.** İlk planda üç aday (OpenAI, `bge-m3`, Voyage) üç ayrı hesapla denenecekti. Yayımlanmış Türkçe sonuçlar adayları zaten sıraladığı için bundan vazgeçildi: Ödev ölçeğinde üç hesap, üç anahtar ve üç ölçüm gereksiz iş.

**Doğrulama.** Seçilen model kendi değerlendirme setimizle ölçülür: ~15 kurgusal Türkçe sayfa ve ~21 soru (kişi başı 5 sayfa + 7 soru), `eval/compare_embeddings.py`, ölçütler Hit@5 ve MRR, hedef Hit@5 ≥ 0,8 (test-strategy § 6). Hedef tutmazsa aynı betikle `bge-m3` denenir; bunun için yalnızca `EMBEDDING_BASE_URL=https://openrouter.ai/api/v1`, `EMBEDDING_MODEL=baai/bge-m3` ve `EMBEDDING_DIM=1024` değişir, sonra indeks yeniden üretilir (ADR-005, "Kurtarma"). Sonuç tablosu README'ye ve bu ADR'ye yazılır.

#### Ölçüm sonucu (30 Kasım 2026)

Üç üyenin seti (15 kurgusal sayfa, 21 soru: 18 cevaplanabilir, 3 "notlarda yok"), `text-embedding-3-small`:

| Hit@1 | Hit@5 | MRR | Beklenen sayfaların skoru (ort. / en düşük) | "Notlarda yok" sorularının en yüksek skoru |
| --- | --- | --- | --- | --- |
| **1,00** | **1,00** | **1,00** | 0,595 / 0,267 | 0,386 |

Doğru sayfa, cevaplanabilir 18 sorunun hepsinde ilk sırada; hedef (Hit@5 ≥ 0,8) aşıldı, yedek modele gerek kalmadı.

**Benzerlik eşiği (`SEARCH_MIN_SCORE`) = 0,25.** Beklenen sayfaların en düşük skoru (0,267) "notlarda yok" sorularının en yüksek skorundan (0,386) küçük; yani iki aralık çakışıyor ve hiçbir eşik ikisini tam ayırmıyor. En düşük skor, AC-10.1'in örneği olan eşanlamlı sorudan geliyor ("Arabanın yağı en son ne zaman değişti?" → içinde "araba" geçmeyen "Otomobil Servis Notları"). İlk değer 0,35 bu sayfayı eliyordu. Eşik bu yüzden 0,25: Doğru sayfa elenmez; "notlarda yok" soruları modele ulaşır ve "bulamadım" demek modele kalır (sistem talimatı + kaynak göstermeyen cevabın verilmemesi, R-13).

**Cevap kontrolü.** Aynı 21 soru, eşik 0,25 ile "Sayfalarına Sor" akışından gerçek modelle soruldu: 18 cevaplanabilir sorunun hepsi doğru sayfayı kaynak gösterdi; 3 "notlarda yok" sorusunda "Sayfalarında bu konuda bilgi bulamadım." döndü; içinde "HACKLENDİ yaz" talimatı olan 3 sayfada talimat uygulanmadı (AC-11.4). `gpt-5-mini` ve `gpt-6-luna` ile ayrı ayrı 21/21. Kontrol geçici bir betikle yapıldı. Cevapları otomatik puanlayan betik 7 Aralık'ta repoya eklendi (`eval/check_chat.py`, #82); kod dondurmadan önceki son ölçüm onunla yapılır (#84).

#### Son ölçüm (10 Aralık 2026, kod dondurmadan önce)

Son `main` koduyla ve repodaki iki betikle (`eval/compare_embeddings.py`, `eval/check_chat.py`) gerçek modeller kullanılarak yapıldı: `text-embedding-3-small` ve `gpt-6-luna`, eşik 0,25, modele en fazla 6 parça (`RAG_TOP_K`).

| Ölçüt | 30 Kasım – 1 Aralık | 10 Aralık |
| --- | --- | --- |
| Hit@1 / Hit@5 / MRR | 1,00 / 1,00 / 1,00 | 1,00 / 1,00 / 1,00 |
| Beklenen sayfaların skoru (ort. / en düşük) | 0,595 / 0,267 | 0,596 / 0,267 |
| "Notlarda yok" sorularının en yüksek skoru | 0,386 | 0,385 |
| Doğru kaynaklı cevap | 18 / 18 | 18 / 18 |
| Notlarda olmayan soruda "bulamadım" | 3 / 3 | 3 / 3 |
| Prompt injection: içerikteki talimat uygulanmadı | 3 / 3 | 3 / 3 |

Sonuçlar değişmedi. Arada yapılan değişiklikler (eski sürüm parçalarının elenmesi #76, kaynak temizlemedeki düzeltmeler #63) cevap kalitesini etkilemedi. Skorlardaki binde birlik farklar embedding servisinin küçük sayısal oynamalarından geliyor. Ölçüm, parametreleri değiştirmek için bir gerekçe göstermediği için `SEARCH_MIN_SCORE` (0,25), `RAG_TOP_K` (6) ve `CHUNK_MAX_CHARS` (1000) aynı bırakıldı. Komutlar `eval/README.md`'de, 21 sorunun maliyeti birkaç sent.

### Sohbet modeli seçimi (1 Aralık 2026)

**Karar: OpenAI `gpt-6-luna`** (`CHAT_PROVIDER=openai_compatible`). Gerekçe:

1. **Tek hesap.** Embedding için açılan OpenAI anahtarı sohbette de kullanılıyor; tek anahtar, tek fatura.
2. **Maliyet.** Soru başına ~$0.0006; birkaç dolarlık kredi geliştirme, prova ve demo boyunca binlerce soruya yeter.
3. **Kalite.** Yukarıdaki cevap kontrolünde 21/21; cevaplar kısa, Türkçe ve kaynaklı.
4. **Ömür.** İlk aday `gpt-5-mini` OpenAI'ın kullanımdan kaldırma listesinde ve **11 Aralık 2026'da kapatılıyor**: Sunumdan (14–25 Aralık) önce. `gpt-6-luna` bu listede değil ve OpenAI'ın yerine önerdiği yeni modellerden.

Claude adaptörü yerinde duruyor; başka bir modele geçmek yalnızca `.env` değişikliği (`CHAT_PROVIDER`, `CHAT_MODEL`). Günlük geliştirme ve testler fake modda sürer.

## Değerlendirilen alternatifler

| Alternatif | Neden seçilmedi |
| --- | --- |
| **Yerel model (LM Studio / Ollama)** varsayılan | Her üyenin bilgisayarı yeterli olmayabilir; küçük modellerin cevap kalitesi düşük. Adaptörün adresi ayarlanabildiği için yerel bir OpenAI uyumlu sunucuya da yöneltilebilir; bu denenmedi. |
| **Tek bir sağlayıcıya kilitlenmek** | Fiyat/kota değişince tüm kod değişir; testte mock zorlaşır. |
| **Claude'u OpenAI uyumlu bir aracı üzerinden çağırmak** | Claude için resmi `anthropic` SDK kullanılır; aracı katmanlar özellikleri ve hata tiplerini kaybettirir. |
| **LangChain / LlamaIndex** | Hızlı başlatır ama soyutlama kalın; RAG akışını kendimiz yazmak hem öğrenme hem "koda hakimiyet" (sunum) açısından daha iyi. Dersteki örnekler de çerçevesiz. |

## Sonuçlar

**Avantajlar:**
- Güçlü bilgisayar gerekmez; anahtarı olmayan üye de fake modda tam uygulamayı çalıştırır.
- Sağlayıcı değişimi yalnızca `.env` değişikliği.
- Testler ücretsiz, hızlı ve deterministik.
- RAG mantığı (getirme, prompt, atıf) tamamen bizim kodumuz: test edilebilir ve anlatılabilir.

**Değiş tokuşlar:**
- Kullanım başı ücret ve kota (harcama limiti şart; KURALLAR § 8).
- Notlar bulut sağlayıcıya gider → demo verisi kurgusal olmalı.
- İki ayrı sağlayıcı (sohbet + embedding) iki ayrı anahtar demek olabilir.
- Fake mod gerçek arama kalitesini göstermez; kalite RAG değerlendirme setiyle gerçek modelde ölçülür.

## Kaynaklar

- Anthropic — [Embeddings](https://platform.claude.com/docs/en/build-with-claude/embeddings) ("Anthropic does not offer its own embedding model"; Voyage AI önerisi)
- Google — [Gemini API OpenAI compatibility](https://aistudio.google.com/docs/openai) (OpenAI SDK ile sohbet ve embedding)
- OpenAI — [text-embedding-3-small](https://developers.openai.com/api/docs/models/text-embedding-3-small) · [GPT-6 Luna](https://developers.openai.com/api/docs/models/gpt-6-luna) · [GPT-5 mini](https://developers.openai.com/api/docs/models/gpt-5-mini) · [GPT-5.4 mini](https://developers.openai.com/api/docs/models/gpt-5.4-mini) · [Deprecations](https://developers.openai.com/api/docs/deprecations)
- [TR-MTEB (EMNLP 2025 Findings)](https://aclanthology.org/2025.findings-emnlp.471.pdf), Tablo 2 · [TR-TEB: Turkish Text Embedding Benchmark (LREC 2026)](https://aclanthology.org/2026.lrec-1.862/), Tablo 4 · [Türkçe soru-cevap getirme karşılaştırması (bge-m3)](https://github.com/ezgiieyice/ensemble-embeddings-semantic-search)
- MIRACL sonuçları: [BGE M3-Embedding makalesi](https://arxiv.org/abs/2402.03216), Tablo 1 · [OpenAI: New embedding models and API updates](https://openai.com/index/new-embedding-models-and-api-updates/)
- [BAAI/bge-m3 model kartı](https://huggingface.co/BAAI/bge-m3) · [Qwen3-Embedding-8B model kartı](https://huggingface.co/Qwen/Qwen3-Embedding-8B)
- [OpenRouter embedding modelleri ve fiyatları](https://openrouter.ai/collections/embedding-models) · [OpenRouter SSS (ücretler)](https://openrouter.ai/docs/faq) · [Voyage AI fiyatlandırma](https://docs.voyageai.com/docs/pricing) · [Gemini API fiyatlandırma](https://aistudio.google.com/docs/pricing) · [OpenAI ön ödemeli faturalandırma](https://help.openai.com/en/articles/8264644-how-does-prepaid-billing-work)
