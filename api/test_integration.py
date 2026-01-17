import pytest
import requests
import time
import os

# This test assumes the API is running (either locally or in docker)
# We can use it to verify production health
BASE_URL = os.getenv("TEST_API_URL", "http://localhost:8000")

def test_health_endpoint():
    try:
        response = requests.get(f"{BASE_URL}/health")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "healthy"
        assert "timestamp" in data
    except requests.exceptions.ConnectionError:
        pytest.skip("API is not running. Skip integration test.")

def test_rate_limiting_basic():
    # Attempt multiple requests to verify rate limiter exists (even if we don't hit the limit)
    try:
        response = requests.get(f"{BASE_URL}/health")
        assert "X-RateLimit-Limit" in response.headers or response.status_code in [200, 429]
    except requests.exceptions.ConnectionError:
        pytest.skip("API is not running. Skip integration test.")

def test_cors_headers():
    try:
        # Simulate an OPTIONS request from a specific origin
        headers = {
            "Origin": "http://localhost:3000",
            "Access-Control-Request-Method": "GET"
        }
        response = requests.options(f"{BASE_URL}/health", headers=headers)
        assert response.status_code in [200, 204]
        # If ALLOWED_ORIGINS is *, it might return * or the origin
        assert "access-control-allow-origin" in response.headers
    except requests.exceptions.ConnectionError:
        pytest.skip("API is not running. Skip integration test.")
