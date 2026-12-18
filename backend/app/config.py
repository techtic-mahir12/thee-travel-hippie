import logging
from pathlib import Path
from typing import Annotated, Literal

from pydantic import field_validator, model_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict

logger = logging.getLogger(__name__)

# Repo root .env, whatever the current working directory is.
ENV_FILE = Path(__file__).resolve().parents[2] / ".env"
SQLITE_FALLBACK_URL = "sqlite:///./poc.db"


class Settings(BaseSettings):
    # Precedence: real environment variables > .env > defaults.
    model_config = SettingsConfigDict(env_file=ENV_FILE, extra="ignore")

    app_name: str = "POC Starter"
    app_env: Literal["local", "staging", "production"] = "local"
    database_url: str = ""
    # In .env: `*`, a comma-separated list, or a JSON list. (NoDecode: we parse it ourselves below.)
    cors_origins: Annotated[list[str], NoDecode] = ["http://localhost:5173"]

    @field_validator("cors_origins", mode="before")
    @classmethod
    def _parse_cors_origins(cls, value: object) -> object:
        if isinstance(value, str):
            text = value.strip()
            if text.startswith("["):
                import json

                return json.loads(text)
            return [item.strip() for item in text.split(",") if item.strip()]
        return value
    anthropic_api_key: str = ""
    llm_model: str = "claude-sonnet-5-5"
    jwt_secret: str = ""
    session_days: int = 14

    @model_validator(mode="after")
    def _check_database_url(self) -> "Settings":
        if not self.jwt_secret:
            if self.app_env != "local":
                raise ValueError(f"APP_ENV={self.app_env} requires JWT_SECRET to be set.")
            self.jwt_secret = "local-dev-only-secret-change-me-0123456789"
        if self.app_env == "local":
            if not self.database_url:
                logger.warning(
                    "Running on SQLite. Set DATABASE_URL in .env to use your local Postgres, "
                    "then run make db-create."
                )
                self.database_url = SQLITE_FALLBACK_URL
        elif not self.database_url or self.database_url.startswith("sqlite"):
            raise ValueError(
                f"APP_ENV={self.app_env} requires DATABASE_URL to be set to a non-SQLite database."
            )
        return self


settings = Settings()
