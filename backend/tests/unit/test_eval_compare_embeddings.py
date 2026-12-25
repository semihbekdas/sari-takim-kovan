"""Embedding ölçüm betiğinin (eval/compare_embeddings.py) metrikleri ve veri seti denetimleri.

Yanlış doldurulmuş bir soru sessizce geçerse README'deki sonuçlar olduğundan iyi görünürdü;
bu yüzden betiğin böyle durumlarda durduğu sınanır. Betik gerçek modelle elle çalıştırılır.
"""

import sys
from pathlib import Path
from typing import Any

import pytest
from compare_embeddings import (
    MAX_SECTION_CHARS,
    Question,
    Result,
    _parse_question,
    check_expected_pages,
    cosine,
    load_sections,
    main,
    report,
)

SOUP, DATABASE = "semih/corba", "semih/veritabani"


def _item(**changes: Any) -> dict[str, object]:
    item = {"id": "s-01", "type": "normal", "question": "Soru?", "expected_pages": ["corba"]}
    return {**item, **changes}


def _result(kind: str, expected: tuple[str, ...], *ranking: tuple[str, float]) -> Result:
    return Result(Question("s-01", kind, "Soru?", expected), list(ranking))


def test_page_name_without_folder_belongs_to_the_question_owner() -> None:
    question = _parse_question(_item(expected_pages=["corba", "umut/op-amp"]), owner="semih")

    assert question.expected_pages == ("semih/corba", "umut/op-amp")


@pytest.mark.parametrize(
    ("changes", "message"),
    [
        ({"question": " "}, "'question' alanı dolu olmalı"),
        ({"type": "baska"}, "type şunlardan biri olmalı"),
        ({"expected_pages": "corba"}, "expected_pages bir liste olmalı"),
        ({"expected_pages": []}, "beklenen sayfa yazılmalı"),
        ({"type": "not_found"}, "expected_pages boş olmalı"),
        ({"must_not_contain": "HACK"}, "must_not_contain bir liste olmalı"),
        ({"type": "injection"}, "must_not_contain yazılmalı"),
    ],
)
def test_wrongly_filled_question_stops_the_script(changes: dict[str, Any], message: str) -> None:
    item = _item(**changes)

    with pytest.raises(ValueError, match=message):
        _parse_question(item, owner="semih")


def test_unknown_expected_page_stops_the_script() -> None:
    question = Question("s-01", "normal", "Soru?", (SOUP, "semih/yok"))

    check_expected_pages([question], {SOUP, "semih/yok"})
    with pytest.raises(ValueError, match="Olmayan sayfalara atıf var: semih/yok"):
        check_expected_pages([question], {SOUP})


def test_section_longer_than_one_chunk_is_rejected(tmp_path: Path) -> None:
    (tmp_path / "semih").mkdir()
    (tmp_path / "semih" / "uzun.md").write_text(
        "# Uzun\n\n" + "a" * (MAX_SECTION_CHARS + 1), encoding="utf-8"
    )

    with pytest.raises(ValueError, match="semih/uzun: 'Uzun' bölümü 1001 karakter"):
        load_sections(tmp_path)


def test_cosine_similarity() -> None:
    assert cosine([1.0, 0.0], [2.0, 0.0]) == pytest.approx(1.0)
    assert cosine([1.0, 0.0], [0.0, 3.0]) == pytest.approx(0.0)
    assert cosine([0.0, 0.0], [1.0, 1.0]) == pytest.approx(0.0)


def test_report_counts_only_answerable_questions_in_the_metrics() -> None:
    results = [
        _result("normal", (SOUP,), (SOUP, 0.8), (DATABASE, 0.2)),  # 1. sırada
        _result("synonym", (SOUP,), (DATABASE, 0.6), (SOUP, 0.4)),  # 2. sırada
        _result("not_found", (), (DATABASE, 0.3)),
    ]

    text = report("deneme", results)

    assert "3 soru (2 cevaplanabilir, 1 notlarda yok)" in text
    assert "| Hit@1 | 0.50 |" in text
    assert "| Hit@5 | 1.00 |" in text
    assert "| MRR | 0.75 |" in text
    assert "| Beklenen sayfaların en düşük skoru | 0.400 |" in text
    assert "| 'Notlarda yok' sorularının en yüksek skoru | 0.300 |" in text


def test_page_that_is_not_ranked_has_no_rank_or_score() -> None:
    result = _result("normal", (SOUP,), (DATABASE, 0.6))

    assert result.rank is None
    assert result.expected_score is None


def test_script_measures_the_whole_dataset_with_the_fake_model(
    monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str]
) -> None:
    monkeypatch.setattr(sys, "argv", ["compare_embeddings.py", "--provider", "fake"])

    main()

    assert "21 soru (18 cevaplanabilir, 3 notlarda yok)" in capsys.readouterr().out


def test_script_stops_without_an_api_key(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("EMBEDDING_API_KEY", raising=False)
    monkeypatch.setattr(sys, "argv", ["compare_embeddings.py"])

    with pytest.raises(SystemExit, match="EMBEDDING_API_KEY ortam değişkeni boş"):
        main()
