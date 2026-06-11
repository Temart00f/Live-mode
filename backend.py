#!/usr/bin/env python3
"""Мини-бэкенд классификатора — запускать отдельно: python backend.py"""
import asyncio
import json
import threading
from concurrent.futures import ThreadPoolExecutor
from contextlib import asynccontextmanager
from pathlib import Path

import numpy as np
import uvicorn
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

MODEL_DIR = Path(__file__).resolve().parent / "fast_rubert"

LEVEL_LABELS = {
    0: "Не инцидент",
    1: "Низкая тяжесть",
    2: "Средняя тяжесть",
    3: "Высокая тяжесть",
    4: "Критическая / ЧС",
}

_CATEGORY_RULES = [
    (["жкх", "водоснабж", "канализ", "отопл", "горячая вода", "холодная вода",
      "управляющ", "тепл", "котельн", "батарея", "труб", "сантехн"], "ЖКХ"),
    (["дорог", "яма", "асфальт", "тротуар", "дорожн", "мост", "колдобин", "покрыт", "пешеход"], "Дороги"),
    (["мусор", "свалк", "вывоз", "тко", "бак", "контейнер", "отход", "полигон"], "Вывоз мусора"),
    (["автобус", "маршрут", "остановк", "проезд", "маршрутк"], "Транспорт"),
    (["экологи", "выброс", "запах", "река загрязн", "лес рубк"], "Экология"),
    (["школ", "детск сад", "образован", "учитель", "гимназ", "лицей"], "Образование"),
    (["больниц", "врач", "медицин", "скорая", "поликлиник", "фельдшер", "аптек"], "Здравоохранение"),
    (["фонар", "освещен", "темно на улиц"], "Освещение"),
    (["благоустройств", "парк", "скамейк", "детская площадк", "газон", "сквер"], "Благоустройство"),
    (["электр", "электроэнерги", "обесточ"], "Электроснабжение"),
    (["газ ", "газоснабж", "утечка газ"], "Газоснабжение"),
    (["пособи", "льготы", "пенси", "малоимущ", "многодетн", "инвалид"], "Соцзащита"),
]


def _detect_category(text: str) -> str:
    t = text.lower()
    for keywords, category in _CATEGORY_RULES:
        if any(kw in t for kw in keywords):
            return category
    return "Общее обращение"


_lock = threading.Lock()
_session = None
_tokenizer = None
_max_length = 512
_executor = ThreadPoolExecutor(max_workers=1)


def _load_session():
    global _session, _tokenizer, _max_length
    import onnxruntime as ort
    from transformers import AutoTokenizer

    try:
        preload = getattr(ort, "preload_dlls", None)  # загружает nvidia-* DLL из pip-пакетов
        if callable(preload):
            preload(cuda=True, cudnn=True)
    except Exception as e:
        print(f"Classifier: preload_dlls: {e}", flush=True)
    available = ort.get_available_providers()
    providers = ["CUDAExecutionProvider", "CPUExecutionProvider"] if "CUDAExecutionProvider" in available else ["CPUExecutionProvider"]

    _tokenizer = AutoTokenizer.from_pretrained(str(MODEL_DIR))
    _session = ort.InferenceSession(str(MODEL_DIR / "model.onnx"), providers=providers)
    lm = MODEL_DIR / "label_map.json"
    if lm.exists():
        _max_length = int(json.loads(lm.read_text("utf-8")).get("max_length", 512))
    print(f"Classifier: ONNX ready — {_session.get_providers()}", flush=True)


def _build_ort_inputs(session, encoded: dict) -> dict:
    out = {}
    for meta in session.get_inputs():
        name = meta.name
        if name in encoded:
            out[name] = encoded[name].astype(np.int64)
        elif name == "token_type_ids":
            out[name] = np.zeros_like(encoded["input_ids"], dtype=np.int64)
    return out


def _format_text(text: str) -> str:
    """Формат как в основном пайплайне: training_utils.format_input_text."""
    return f"Текст: {text}"


def _classify_sync(text: str) -> dict:
    with _lock:
        if _session is None:
            _load_session()
        enc = _tokenizer(
            [_format_text(text)],
            truncation=True, padding=True,
            max_length=_max_length,
            return_tensors="np",
            return_token_type_ids=True,
        )
        ort_in = _build_ort_inputs(_session, enc)
        logits = _session.run(None, ort_in)[0]
        e = np.exp(logits - np.max(logits, axis=1, keepdims=True))
        probs = e / e.sum(axis=1, keepdims=True)
        label = int(np.argmax(probs[0]))
    confidence = float(probs[0][label])
    if confidence < 0.45 and label != 0:
        label = 0
    return {
        "severity": label,
        "severity_label": LEVEL_LABELS[label],
        "confidence": confidence,
        "category": _detect_category(text),
    }


@asynccontextmanager
async def lifespan(app: FastAPI):
    loop = asyncio.get_event_loop()
    try:
        await loop.run_in_executor(_executor, _load_session)
    except Exception as e:
        print(f"Classifier: предзагрузка модели не удалась: {e}", flush=True)
    yield


app = FastAPI(title="ZeroProblems Classifier", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])


class ClassifyRequest(BaseModel):
    text: str


class ClassifyResponse(BaseModel):
    severity: int
    severity_label: str
    confidence: float
    category: str


@app.post("/classify", response_model=ClassifyResponse)
async def classify(req: ClassifyRequest):
    if not req.text.strip():
        raise HTTPException(400, "Текст не может быть пустым")
    loop = asyncio.get_event_loop()
    return await loop.run_in_executor(_executor, _classify_sync, req.text.strip())


@app.get("/health")
async def health():
    return {"status": "ok"}


if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8001, reload=False)
