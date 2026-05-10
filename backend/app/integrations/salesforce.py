"""Salesforce CRM integration — no-op stub pending implementation."""


class SalesforceClient:
    """Client for reading/writing Salesforce CRM data.

    All methods raise NotImplementedError until the real integration is wired up.
    """

    def __init__(self, instance_url: str = "", access_token: str = ""):
        self.instance_url = instance_url
        self.access_token = access_token

    async def get_account(self, account_id: str) -> dict:
        raise NotImplementedError("Salesforce integration not yet implemented")

    async def get_opportunity(self, opportunity_id: str) -> dict:
        raise NotImplementedError("Salesforce integration not yet implemented")

    async def list_contacts(self, account_id: str) -> list[dict]:
        raise NotImplementedError("Salesforce integration not yet implemented")

    async def create_activity(self, subject: str, description: str, related_id: str) -> dict:
        raise NotImplementedError("Salesforce integration not yet implemented")

    async def update_opportunity_stage(self, opportunity_id: str, stage: str) -> dict:
        raise NotImplementedError("Salesforce integration not yet implemented")
