from pydantic_settings import BaseSettings
from typing import Literal


class Settings(BaseSettings):
    supabase_url: str = ""
    supabase_anon_key: str = ""
    supabase_service_role_key: str = ""
    openai_api_key: str = ""
    email_provider: Literal["mock", "outlook", "gmail"] = "mock"
    debug_bypass_auth: bool = True
    use_mock_data: bool = True
    ms_client_id: str = ""
    ms_client_secret: str = ""
    ms_tenant_id: str = ""
    google_client_id: str = ""
    google_client_secret: str = ""

    model_config = {"env_file": ".env", "env_file_encoding": "utf-8"}


settings = Settings()
