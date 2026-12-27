"""Sarvam 105B as the DeepEval judge, so no second provider is needed."""
import json
import random
import re
import time

from deepeval.models import DeepEvalBaseLLM
from sarvamai import SarvamAI

from app import config

MODEL = "sarvam-105b"


class SarvamJudge(DeepEvalBaseLLM):
    def __init__(self):
        self.client = SarvamAI(api_subscription_key=config.SARVAM_API_KEY, timeout=90)
        self.calls = self.tokens_in = self.tokens_out = 0

    def load_model(self):
        return self.client

    def get_model_name(self):
        return MODEL

    def ask(self, prompt: str) -> str:
        for attempt in range(6):
            try:
                r = self.client.chat.completions(
                    model=MODEL, reasoning_effort=None, max_tokens=4000, temperature=0,
                    messages=[{"role": "user", "content": prompt}])
                self.calls += 1
                if r.usage:
                    self.tokens_in += r.usage.prompt_tokens
                    self.tokens_out += r.usage.completion_tokens
                return r.choices[0].message.content or ""
            except Exception:
                if attempt == 5:
                    raise
                time.sleep(2 ** attempt + random.random())

    def generate(self, prompt: str, schema=None):
        if schema is None:
            return self.ask(prompt)
        ask = f"{prompt}\n\nReply with one JSON object only, matching this JSON schema:\n{json.dumps(schema.model_json_schema())}"
        error = None
        for _ in range(3):
            found = re.search(r"\{.*\}", self.ask(ask), re.S)
            try:
                return schema.model_validate_json(found.group() if found else "")
            except ValueError as e:
                error = e
        raise error

    async def a_generate(self, prompt: str, schema=None):
        return self.generate(prompt, schema)
