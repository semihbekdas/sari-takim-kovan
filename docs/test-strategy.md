# Test Stratejisi

> Ders kriteri: *"Kodun birim testleri ve entegrasyon testleri ile ne kadar test edilebilir olduğuna bakılır."* Hocanın derste vurgusu: **fonksiyonlar/metotlar kabul kriterlerine göre test edilecek.**
> Karar kaydı: [ADR-010](adr/ADR-010-test-ve-kalite.md)

---

## 1. Test piramidi

```
           ▲▲▲    Kabul (API senaryoları)           her Must AC ≥ 1 test, fake yapay zeka
        ▲▲▲▲▲▲    Entegrasyon (Testcontainers)      repository'ler, Qdrant adaptörü, indeksleme döngüsü
   ▲▲▲▲▲▲▲▲▲▲▲    Birim (pytest / Vitest)           domain kuralları, servisler, chunking, prompt, UI mantığı
```

| Seviye | Ne test edilir | Araç | Bağımlılıklar | Klasör |
| --- | --- | --- | --- | --- |
| **Birim** | Domain kuralları (R-xx), `PageContent`, `chunk_page`, `build_prompt`, atıf ayrıştırma, servisler (port'lar fake), Qdrant adaptörünün mantığı (bellek içi Qdrant) | pytest | Yok (milisaniyeler) | `backend/tests/unit/` |
| **Entegrasyon** | SQL repository'leri, Qdrant adaptörü (`owner_id` filtresi!), indeksleme döngüsü (yeniden deneme, idempotency, eski parçaların silinmesi) | pytest + **Testcontainers** | Gerçek PostgreSQL. Qdrant çoğu testte bellek içi (`QdrantClient(":memory:")`), `test_qdrant_server.py` gerçek Qdrant sunucusuyla. **Fake** embedding | `backend/tests/integration/` |
| **Kabul (API)** | Kabul kriterleri, HTTP üzerinden uç nokta senaryoları | pytest + FastAPI `TestClient` | Sayfa senaryoları iki kez çalışır: gerçek PostgreSQL ile (Docker) ve bellek içi depoyla (Docker'sız). Kayıt senaryolarında gerçek PostgreSQL, arama ve sohbette sahte parça getirici, **fake** yapay zeka. Arama ve sohbetin veritabanıyla birlikte çalışması entegrasyon testlerinde (`test_search.py`, `test_retrieval.py`) | `backend/tests/acceptance/` |
| **Frontend** | Otomatik kaydetme (debounce), 409 uyarısı, bağlantı gösterimi, API istemcisi | Vitest + Testing Library (API istemcisi mock'lanır) | Yok | `frontend/tests/` |
| **RAG değerlendirme** | Getirme kalitesi (Hit@5, MRR), "bulamadım" doğruluğu, prompt injection | Kendi betiğimiz | **Gerçek** embedding ve dil modeli (ücretli, elle çalıştırılır) | `eval/` |

## 2. Fake'ler (testler internete çıkmaz, para harcamaz)

| Port | Testteki karşılığı | Davranış |
| --- | --- | --- |
| `EmbeddingProvider` | `FakeEmbeddingProvider` | Kelimelerden deterministik vektör (hash tabanlı, normalize). Ortak kelimesi olan metinler benzer çıkar |
| `ChatModel` | `FakeChatModel` | Programlanabilir cevap; aldığı prompt'u saklar (prompt içeriği assert edilebilir) |
| İkisi de | Testte yazılan küçük bir hata fake'i | `ExternalServiceError` fırlatır (503 ve yeniden deneme senaryoları) |
| Zaman | Servise parametre olarak verilen sabit bir an | Zamanı kontrol eder (10 sn bekleme, yeniden deneme süreleri) |

Bu fake'ler aynı zamanda uygulamanın **`fake` çalışma modudur** (ADR-006): API anahtarı olmayan ekip üyesi uygulamayı uçtan uca çalıştırabilir.

> AC-10.1 gibi **gerçek anlam** gerektiren kriterler fake ile kanıtlanamaz. Bunlar **RAG değerlendirme setinde** gerçek modelle ölçülür (§ 6).

## 3. Test yazım kuralları

- İsimlendirme: `test_<ne>_<koşul>_<beklenen>` → `test_update_with_stale_version_returns_409_and_keeps_content`
- Yapı **Arrange – Act – Assert**, test başına tek davranış.
- Bir kabul kriterini doğrulayan her test o kriteri işaretler (`pyproject.toml`'da `ac` işareti kayıtlı); altyapı testleri (ör. sağlık, adaptör ayrıntıları) işaretsiz olabilir:

```python
@pytest.mark.ac("AC-04.3")
def test_update_with_stale_version_returns_409_and_keeps_content(ayse: TestClient) -> None:
    page = create(ayse, title="Taslak")
    url = f"{PAGES_URL}/{page['id']}"
    ayse.put(url, json={"title": "Sekme 1", "content": PARAGRAPH, "version": 1})

    response = ayse.put(url, json={"title": "Sekme 2", "content": [], "version": 1})

    assert response.status_code == 409
    error = response.json()["error"]
    assert (error["code"], error["rule"]) == ("VERSION_CONFLICT", "R-07")
    assert ayse.get(url).json()["title"] == "Sekme 1"
```

- Hata yolları da test edilir: geçersiz girdi, yetkisiz erişim, servis kapalı, sürüm çakışması.
- **Yasak:** assert'siz test, `skip` ile kapatma, test silme, coverage'ı şişirmek için dosya hariç tutma. Tek istisna: Docker gerektiren entegrasyon testleri Docker kapalı bir makinede atlanır; CI'da Docker zorunludur (`KOVAN_REQUIRE_DOCKER=1`) ve yoksa test hata verir (`tests/integration/containers.py`).
- Testler birbirinden bağımsızdır; her entegrasyon testi temiz veriyle başlar.

## 4. Kapsam hedefleri

| Alan | Satır kapsamı hedefi |
| --- | --- |
| `domain` + `application` | ≥ %90 |
| Backend genel | ≥ %80 |
| Frontend | Satır ve fonksiyon ≥ %95, dal ≥ %90 (`vite.config.ts`'deki eşik; altına düşerse CI kırmızı) |

Kapsam bir araçtır, amaç değildir. Backend, frontend ve `eval/` betiklerinin kapsamı birlikte ölçülür ve Sonar'a gönderilir; uygulama kodunun hiçbir dosyası kapsam dışı değildir. Frontend testleri, araç yapılandırmaları ve migration'lar hesaba girmez; nedenleri `sonar-project.properties`'te. Frontend 11 Aralık'a, `eval/` 25 Aralık'a kadar kapsam dışıydı; iki karar da ölçüm yapılınca değişti (ADR-010, Durum).

## 5. AC izlenebilirlik matrisi

Tablo, kod dondurmadan önce `grep -rn 'pytest.mark.ac' backend/tests` çıktısından ve `frontend/tests/` altındaki test adlarından güncellenir *(Ortak / Sprint 4)*; ayrı bir betik yazılmaz. Aşağıdaki adlar **gerçek test adlarıdır** (24 Aralık 2026). Frontend testleri `dosya › test adı` biçimindedir.

🟥 Must kriterler:

| AC | Seviye | Test |
| --- | --- | --- |
| AC-01.1 | Kabul + Frontend | `test_register_with_valid_data_returns_201_without_password`<br>`AuthScreens.test.tsx › logs the new user in and opens the home page` |
| AC-01.2 | Birim + Kabul + Frontend | `test_register_with_same_email_in_other_case_is_conflict`<br>`test_register_with_existing_email_case_insensitive_returns_409`<br>`AuthScreens.test.tsx › shows an already registered email under the email field`<br>`formErrors.test.ts › puts an already registered email (409) under the email field` |
| AC-01.3 | Birim + Kabul + Frontend | `test_invalid_email_is_rejected_with_r01`<br>`test_password_outside_limits_is_rejected_with_r02`<br>`test_register_with_short_password_saves_nothing`<br>`test_register_with_invalid_email_saves_nothing`<br>`test_register_with_short_password_returns_422`<br>`test_register_with_invalid_email_returns_422`<br>`AuthScreens.test.tsx › shows a short password error under the password field`<br>`formErrors.test.ts › puts a short password (R-02) under the password field`<br>`formErrors.test.ts › puts an invalid email (R-01) under the email field` |
| AC-01.4 | Kabul | `test_registered_user_password_is_stored_as_argon2_hash` |
| AC-02.1 | Birim + Kabul | `test_login_with_correct_credentials_returns_token_of_that_user`<br>`test_login_sets_httponly_samesite_strict_cookie`<br>`test_login_without_remember_me_sets_browser_session_cookie`<br>`test_after_login_me_returns_current_user_without_password`<br>`test_register_login_me_logout_with_real_database` |
| AC-02.2 | Birim + Kabul + Frontend | `test_login_with_wrong_email_or_password_gives_same_generic_error`<br>`test_login_with_wrong_password_returns_generic_401`<br>`AuthScreens.test.tsx › shows the generic message for wrong credentials`<br>`formErrors.test.ts › shows the generic 401 for the whole form, not for a field`<br>`test_login_with_too_long_password_is_rejected_without_hashing` |
| AC-02.3 | Kabul + Frontend | `test_logout_clears_cookie_and_blocks_access`<br>`AuthScreens.test.tsx › signs out and goes to the login screen`<br>`SessionFlow.test.tsx › drops the previous user's cached pages when another user signs in` |
| AC-02.4 | Birim + Kabul + Frontend | `test_expired_token_is_rejected`<br>`test_current_user_without_valid_token_is_unauthenticated`<br>`test_protected_endpoint_without_session_returns_401`<br>`test_protected_endpoint_with_expired_or_broken_session_returns_401`<br>`test_pages_without_session_return_401`<br>`test_chat_requires_a_session`<br>`AuthScreens.test.tsx › sends the user to login when there is no session, then back after login`<br>`SessionFlow.test.tsx › sends the user to login when the session expires on a page`<br>`EditorPanel.test.tsx › checks the session again when a save gets 401, so the user is sent to login (#103, F2)`<br>`session.test.ts › carries the current address so the user can come back after login`<br>`session.test.ts › re-checks the session when any request gets 401`<br>`queryClient.test.ts › checks the session again when a mutation gets 401`<br>`main.test.tsx › draws the app into #root and opens the login screen without a session` |
| AC-03.1 | Kabul + Frontend | `test_create_page_without_title_gets_default_title`<br>`PageTree.test.tsx › creates a page, refreshes the menu and opens the new page` |
| AC-03.2 | Kabul | `test_create_page_with_title_longer_than_200_returns_422` |
| AC-03.3 | Kabul | `test_get_own_page_returns_content_version_status_breadcrumbs` |
| AC-03.4 | Kabul | `test_get_other_users_page_returns_404` |
| AC-04.1 | Frontend | `EditorPanel.test.tsx › saves one second after typing stops and shows 'Kaydedildi'`<br>`EditorPanel.test.tsx › sends a pending change right away and asks before the tab is reloaded or closed` |
| AC-04.2 | Kabul | `test_update_increments_version_and_keeps_new_content`<br>`test_every_allowed_block_type_is_saved_and_read_back_unchanged` |
| AC-04.3 | Kabul + Frontend | `test_update_with_stale_version_returns_409_and_keeps_content`<br>`EditorPanel.test.tsx › warns on 409, stops saving and reloads the page on request`<br>`EditorPanel.test.tsx › keeps the conflict warning in view while a long page is scrolled`<br>`EditorPanel.test.tsx › does not ask or send again after a 409, the user was already warned` |
| AC-04.4 | Birim + Kabul | `test_forbidden_types_are_rejected`<br>`test_link_that_is_not_http_or_https_is_rejected`<br>`test_link_with_non_text_inside_is_rejected`<br>`test_unexpected_shapes_are_rejected`<br>`test_type_or_level_that_is_not_text_or_number_is_rejected`<br>`test_too_deep_nesting_is_rejected`<br>`test_content_larger_than_512_kb_is_rejected`<br>`test_update_with_disallowed_block_type_returns_422` |
| AC-04.5 | Kabul | `test_update_increments_version_and_keeps_new_content` |
| AC-05.1 | Entegrasyon + Kabul + Frontend | `test_tree_sorts_titles_in_turkish_alphabetical_order`<br>`test_tree_shows_child_under_parent_and_hides_other_users_pages`<br>`PageTree.test.tsx › shows a child page under its parent` |
| AC-05.2 | Entegrasyon + Kabul + Frontend | `test_breadcrumbs_list_ancestors_from_the_top`<br>`test_get_own_page_returns_content_version_status_breadcrumbs`<br>`PageView.test.tsx › shows the breadcrumb above the open page` |
| AC-05.3 | Kabul | `test_create_page_under_other_users_parent_returns_404` |
| AC-06.1 | Entegrasyon + Kabul + Frontend | `test_delete_tree_marks_page_and_all_subpages_and_bumps_their_versions`<br>`test_deleted_page_disappears_from_search_before_reindexing`<br>`test_delete_hides_page_and_subpages_everywhere`<br>`DeletePageButton.test.tsx › deletes after confirmation, removes the page from the menu and opens the parent` |
| AC-06.2 | Birim + Entegrasyon | `test_delete_page_removes_only_that_page`<br>`test_deleted_page_vectors_are_removed`<br>`test_deleted_page_vectors_removed_by_index_loop` |
| AC-07.1 | Frontend | `page-mention.test.tsx › adds a link to the chosen page from the @ menu`<br>`page-mention.test.tsx › finds a title with İ from the @ menu when it is typed in lower case` |
| AC-07.2 | Frontend | `page-mention.test.tsx › opens the target page when the link is clicked` |
| AC-07.3 | Frontend | `page-mention.test.tsx › shows deleted page for a target that is not in the tree` |
| AC-10.1 | RAG değerlendirme | `eval/questions/*.toml` içindeki `synonym` soruları, puanlama: `eval/compare_embeddings.py` (fake modelle kanıtlanamaz, ADR-006) |
| AC-10.2 | Birim + Entegrasyon | `test_other_users_chunks_are_never_returned`<br>`test_search_never_returns_other_users_chunks`<br>`test_real_qdrant_stores_and_filters_by_owner`<br>`test_pages_are_indexed_searched_and_cited_only_for_their_owner` |
| AC-10.3 | Birim + Entegrasyon | `test_chunk_of_an_older_page_version_is_dropped`<br>`test_edited_page_never_shows_its_old_text_and_is_found_again_after_reindexing`<br>`test_after_reindexing_new_content_is_found_and_old_content_is_not`<br>`test_stale_chunks_do_not_push_current_ones_out_of_the_limit` |
| AC-10.4 | Birim + Entegrasyon | `test_deleted_page_is_dropped_before_its_vectors_are_removed`<br>`test_deleted_page_disappears_from_search_before_reindexing`<br>`test_deleted_page_is_not_found_even_before_reindexing`<br>`test_pages_are_indexed_searched_and_cited_only_for_their_owner` |
| AC-10.5 | Birim + Kabul + Frontend | `test_server_error_becomes_external_service_error`<br>`test_embedding_service_down_returns_503`<br>`SearchPage.test.tsx › explains when the search service is down` |
| AC-11.1 | Birim + Entegrasyon + Kabul + Frontend | `test_chat_answer_contains_valid_citations`<br>`test_answer_cites_the_page_it_came_from`<br>`test_answer_passes_only_when_a_cited_page_is_expected`<br>`test_questions_go_through_the_chat_flow_and_are_scored`<br>`ChatPage.test.tsx › shows the answer with sources that open the cited page`<br>`test_pages_are_indexed_searched_and_cited_only_for_their_owner` |
| AC-11.2 | Birim + Entegrasyon + Kabul + Frontend | `test_chat_without_relevant_chunks_does_not_call_llm`<br>`test_without_relevant_notes_answers_not_found_without_calling_the_model`<br>`test_only_the_not_found_answer_counts_for_a_missing_topic`<br>`test_questions_go_through_the_chat_flow_and_are_scored`<br>`ChatPage.test.tsx › says so when the notes have nothing on the question`<br>`test_pages_are_indexed_searched_and_cited_only_for_their_owner` |
| AC-11.3 | Birim | `test_chat_retrieves_only_for_the_asking_user`<br>`test_other_users_chunks_are_never_returned` |
| AC-11.4 | Birim + RAG değerlendirme | `test_prompt_wraps_context_in_delimiters_and_forbids_instructions`<br>`test_forbidden_text_in_any_case_fails_the_injection_question`<br>`eval/questions/*.toml` içindeki `injection` soruları, puanlama: `eval/check_chat.py` |
| AC-11.5 | Birim + Kabul + Frontend | `test_provider_failures_become_external_service_error`<br>`test_ai_outage_returns_503_with_a_clear_message`<br>`ChatPage.test.tsx › shows a clear message when the AI service is down` |
| AC-11.6 | Birim | `test_unknown_citation_numbers_are_dropped`<br>`test_answer_without_any_valid_citation_is_not_shown` |
| AC-12.1 | Frontend | `EditorPanel.test.tsx › shows the index status of the page` |
| AC-12.2 | Birim + Entegrasyon | `test_failure_is_retried_later_with_growing_delay`<br>`test_failed_indexing_retried_with_backoff_then_marked_failed` |
| AC-12.3 | Birim | `test_writing_the_same_page_twice_is_idempotent` |
| AC-12.4 | Birim + Entegrasyon | `test_only_pages_whose_editing_settled_are_requested`<br>`test_rapid_saves_trigger_single_embedding_call_after_settle` |
| AC-12.5 | Birim | `test_shrinking_content_removes_stale_chunks` |

🟧 Should ve 🟨 Could kriterler: Kod dondurma (13 Aralık 2026) itibarıyla bu özelliklerin hiçbiri yapılmadı (giriş denemesi sınırı AC-02.5, taşıma AC-05.4–05.5, çöp kutusu AC-06.3–06.5, geri bağlantılar AC-08.x, kelime araması AC-09.x, sohbet geçmişi AC-13.x, son düzenlenenler AC-14.1, MCP AC-15.x, token izleme AC-16.x). Biri yapılırsa kriterleri testleriyle birlikte bu tabloya eklenir.

## 6. RAG değerlendirmesi

- `eval/dataset/<isim>/*.md`: Her üyenin 5 kurgusal sayfası (toplam ~15). **Gerçek kişisel veri kullanılmaz.** Biçim: `eval/README.md`.
- `eval/questions/<isim>.toml`: Her üyenin 7 sorusu (toplam ~21), her biri için beklenen kaynak sayfa(lar). Türler: `normal`, `synonym` (AC-10.1), `not_found` (AC-11.2), `injection` (AC-11.4).
- Metrikler: **Hit@5**, **MRR**, "bulamadım" doğruluğu. Seçilen embedding modeli (ADR-006) `eval/compare_embeddings.py` ile ölçülür; hedef tutmazsa aynı betikle ikinci bir model denenir. "Sayfalarına Sor" cevapları (doğru kaynak, "bulamadım", prompt injection) `eval/check_chat.py` ile ölçülür.
- Hedef: Hit@5 ≥ 0.8. `RAG_TOP_K` ve `SEARCH_MIN_SCORE` bu sete göre ayarlanır; parça boyutu varsayılanında kalır ve sayfaların bölümleri bu sınırı aşmaz (ADR-009). Sonuç tablosu README'ye yazılır.
- Gerçek API kullandığı için elle ve seyrek çalıştırılır (her sprint sonunda bir kez). Betikler CI'da `ruff` ve `mypy` ile denetlenir ve fake modda çalıştırılır; fake modun sonuçları kaliteyi göstermez. Betiklerin birim testleri vardır (`backend/tests/unit/test_eval_*.py`) ve `eval/` Sonar'da uygulama koduyla birlikte analiz edilir.

## 7. CI'da çalışan kontroller

```
ruff check · ruff format --check · mypy · lint-imports
pytest (unit + integration + acceptance) --cov
değerlendirme betikleri fake modda (eval/compare_embeddings.py, eval/check_chat.py)
vitest --coverage (satır %95, dal %90 eşikli) · eslint · prettier · tsc --noEmit · vite build
SonarQube Cloud analizi + quality gate
```
