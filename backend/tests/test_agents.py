import json

from app import sarvam, settings, tools

COMPLEX = "What is due this week, and how much can I save on my bills?"
GOOD = "The electricity bill is ₹2,340, due 29 Dec 2026.\nSOURCES: B1"


def model(replies, seen):
    """A stand-in for the model that answers by which prompt it was given."""
    def chat(system, user):
        role = "planner" if system.startswith("You plan") else "critic" if system.startswith("You review") else "writer"
        seen.append(role)
        return replies[role].pop(0) if len(replies[role]) > 1 else replies[role][0]
    return chat


def steps(client, question):
    return client.post("/api/ask", json={"text": question}).json()


def test_a_complex_question_is_planned_and_agents_use_tools(client, monkeypatch):
    seen, offered = [], []
    monkeypatch.setattr(sarvam, "chat", model({"planner": ['{"agents": ["bills", "savings"]}'],
                                               "writer": [GOOD], "critic": ['{"ok": true}']}, seen))

    def choose(system, user, schema):
        offered.append([s["function"]["name"] for s in schema])
        return [("list_bills", {"within_days": 7})] if "Bills" in system else [("compare_fee", {}), ("delete_all", {})]
    monkeypatch.setattr(sarvam, "choose_tools", choose)

    names = [s["name"] for s in steps(client, COMPLEX)["steps"]]
    assert seen == ["planner", "writer", "critic"]
    assert sorted(offered) == [["list_bills"], ["list_savings", "compare_fee", "safe_to_save", "list_goals", "list_spending"]]
    for expected in ("Bills agent", "Savings agent", "Look up bills", "Calculate pay-in-full against instalments"):
        assert expected in names
    assert not any("delete" in n for n in names)


def test_the_critic_allows_one_rewrite(client, monkeypatch):
    seen = []
    monkeypatch.setattr(sarvam, "chat", model({"planner": ['{"agents": ["bills"]}'], "writer": [GOOD, GOOD],
                                               "critic": ['{"ok": false, "feedback": "say when"}']}, seen))
    monkeypatch.setattr(sarvam, "choose_tools", lambda *a: [])
    r = steps(client, COMPLEX)
    assert seen == ["planner", "writer", "critic", "writer"]
    assert "Writer (second draft)" in [s["name"] for s in r["steps"]]


def test_a_wrong_figure_is_rewritten(client, monkeypatch):
    seen = []
    monkeypatch.setattr(sarvam, "chat", model({"planner": ['{"agents": ["bills"]}'],
                                               "writer": ["It is ₹99,999.", GOOD], "critic": ['{"ok": true}']}, seen))
    r = steps(client, "What is due?")
    assert seen == ["writer", "writer"] and "2,340" in r["answer"] and "fallback" not in r


def test_a_repeated_question_is_answered_from_the_cache(client, monkeypatch):
    seen = []
    monkeypatch.setattr(sarvam, "chat", model({"writer": [GOOD]}, seen))
    first, second = steps(client, "What is due?"), steps(client, "what is  due?")
    assert seen == ["writer"] and first["answer"] == second["answer"]
    assert [s["name"] for s in second["steps"]] == ["Saved answer"]


def test_steps_are_streamed_without_prompts(client, monkeypatch):
    monkeypatch.setattr(sarvam, "chat", lambda *a: GOOD)
    with client.stream("POST", "/api/ask/stream", json={"text": "What is due?"}) as r:
        lines = [json.loads(line) for line in r.iter_lines() if line]
    assert lines[-1]["type"] == "done" and lines[0]["type"] == "step"
    assert all(set(e) <= {"type", "key", "name", "kind", "status", "ms", "summary", "parent"} for e in lines[:-1])


def test_upload_steps_are_streamed(client, monkeypatch):
    monkeypatch.setattr(sarvam, "extract", lambda *a: {"doc_type": "bill", "provider": "Water", "amount": 10, "date": "2027-01-01"})
    with client.stream("POST", "/api/documents/stream", files={"file": ("w.png", b"w", "image/png")}) as r:
        lines = [json.loads(line) for line in r.iter_lines() if line]
    assert lines[-1]["document"]["status"] == "extracted"
    assert {e["name"] for e in lines[:-1]} == {"Read document", "Check fields", "Look for a saving"}


def test_asking_whether_a_bill_is_paid_looks_at_paid_bills(client, monkeypatch):
    seen = []
    monkeypatch.setattr(sarvam, "chat", lambda system, user: seen.append(user) or "Yes, it is paid.")
    steps(client, "Is the mobile bill paid?")
    assert "Mobile postpaid" in seen[0]


def test_tools_return_only_what_was_asked_for():
    data = {"bills": [{"id": "B1", "days_left": 3, "already_paid": False}, {"id": "B2", "days_left": 30, "already_paid": False},
                      {"id": "B3", "days_left": 1, "already_paid": True}], "savings": [], "receipts": [], "due_this_week": []}
    assert [b["id"] for b in tools.run("list_bills", {"within_days": 7}, data)[0]["bills"]] == ["B1"]
