def test_health(client):
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json() == {"status": "ok"}


def test_briefing_stats(client):
    r = client.get("/briefing/stats")
    assert r.status_code == 200
    data = r.json()
    assert "active_files" in data
    assert data["active_files"] == 12


def test_emails_list(client):
    r = client.get("/emails")
    assert r.status_code == 200
    data = r.json()
    assert "emails" in data
    assert len(data["emails"]) > 0


def test_priority_stack(client):
    r = client.get("/priority")
    assert r.status_code == 200
    data = r.json()
    assert "tasks" in data
    assert len(data["tasks"]) == 4


def test_action_rules(client):
    r = client.get("/actions/rules")
    assert r.status_code == 200
    data = r.json()
    assert len(data["rules"]) == 4
