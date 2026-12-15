def make(client, **overrides):
    payload = {
        "first_name": "Anna",
        "last_name": "Kowalska",
        "email": "anna@example.com",
        "group": "CS-21",
        "year": 2,
        "average_grade": 4.5,
    } | overrides
    return client.post("/api/students", json=payload)


def test_health(client):
    assert client.get("/api/health").json()["status"] == "ok"


def test_form_validation(client):
    assert make(client, first_name="   ").status_code == 422
    student = make(client, first_name=" Anna ").json()
    assert student["first_name"] == "Anna"
    url = f"/api/students/{student['id']}"
    for data in ({}, {"year": None}, {"email": None}, {"typo": 1}):
        assert client.patch(url, json=data).status_code == 422
    assert client.patch(url, json={"average_grade": None}).json()["average_grade"] is None


def test_create_and_get(client):
    r = make(client)
    assert r.status_code == 201
    student = r.json()
    assert student["id"] and student["email"] == "anna@example.com"
    assert client.get(f"/api/students/{student['id']}").json() == student


def test_get_missing_returns_404(client):
    assert client.get("/api/students/999").status_code == 404


def test_duplicate_email_conflict(client):
    make(client)
    assert make(client, email="ANNA@example.com").status_code == 409


def test_validation(client):
    assert make(client, year=9).status_code == 422
    assert make(client, average_grade=1.0).status_code == 422
    assert make(client, email="not-an-email").status_code == 422


def test_list_filter_search_and_paginate(client):
    make(client, email="a@x.com", first_name="Anna", group="CS-21", year=1)
    make(client, email="b@x.com", first_name="Bartek", group="CS-22", year=2)
    make(client, email="c@x.com", first_name="Celina", group="CS-22", year=2)

    assert client.get("/api/students").json()["total"] == 3
    assert client.get("/api/students", params={"group": "CS-22"}).json()["total"] == 2
    assert client.get("/api/students", params={"year": 1}).json()["total"] == 1
    found = client.get("/api/students", params={"search": "bart"}).json()["items"]
    assert [s["first_name"] for s in found] == ["Bartek"]

    page = client.get("/api/students", params={"limit": 2, "offset": 2}).json()
    assert page["total"] == 3 and len(page["items"]) == 1


def test_update(client):
    sid = make(client).json()["id"]
    r = client.patch(f"/api/students/{sid}", json={"year": 3})
    assert r.status_code == 200
    assert r.json()["year"] == 3 and r.json()["first_name"] == "Anna"


def test_update_email_conflict(client):
    make(client, email="a@x.com")
    sid = make(client, email="b@x.com").json()["id"]
    assert client.patch(f"/api/students/{sid}", json={"email": "a@x.com"}).status_code == 409


def test_delete(client):
    sid = make(client).json()["id"]
    assert client.delete(f"/api/students/{sid}").status_code == 204
    assert client.get(f"/api/students/{sid}").status_code == 404


def test_stats(client):
    make(client, email="a@x.com", group="CS-21", year=1, average_grade=4.0)
    make(client, email="b@x.com", group="CS-21", year=2, average_grade=5.0)
    make(client, email="c@x.com", group="BA-11", year=2, average_grade=None)
    s = client.get("/api/students/stats").json()
    assert s["total_students"] == 3
    assert s["average_grade"] == 4.5
    assert s["by_year"] == {"1": 1, "2": 2}
    assert {g["group"]: g["count"] for g in s["by_group"]} == {"BA-11": 1, "CS-21": 2}
