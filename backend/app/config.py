import os

APP_TITLE = "Student Management API"
APP_VERSION = "1.0.0"

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./students.db")

LOCAL_ORIGINS = ",".join(
    f"http://{host}:{port}"
    for host in ("localhost", "127.0.0.1")
    for port in (3000, 5173, 5500, 8080)
)
CORS_ORIGINS = [
    origin.strip() for origin in os.getenv("CORS_ORIGINS", LOCAL_ORIGINS).split(",")
    if origin.strip()
]
