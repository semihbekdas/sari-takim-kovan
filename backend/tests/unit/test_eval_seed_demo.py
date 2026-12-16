"""Demo verisi betiği: Markdown sayfaları uygulamanın kabul ettiği bloklara çevriliyor (#101)."""

from compare_embeddings import EVAL_DIR, split_markdown
from seed_demo import PARENT_TITLES, to_blocks, to_inline

from kovan.domain.content import PageContent


def test_bold_and_code_become_styled_text() -> None:
    assert to_inline("**1NF:** tek değer, `ORDER BY`") == [
        {"type": "text", "text": "1NF:", "styles": {"bold": True}},
        {"type": "text", "text": " tek değer, ", "styles": {}},
        {"type": "text", "text": "ORDER BY", "styles": {"code": True}},
    ]


def test_sections_become_headings_paragraphs_and_list_items() -> None:
    title, sections = split_markdown("# Çorba\n\n## Malzemeler\n\n- mercimek\n- tuz\n\nKaynat.")

    blocks = to_blocks(title, sections)

    assert [block["type"] for block in blocks] == [
        "heading",
        "bulletListItem",
        "bulletListItem",
        "paragraph",
    ]
    assert blocks[0]["content"][0]["text"] == "Malzemeler"


def test_every_dataset_page_is_valid_page_content() -> None:
    # Uygulama aynı doğrulamayı yapar (R-06); geçersiz blok 422 alırdı.
    pages = sorted((EVAL_DIR / "dataset").glob("*/*.md"))
    assert {path.parent.name for path in pages} == set(PARENT_TITLES)

    for path in pages:
        title, sections = split_markdown(path.read_text(encoding="utf-8"))
        blocks = to_blocks(title, sections)
        assert blocks
        assert PageContent(blocks).blocks == blocks
