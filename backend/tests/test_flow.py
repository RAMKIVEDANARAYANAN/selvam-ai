from app import sarvam

FEE = {"doc_type": "fee_notice", "provider": "Sunrise Public School", "amount": 100000, "date": "2027-01-15",
       "discount_percent": 10, "late_fee": 500,
       "instalment_dates": ["2027-01-15", "2027-04-15", "2027-07-15", "2027-10-15"]}
RECEIPT = {"doc_type": "payment_receipt", "provider": "Sunrise Public School", "amount": 90000, "date": "2027-01-10"}


def upload(client, monkeypatch, fields, content):
    monkeypatch.setattr(sarvam, "extract", lambda *a: fields)
    doc = client.post("/api/documents", files={"file": (f"{content}.png", content.encode(), "image/png")}).json()
    return client.post(f"/api/documents/{doc['id']}/confirm", json=fields)


def test_saving_is_verified_only_by_a_matching_receipt(client, monkeypatch):
    assert upload(client, monkeypatch, FEE, "notice").status_code == 200
    home = client.get("/api/home").json()
    assert home["potential"] == 10000
    oid = next(o["id"] for o in home["opportunities"] if o["saving"] == 10000)

    assert client.post(f"/api/opportunities/{oid}/approve").json()["state"] == "approved"
    assert client.get("/api/home").json()["verified"] == 1200

    upload(client, monkeypatch, {**RECEIPT, "amount": 25000}, "wrong")
    assert client.get("/api/home").json()["verified"] == 1200

    upload(client, monkeypatch, RECEIPT, "receipt")
    assert client.get("/api/home").json()["verified"] == 11200


def test_same_file_is_not_added_twice(client, monkeypatch):
    upload(client, monkeypatch, FEE, "notice")
    again = client.post("/api/documents", files={"file": ("n.png", b"notice", "image/png")}).json()
    assert again["duplicate"] is True


def test_visitors_do_not_see_each_others_data(client, monkeypatch):
    upload(client, monkeypatch, FEE, "notice")
    client.cookies.clear()
    assert client.get("/api/documents").json() == []


def test_dismissed_saving_is_not_shown(client):
    oid = next(o["id"] for o in client.get("/api/home").json()["opportunities"] if o["state"] == "potential")
    assert client.post(f"/api/opportunities/{oid}/dismiss").status_code == 200
    assert oid not in [o["id"] for o in client.get("/api/home").json()["opportunities"]]


def test_questions_are_answered_from_records_when_the_model_is_down(client, monkeypatch):
    def down(*a):
        raise TimeoutError()
    monkeypatch.setattr(sarvam, "chat", down)
    r = client.post("/api/ask", json={"text": "What is due?"}).json()
    assert r["fallback"] is True
    assert "Electricity bill: ₹2,340" in r["answer"]


def test_marking_an_unknown_bill_as_paid_is_refused(client):
    assert client.post("/api/obligations/999999/mark-paid").status_code == 404


def test_search_returns_nothing_when_no_entry_is_close(client, monkeypatch):
    monkeypatch.setattr(sarvam, "embed", lambda texts: [[1.0, 0.0] if t.startswith("task:") else [0.5, 0.0] for t in texts])
    from app.features import spending
    spending._vectors.clear()
    assert client.post("/api/transactions/search", json={"text": "cricket"}).json() == []
    spending._vectors.clear()

def test_wrong_type_and_large_files_are_refused(client):
    assert client.post("/api/documents", files={"file": ("a.txt", b"hi", "text/plain")}).status_code == 415
    big = b"0" * (4 * 1024 * 1024 + 1)
    assert client.post("/api/documents", files={"file": ("a.png", big, "image/png")}).status_code == 413


def test_bill_can_be_edited_and_deleted(client, monkeypatch):
    bill = client.get("/api/home").json()["obligations"]
    oid = next(o["id"] for o in bill if o["status"] == "unpaid")
    body = {"title": "Power bill", "amount": 2500, "due": "2027-01-01"}
    assert client.patch(f"/api/obligations/{oid}", json=body).status_code == 200
    assert client.get(f"/api/obligations/{oid}").json()["obligation"]["amount"] == 2500
    assert client.delete(f"/api/obligations/{oid}").status_code == 200
    assert client.get(f"/api/obligations/{oid}").status_code == 404


def test_deleting_a_fee_removes_its_saving_and_allows_upload_again(client, monkeypatch):
    upload(client, monkeypatch, FEE, "notice")
    fee = next(o for o in client.get("/api/home").json()["obligations"] if o["type"] == "school")
    changed = {"title": "Fee", "amount": 5, "due": fee["due"]}
    assert client.patch(f"/api/obligations/{fee['id']}", json=changed).status_code == 409
    client.delete(f"/api/obligations/{fee['id']}")
    assert client.get("/api/home").json()["potential"] == 0
    assert upload(client, monkeypatch, FEE, "notice").status_code == 200
