"""`GET /workspaces/{id}/directory` — the assignee picker's roster (FE-11).

The bug: the picker read the member list, which requires `workspace.manage_members`,
so an ordinary member saw an empty dropdown and a 403 was swallowed on the way.
The fix is a member-level endpoint that answers only what a picker needs.
"""

from fastapi.testclient import TestClient

from app import Role
from conftest import as_user, clear_auth, make_user


def create_workspace(client: TestClient, user_id: str = "owner", slug: str | None = None):
    as_user(client, user_id)
    resp = client.post(
        "/workspaces",
        json={"name": "WS", "slug": slug or f"ws-{user_id}", "description": "x"},
    )
    assert resp.status_code == 201, resp.text
    return resp.json()


def add_member(client, db_session, workspace_id, email, role, user_id):
    owner_resp = client.post(
        f"/workspaces/{workspace_id}/invites",
        json={"email": email, "role": role},
    )
    assert owner_resp.status_code == 201, owner_resp.text
    token = owner_resp.json()["token"]

    make_user(db_session, user_id, email=email)
    clear_auth(client)
    as_user(client, user_id)
    accept_resp = client.post("/invites/accept", json={"token": token})
    assert accept_resp.status_code == 201, accept_resp.text


def test_member_reads_the_directory(client, db_session):
    """A plain member — the role that was seeing nothing — gets the roster."""
    ws = create_workspace(client)
    add_member(client, db_session, ws["id"], "member@example.com", Role.MEMBER.value, "plain-member")

    as_user(client, "plain-member")
    resp = client.get(f"/workspaces/{ws['id']}/directory")

    assert resp.status_code == 200, resp.text
    entries = resp.json()
    ids = {e["user_id"] for e in entries}
    assert ids == {"owner", "plain-member"}
    assert all(e["display_name"] for e in entries)


def test_directory_carries_no_contact_details(client, db_session):
    """Narrower than the member list on purpose — this is a member-level read."""
    ws = create_workspace(client)
    add_member(client, db_session, ws["id"], "member@example.com", Role.MEMBER.value, "plain-member")

    as_user(client, "plain-member")
    entry = client.get(f"/workspaces/{ws['id']}/directory").json()[0]

    assert set(entry) == {"user_id", "display_name"}
    assert "email" not in entry
    assert "role" not in entry


def test_directory_includes_the_owner_so_a_task_can_be_assigned_back(client):
    ws = create_workspace(client)
    as_user(client, "owner")

    entries = client.get(f"/workspaces/{ws['id']}/directory").json()

    assert [e["user_id"] for e in entries] == ["owner"]


def test_guest_is_refused(client, db_session):
    ws = create_workspace(client)
    add_member(client, db_session, ws["id"], "guest@example.com", Role.GUEST.value, "guest-user")

    as_user(client, "guest-user")
    resp = client.get(f"/workspaces/{ws['id']}/directory")

    assert resp.status_code == 403, resp.text


def test_non_member_is_refused(client):
    ws = create_workspace(client)

    as_user(client, "stranger")
    resp = client.get(f"/workspaces/{ws['id']}/directory")

    assert resp.status_code == 403, resp.text


def test_unknown_workspace_is_404_not_an_empty_roster(client):
    """An empty list would read as "nobody can be assigned", which is a lie."""
    as_user(client, "owner")
    resp = client.get("/workspaces/does-not-exist/directory")

    assert resp.status_code == 404, resp.text
