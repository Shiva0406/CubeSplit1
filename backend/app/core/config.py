from urllib.parse import quote_plus
from typing import Optional
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    app_name: str = "Polished Vue Works API"
    api_v1_str: str = "/api"
    secret_key: str = "dev-secret-key-change-in-production"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 60 * 24

    # MySQL / SQLAlchemy settings (read from .env)
    mysql_user: str = "root"
    mysql_password: str = ""
    mysql_host: str = "localhost"
    mysql_port: int = 3306
    mysql_db: str = "splitos"
    database_url: Optional[str] = None

    class Config:
        env_file = ".env"

    @property
    def sqlalchemy_database_url(self) -> str:
        if self.database_url:
            return self.database_url
        pwd = quote_plus(self.mysql_password or "")
        return f"mysql+pymysql://{self.mysql_user}:{pwd}@{self.mysql_host}:{self.mysql_port}/{self.mysql_db}"


settings = Settings()
