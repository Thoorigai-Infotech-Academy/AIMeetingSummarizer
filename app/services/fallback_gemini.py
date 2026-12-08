import os
from typing import Any
from google import genai
from google.genai import errors, types


class GeminiKeyFallback:
    """Tries API keys in order when a key hits HTTP 429 RESOURCE_EXHAUSTED."""

    def __init__(self, api_keys: list[str]) -> None:
        cleaned = [k.strip() for k in api_keys if k and k.strip()]
        if not cleaned:
            raise ValueError("At least one valid Gemini API key is required.")
        self.api_keys = cleaned
        self._clients = {key: genai.Client(api_key=key) for key in self.api_keys}
        self._exhausted_keys: set[str] = set()

    def reset_exhausted(self) -> None:
        """Call when a new quota window starts or you want to retry all keys."""
        self._exhausted_keys.clear()

    def generate_content(
        self,
        model: str,
        contents: Any,
        config: types.GenerateContentConfig | None = None,
    ) -> types.GenerateContentResponse:
        last_429: errors.APIError | None = None

        for idx, key in enumerate(self.api_keys, start=1):
            if key in self._exhausted_keys:
                continue

            client = self._clients[key]
            try:
                return client.models.generate_content(
                    model=model,
                    contents=contents,
                    config=config,
                )
            except errors.APIError as exc:
                if exc.code == 429:
                    last_429 = exc
                    self._exhausted_keys.add(key)
                    print(f"[Fallback] Key #{idx} hit 429; trying next key...")
                    continue
                # Non-429 API errors (auth, invalid argument, etc.) should raise immediately
                raise

        if last_429 is not None:
            raise RuntimeError(
                "All configured Gemini API keys returned 429 RESOURCE_EXHAUSTED."
            ) from last_429

        raise RuntimeError("No active Gemini API keys available.")


if __name__ == "__main__":
    keys = [
        os.getenv("GEMINI_API_KEY_PRIMARY", ""),
        os.getenv("GEMINI_API_KEY_FALLBACK", ""),
    ]
    switcher = GeminiKeyFallback(keys)

    response = switcher.generate_content(
        model="gemini-2.5-flash",
        contents="Give me a one-sentence summary of rate limiting.",
    )
    print(response.text)