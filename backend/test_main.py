from fastapi.testclient import TestClient
from main import app

client = TestClient(app)


def test_health_endpoint():
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json() == {"status": "ok"}


def test_rejects_too_short_syllabus():
    res = client.post("/api/generate", json={"syllabus_text": "short", "days_available": 3})
    assert res.status_code == 422


def test_rejects_invalid_days():
    res = client.post(
        "/api/generate",
        json={"syllabus_text": "Unit 1: Operating Systems, Process Scheduling, Deadlocks", "days_available": 99},
    )
    assert res.status_code == 422
