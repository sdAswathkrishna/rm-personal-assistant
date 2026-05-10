from app.config import settings


def get_client():
    from supabase import create_client
    return create_client(settings.supabase_url, settings.supabase_service_role_key)
