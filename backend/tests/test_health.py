"""Tests for health-check, CORS, and Swagger/OpenAPI documentation."""

from fastapi.testclient import TestClient


def test_root_health_check(client: TestClient) -> None:
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["database"] == "connected"
    assert data["app_name"] == "BriefReady API"
    assert "timestamp" in data


def test_versioned_health_check(client: TestClient) -> None:
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    assert response.json()["status"] == "healthy"


def test_cors_headers_for_react_frontend(client: TestClient) -> None:
    response = client.options(
        "/api/v1/health",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert response.status_code == 200
    assert response.headers.get("access-control-allow-origin") == "http://localhost:5173"


def test_swagger_and_openapi_available(client: TestClient) -> None:
    docs_res = client.get("/docs")
    assert docs_res.status_code == 200
    openapi_res = client.get("/openapi.json")
    assert openapi_res.status_code == 200
    schema = openapi_res.json()
    assert schema["info"]["title"] == "BriefReady API"
    assert "/api/v1/briefs" in schema["paths"]


def test_cors_origins_env_formats(monkeypatch) -> None:
    from app.core.config import Settings

    monkeypatch.setenv("CORS_ORIGINS", "https://briefready.onrender.com")
    assert Settings(_env_file=None).CORS_ORIGINS == ["https://briefready.onrender.com"]

    monkeypatch.setenv(
        "CORS_ORIGINS", "https://briefready.onrender.com, http://localhost:5173"
    )
    assert Settings(_env_file=None).CORS_ORIGINS == [
        "https://briefready.onrender.com",
        "http://localhost:5173",
    ]

    monkeypatch.setenv(
        "CORS_ORIGINS", '["https://briefready.onrender.com","http://localhost:5173"]'
    )
    assert Settings(_env_file=None).CORS_ORIGINS == [
        "https://briefready.onrender.com",
        "http://localhost:5173",
    ]
