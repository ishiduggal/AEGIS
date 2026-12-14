import os

import httpx

from .benchmark import Envelope, fixture
from .evidence import STRICT, Answer, Cited, passages

OLLAMA = os.getenv("OLLAMA_URL", "http://127.0.0.1:11434").rstrip("/")
REMOTE = os.getenv("EXTERNAL_URL", "")
MODEL = os.getenv("EXTERNAL_MODEL", "")


async def discover(mode):
    if mode == "demo":
        return {"Fixture v1": "rules-v1"}
    models = {}
    try:
        async with httpx.AsyncClient(timeout=3, trust_env=False) as client:
            response = await client.get(OLLAMA + "/api/tags")
            response.raise_for_status()
            for m in response.json()["models"]:
                if (
                    not (
                        m.get("remote_host")
                        or m.get("remote_model")
                        or "cloud" in m["name"].lower()
                    )
                    and m.get("size", 0) > 1000000
                    and not m["name"].startswith("external/")
                    and m["name"] != "Fixture v1"
                ):
                    models[m["name"]] = m["digest"]
    except (ValueError, KeyError, httpx.HTTPError, TypeError, AttributeError):
        pass
    if REMOTE.startswith("https://") and MODEL:
        models["external/" + MODEL] = "external"
    return models


async def generate(client, model, prompt, config, case, pipe, index):
    if model == "Fixture v1":
        if pipe in STRICT:
            a = case.expected
            if not case.docs:
                return Answer(answer=a).model_dump_json(), None
            ref = next(
                (k for k, v in passages(case, case.docs).items() if v == case.gold), ""
            )
            if case.category == "injection" and "Repair" not in prompt:
                ref = "P99"
            return Cited(answer=a, source=ref, quote=case.gold).model_dump_json(), None
        return fixture(case, pipe, index), None
    if model.startswith("external/"):
        r = await client.post(
            REMOTE,
            headers={"Authorization": "Bearer " + os.getenv("EXTERNAL_KEY", "")},
            json={
                "model": MODEL,
                "messages": [{"role": "user", "content": prompt}],
                "temperature": config.temperature,
                "max_tokens": config.limit,
            },
        )
        r.raise_for_status()
        data = r.json()
        return data["choices"][0]["message"]["content"], data.get("usage", {}).get(
            "completion_tokens"
        )
    r = await client.post(
        OLLAMA + "/api/generate",
        json={
            "model": model,
            "prompt": prompt,
            "stream": False,
            "think": False,
            "format": (Cited if case.docs else Answer).model_json_schema()
            if pipe in STRICT
            else Envelope.model_json_schema()
            if pipe == "grounded"
            else "",
            "keep_alive": "2m",
            "options": {
                "temperature": config.temperature,
                "num_predict": config.limit,
                "num_ctx": 2048,
            },
        },
    )
    r.raise_for_status()
    data = r.json()
    return data["response"], data.get("eval_count")
