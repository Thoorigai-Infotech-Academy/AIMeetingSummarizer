from fastapi.testclient import TestClient

from app.api.main import app


client = TestClient(app)


def test_health():
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json()["status"] == "healthy"


def test_echo_post():
    response = client.post(
        "/echo",
        json={"text": "Vanakkam", "language": "ta"},
    )

    assert response.status_code == 200
    assert response.json() == {"text": "Vanakkam", "language": "ta"}


def test_websocket_test_echoes_text():
    with client.websocket_connect("/ws/test") as websocket:
        websocket.send_text("Testing live chunk")

        assert websocket.receive_text() == "Testing live chunk"
