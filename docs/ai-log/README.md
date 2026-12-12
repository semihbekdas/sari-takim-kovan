# Yapay Zeka Kullanım Günlüğü

> Ders kriteri: *"Kullanılan yapay zeka araçları ve kullanım şekli proje dokümantasyonunda açıkça belirtilmelidir."*
> Bu günlük README'deki **"Kullanılan Yapay Zeka Araçları"** ve **"Karşılaşılan Zorluklar ve Çözümler"** bölümlerinin kaynağıdır. Önemli her yapay zeka etkileşimi kısa bir kayıt olarak eklenir.

## Kim nereye yazar?

Herkes **kendi dosyasına** yazar; böylece aynı anda açılan PR'lar bu dosyalarda çakışmaz. Yeni kayıt dosyanın **en altına** eklenir.

**Tarih:** Kaydın başındaki tarih, işin commit edildiği gündür. Bazı işlerin ilk taslağı daha önce yapay zekayla hazırlanıp ilgili sprintte incelenerek commit edildi. Gerekirse taslağın tarihi kaydın içinde ayrıca belirtilir (README § 7.2, "Çalışma düzeni").

Eski `docs/ai-log.md` yalnızca buraya yönlendiren kısa bir not olarak duruyor; ona kayıt eklenmez.

| Dosya | İçerik |
| --- | --- |
| [ortak.md](ortak.md) | Projenin başlangıcındaki planlama oturumları ve ekip kararları |
| [semih.md](semih.md) | Semih (İP-C: yapay zeka, backend iskeleti, CI) |
| [ozlem.md](ozlem.md) | Özlem (İP-B: kimlik, içerik ve arama) |
| [umut.md](umut.md) | Umut (İP-A: sayfalar, editör, docker-compose, frontend) |

## Kayıt şablonu

```markdown
### YYYY-AA-GG — <kısa başlık>
- **Kim:** <üye>
- **Araç / model:** <Claude Code (model), Copilot, …>
- **Amaç:** <ne yaptırıldı>
- **Prompt (özet veya tamamı):** <…>
- **Sonuç:** <ne üretildi, hangi dosyalar/PR>
- **Yapay zekanın hataları / eksikleri:** <…>
- **Bizim müdahalemiz:** <neyi düzelttik, neden>
- **Ders çıkarımı:** <bir dahakine ne yaparız>
```

> **"Bizim müdahalemiz" alanına ne yazılır?** Yapay zekanın çıktısını okuyunca neyi değiştirdiğimiz, neye itiraz ettiğimiz ya da neye karar verdiğimiz. Ders "Agentic Engineering" istiyor ve bu alan o işin kanıtı. Değişiklik yoksa "okundu, değişiklik yok" yazılır, alan boş bırakılmaz. "Kim" alanına oturumu yürüten üyenin adı yazılır.
