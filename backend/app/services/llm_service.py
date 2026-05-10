"""LLM service for email classification, task scoring, and draft generation.

When settings.use_mock_data is True, all methods return hardcoded results
without making any OpenAI API calls.
"""

from app.config import settings
from app.models.email import ClassificationResult

# ---------------------------------------------------------------------------
# Mock responses — used when use_mock_data=True
# ---------------------------------------------------------------------------

_MOCK_CLASSIFICATION_MAP: dict[str, dict] = {
    "rate": {
        "intent": "rate_query",
        "urgency_score": 0.9,
        "complexity": "moderate",
        "confidence": 0.95,
    },
    "statement": {
        "intent": "statement_request",
        "urgency_score": 0.2,
        "complexity": "simple",
        "confidence": 0.97,
    },
    "meeting": {
        "intent": "meeting_request",
        "urgency_score": 0.3,
        "complexity": "simple",
        "confidence": 0.92,
    },
    "kyc": {
        "intent": "urgent_client",
        "urgency_score": 0.75,
        "complexity": "moderate",
        "confidence": 0.88,
    },
}

_MOCK_DEFAULT_CLASSIFICATION = ClassificationResult(
    intent="general_inquiry",
    urgency_score=0.4,
    complexity="simple",
    confidence=0.80,
)

_MOCK_DRAFT_TEMPLATE = (
    "Dear {sender},\n\n"
    "Thank you for your email regarding '{subject}'. "
    "I have noted your request and will get back to you shortly.\n\n"
    "Best regards,\n{rm_name}"
)


# ---------------------------------------------------------------------------
# Service
# ---------------------------------------------------------------------------


class LLMService:
    def __init__(self):
        self._client = None

    def _get_openai_client(self):
        if self._client is None:
            from openai import AsyncOpenAI
            self._client = AsyncOpenAI(api_key=settings.openai_api_key)
        return self._client

    # ------------------------------------------------------------------
    # classify_email
    # ------------------------------------------------------------------

    async def classify_email(self, subject: str, body: str) -> ClassificationResult:
        """Classify an email into intent, urgency, complexity.

        In mock mode: returns a best-guess based on subject keywords.
        In live mode: calls GPT-4o with a structured prompt.
        """
        if settings.use_mock_data:
            return self._mock_classify(subject, body)

        client = self._get_openai_client()
        prompt = (
            "You are an email classification assistant for a bank Relationship Manager.\n"
            "Classify the following email and respond with ONLY a JSON object with keys:\n"
            "  intent (string), urgency_score (0-1 float), complexity (simple|moderate|complex), confidence (0-1 float)\n\n"
            f"Subject: {subject}\n\nBody:\n{body}"
        )
        response = await client.chat.completions.create(
            model="gpt-4o",
            messages=[{"role": "user", "content": prompt}],
            response_format={"type": "json_object"},
            temperature=0,
        )
        import json
        data = json.loads(response.choices[0].message.content)
        return ClassificationResult(
            intent=data.get("intent", "general_inquiry"),
            urgency_score=float(data.get("urgency_score", 0.5)),
            complexity=data.get("complexity", "simple"),
            confidence=float(data.get("confidence", 0.8)),
        )

    def _mock_classify(self, subject: str, body: str) -> ClassificationResult:
        combined = (subject + " " + body).lower()
        for keyword, values in _MOCK_CLASSIFICATION_MAP.items():
            if keyword in combined:
                return ClassificationResult(**values)
        return _MOCK_DEFAULT_CLASSIFICATION

    # ------------------------------------------------------------------
    # score_tasks
    # ------------------------------------------------------------------

    async def score_tasks(self, tasks: list[dict]) -> list[dict]:
        """Score and re-rank a list of tasks by priority.

        In mock mode: returns the tasks as-is (already scored in mock data).
        In live mode: calls GPT-4o to re-evaluate scores.
        """
        if settings.use_mock_data:
            return sorted(tasks, key=lambda t: t.get("score", 0), reverse=True)

        client = self._get_openai_client()
        import json
        prompt = (
            "You are a priority scoring assistant for a bank Relationship Manager.\n"
            "Given the following tasks as JSON, return the same list with updated 'score' (0-1) "
            "and 'priority_rank' fields, sorted from highest to lowest priority.\n"
            "Return ONLY a JSON array.\n\n"
            f"Tasks:\n{json.dumps(tasks, ensure_ascii=False)}"
        )
        response = await client.chat.completions.create(
            model="gpt-4o",
            messages=[{"role": "user", "content": prompt}],
            response_format={"type": "json_object"},
            temperature=0,
        )
        data = json.loads(response.choices[0].message.content)
        # GPT might return {"tasks": [...]} or a bare list
        if isinstance(data, list):
            return data
        return data.get("tasks", tasks)

    # ------------------------------------------------------------------
    # generate_draft
    # ------------------------------------------------------------------

    async def generate_draft(
        self,
        sender: str,
        subject: str,
        body: str,
        classification: ClassificationResult,
        rm_name: str = "Priya Sharma",
    ) -> str:
        """Generate a draft reply for an email.

        In mock mode: fills a simple template without calling OpenAI.
        In live mode: calls GPT-4o with full context.
        """
        if settings.use_mock_data:
            return _MOCK_DRAFT_TEMPLATE.format(
                sender=sender.split(",")[0].strip(),
                subject=subject,
                rm_name=rm_name,
            )

        client = self._get_openai_client()
        system_prompt = (
            f"You are {rm_name}, a senior Relationship Manager at IDFC First Bank. "
            "Write a professional, warm, and concise email reply. "
            "Do not include a subject line. Sign off with your name."
        )
        user_prompt = (
            f"Original email from {sender}:\nSubject: {subject}\n\n{body}\n\n"
            f"Classification: intent={classification.intent}, "
            f"urgency={classification.urgency_score:.2f}, "
            f"complexity={classification.complexity}\n\n"
            "Write a suitable reply."
        )
        response = await client.chat.completions.create(
            model="gpt-4o",
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            temperature=0.4,
            max_tokens=512,
        )
        return response.choices[0].message.content.strip()


# Module-level singleton
llm_service = LLMService()
