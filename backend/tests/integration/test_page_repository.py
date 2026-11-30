"""`SqlPageRepository` gerçek PostgreSQL'e karşı (#9, #52; R-04, R-07, R-08, ağaç, silme).

Her test geri alınan bir işlem içinde çalışır (`db_connection`, conftest.py).
"""

from dataclasses import replace
from datetime import UTC, datetime, timedelta
from uuid import UUID, uuid4

import pytest
from sqlalchemy import Connection, insert, select
from sqlalchemy.exc import IntegrityError

from kovan.application.ports.pages import PageRef, TreeNode
from kovan.domain.content import PageContent
from kovan.domain.errors import ConflictError
from kovan.domain.pages import Page
from kovan.infrastructure.db.page_repository import SqlPageRepository
from kovan.infrastructure.db.tables import pages, users

pytestmark = pytest.mark.integration

NOW = datetime(2026, 11, 26, 12, 0, tzinfo=UTC)
CONTENT = PageContent([{"type": "paragraph", "content": [{"type": "text", "text": "Merhaba"}]}])


def add_user(connection: Connection) -> UUID:
    user_id = uuid4()
    connection.execute(
        insert(users).values(
            id=user_id,
            email=f"{user_id}@ornek.com",
            display_name="Test",
            password_hash="$argon2id$test",
        )
    )
    return user_id


def new_page(owner_id: UUID, parent_id: UUID | None = None) -> Page:
    return Page.create(
        owner_id=owner_id, parent_id=parent_id, title="Dersler", content=CONTENT, now=NOW
    )


@pytest.fixture
def repo(db_connection: Connection) -> SqlPageRepository:
    return SqlPageRepository(db_connection)


@pytest.fixture
def owner(db_connection: Connection) -> UUID:
    return add_user(db_connection)


def test_added_page_is_read_back_with_all_fields(repo: SqlPageRepository, owner: UUID) -> None:
    page = new_page(owner)
    repo.add(page)

    assert repo.get(owner_id=owner, page_id=page.id) == page


def test_child_page_keeps_its_parent(repo: SqlPageRepository, owner: UUID) -> None:
    parent = new_page(owner)
    child = new_page(owner, parent_id=parent.id)
    repo.add(parent)
    repo.add(child)

    found = repo.get(owner_id=owner, page_id=child.id)

    assert found is not None
    assert found.parent_id == parent.id


def test_missing_page_is_none(repo: SqlPageRepository, owner: UUID) -> None:
    assert repo.get(owner_id=owner, page_id=uuid4()) is None


def test_other_users_page_is_not_visible(
    repo: SqlPageRepository, owner: UUID, db_connection: Connection
) -> None:
    page = new_page(owner)
    repo.add(page)
    stranger = add_user(db_connection)

    assert repo.get(owner_id=stranger, page_id=page.id) is None  # R-04


def test_deleted_page_is_not_returned(repo: SqlPageRepository, owner: UUID) -> None:
    page = replace(new_page(owner), deleted_at=NOW)
    repo.add(page)

    assert repo.get(owner_id=owner, page_id=page.id) is None  # R-08


def test_page_of_unknown_user_is_rejected(repo: SqlPageRepository) -> None:
    with pytest.raises(IntegrityError):
        repo.add(new_page(owner_id=uuid4()))


def test_update_with_current_version_saves_the_new_version(
    repo: SqlPageRepository, owner: UUID
) -> None:
    page = new_page(owner)
    repo.add(page)
    later = NOW + timedelta(minutes=1)
    edited = page.edit(title="Yeni başlık", content=PageContent([]), expected_version=1, now=later)

    repo.update(edited, expected_version=1)

    assert repo.get(owner_id=owner, page_id=page.id) == edited


def test_update_with_stale_version_is_a_conflict(repo: SqlPageRepository, owner: UUID) -> None:
    page = new_page(owner)
    repo.add(page)
    first = page.edit(title="İlk sekme", content=CONTENT, expected_version=1, now=NOW)
    repo.update(first, expected_version=1)
    second = page.edit(title="Eski sekme", content=CONTENT, expected_version=1, now=NOW)

    with pytest.raises(ConflictError) as caught:  # R-07
        repo.update(second, expected_version=1)

    assert caught.value.code == "VERSION_CONFLICT"
    found = repo.get(owner_id=owner, page_id=page.id)
    assert found is not None
    assert found.title == "İlk sekme"


def test_other_user_cannot_update_the_page(
    repo: SqlPageRepository, owner: UUID, db_connection: Connection
) -> None:
    page = new_page(owner)
    repo.add(page)
    stranger = add_user(db_connection)
    hijacked = replace(page, owner_id=stranger, title="Ele geçirildi", version=2)

    with pytest.raises(ConflictError):  # R-04: başkasının sayfası güncellenemez
        repo.update(hijacked, expected_version=1)

    found = repo.get(owner_id=owner, page_id=page.id)
    assert found is not None
    assert found.title == "Dersler"


@pytest.mark.ac("AC-05.2")
def test_breadcrumbs_list_ancestors_from_the_top(repo: SqlPageRepository, owner: UUID) -> None:
    root = new_page(owner)
    child = replace(new_page(owner, parent_id=root.id), title="Veritabanı")
    grandchild = replace(new_page(owner, parent_id=child.id), title="Normalizasyon")
    for page in (root, child, grandchild):
        repo.add(page)

    assert repo.breadcrumbs(owner_id=owner, page_id=grandchild.id) == [
        PageRef(root.id, "Dersler"),
        PageRef(child.id, "Veritabanı"),
    ]
    assert repo.breadcrumbs(owner_id=owner, page_id=root.id) == []


def test_breadcrumbs_of_other_users_page_are_empty(
    repo: SqlPageRepository, owner: UUID, db_connection: Connection
) -> None:
    root = new_page(owner)
    child = new_page(owner, parent_id=root.id)
    repo.add(root)
    repo.add(child)

    assert repo.breadcrumbs(owner_id=add_user(db_connection), page_id=child.id) == []


@pytest.mark.ac("AC-05.1")
def test_tree_sorts_titles_in_turkish_alphabetical_order(
    repo: SqlPageRepository, owner: UUID
) -> None:
    # Bayt sırasıyla "Zil" < "Çay" ve "İz" < "Işık" olurdu; Türkçe alfabede tersi doğru.
    for title in ["Zil", "Öykü", "Ocak", "İz", "Işık", "Çay", "Cam"]:
        repo.add(replace(new_page(owner), title=title))

    titles = [node.title for node in repo.tree(owner_id=owner, limit=1000)]

    assert titles == ["Cam", "Çay", "Işık", "İz", "Ocak", "Öykü", "Zil"]


def test_tree_has_only_own_live_pages_and_has_children_ignores_deleted(
    repo: SqlPageRepository, owner: UUID, db_connection: Connection
) -> None:
    parent = new_page(owner)
    child = replace(new_page(owner, parent_id=parent.id), title="Veritabanı")
    leaf = replace(new_page(owner), title="Yalnız")
    deleted_child = replace(new_page(owner, parent_id=leaf.id), title="Silinen", deleted_at=NOW)
    others = new_page(add_user(db_connection))
    for page in (parent, child, leaf, deleted_child, others):
        repo.add(page)

    assert repo.tree(owner_id=owner, limit=1000) == [
        TreeNode(parent.id, None, "Dersler", has_children=True),
        TreeNode(child.id, parent.id, "Veritabanı", has_children=False),
        TreeNode(leaf.id, None, "Yalnız", has_children=False),
    ]
    assert len(repo.tree(owner_id=owner, limit=2)) == 2


@pytest.mark.ac("AC-06.1")
def test_delete_tree_marks_page_and_all_subpages_and_bumps_their_versions(
    repo: SqlPageRepository, owner: UUID, db_connection: Connection
) -> None:
    root = new_page(owner)
    child = new_page(owner, parent_id=root.id)
    grandchild = new_page(owner, parent_id=child.id)
    sibling = new_page(owner, parent_id=root.id)
    for page in (root, child, grandchild, sibling):
        repo.add(page)
    later = NOW + timedelta(hours=1)

    assert repo.delete_tree(owner_id=owner, page_id=child.id, now=later) == 2

    rows = {
        row.id: row
        for row in db_connection.execute(
            select(pages.c.id, pages.c.deleted_at, pages.c.version, pages.c.updated_at)
        )
    }
    for deleted in (child.id, grandchild.id):
        assert (rows[deleted].deleted_at, rows[deleted].version) == (later, 2)
        assert rows[deleted].updated_at == later  # indeksleme 10 sn bekleme süresini buradan sayar
    for kept in (root.id, sibling.id):
        assert (rows[kept].deleted_at, rows[kept].version) == (None, 1)


def test_delete_tree_does_not_touch_other_users_page(
    repo: SqlPageRepository, owner: UUID, db_connection: Connection
) -> None:
    page = new_page(owner)
    repo.add(page)

    deleted = repo.delete_tree(owner_id=add_user(db_connection), page_id=page.id, now=NOW)

    assert deleted == 0
    assert repo.get(owner_id=owner, page_id=page.id) is not None


def test_deleted_page_cannot_be_saved_even_with_the_current_version(
    repo: SqlPageRepository, owner: UUID
) -> None:
    page = new_page(owner)
    repo.add(page)
    repo.delete_tree(owner_id=owner, page_id=page.id, now=NOW)

    # Silmeden sonra sürüm 2'dir; o sürümle bile kayıt sayfayı geri getirmemeli.
    with pytest.raises(ConflictError):
        repo.update(replace(page, version=3), expected_version=2)
