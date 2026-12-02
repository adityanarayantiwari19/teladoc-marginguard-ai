"""Application configuration for the Teladoc Health / BetterHelp Agentic Simulator."""

from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path


@dataclass(frozen=True)
class Settings:
    """Immutable runtime settings loaded from environment variables."""

    app_name: str = "Teladoc Health / BetterHelp MarginGuard AI"
    api_version: str = "1.0.0"
    database_path: Path = Path(
        os.getenv(
            "DATABASE_PATH",
            str(Path(__file__).resolve().parent.parent / "teladoc_sim.db"),
        )
    )
    gemini_api_key: str = os.getenv("GEMINI_API_KEY", "").strip()
    cors_origins: tuple[str, ...] = tuple(
        origin.strip()
        for origin in os.getenv("CORS_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000").split(",")
        if origin.strip()
    )
    synthetic_disclaimer: str = (
        "SYNTHETIC ENTERPRISE SIMULATION — Zero real PHI. Production requires HIPAA BAA VPC, "
        "KMS encryption, and mandatory human-in-the-loop sign-off on adverse determinations."
    )


settings = Settings()
