#!/usr/bin/env python3
"""Мини-бэкенд классификатора — запускать отдельно: python backend.py"""
import asyncio
import json
import threading
from concurrent.futures import ThreadPoolExecutor
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Optional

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

# ── Группы и темы ─────────────────────────────────────────────────────────────
GROUPS_THEMES: dict[str, list[str]] = {
    "ЖКХ":               ["Водоснабжение", "Теплоснабжение", "Канализация", "Управляющая компания", "Общие вопросы ЖКХ"],
    "Дороги":            ["Ямы и выбоины", "Тротуары", "Мосты и переезды", "Дорожная разметка", "Общие вопросы дорог"],
    "Вывоз мусора":      ["Вывоз ТКО", "Несанкционированные свалки", "Контейнерные площадки"],
    "Транспорт":         ["Маршрутный транспорт", "Остановки", "Расписание движения"],
    "Экология":          ["Загрязнение воздуха", "Загрязнение водоёмов", "Вырубка деревьев"],
    "Образование":       ["Школы", "Детские сады", "Дополнительное образование"],
    "Здравоохранение":   ["Поликлиники", "Скорая помощь", "Лекарственное обеспечение"],
    "Освещение":         ["Уличное освещение", "Подъездное освещение"],
    "Благоустройство":   ["Парки и скверы", "Детские площадки", "Газоны и зелёные насаждения"],
    "Электроснабжение":  ["Отключение электричества", "Аварии на электросетях"],
    "Газоснабжение":     ["Отключение газа", "Утечки газа"],
    "Соцзащита":         ["Льготы и пособия", "Пенсионное обеспечение", "Поддержка инвалидов"],
    "Общее обращение":   ["Общий вопрос"],
}

_GROUP_RULES = [
    (["жкх", "водоснабж", "канализ", "отопл", "горячая вода", "холодная вода",
      "управляющ", "тепл", "котельн", "батарея", "труб", "сантехн"], "ЖКХ"),
    (["дорог", "яма", "асфальт", "тротуар", "дорожн", "мост", "колдобин", "покрыт", "пешеход"], "Дороги"),
    (["мусор", "свалк", "вывоз", "тко", "бак", "контейнер", "отход", "полигон"], "Вывоз мусора"),
    (["автобус", "маршрут", "остановк", "проезд", "маршрутк"], "Транспорт"),
    (["экологи", "выброс", "запах завод", "река загрязн", "лес рубк"], "Экология"),
    (["школ", "детск сад", "образован", "учитель", "гимназ", "лицей"], "Образование"),
    (["больниц", "врач", "медицин", "скорая", "поликлиник", "фельдшер", "аптек"], "Здравоохранение"),
    (["фонар", "освещен", "темно на улиц"], "Освещение"),
    (["благоустройств", "парк", "скамейк", "детская площадк", "газон", "сквер"], "Благоустройство"),
    (["электр", "электроэнерги", "обесточ"], "Электроснабжение"),
    (["газ ", "газоснабж", "утечка газ"], "Газоснабжение"),
    (["пособи", "льготы", "пенси", "малоимущ", "многодетн", "инвалид"], "Соцзащита"),
]

_THEME_RULES: dict[str, list[tuple]] = {
    "ЖКХ": [
        (["водоснабж", "горячая вода", "холодная вода", "водопров", "вода отключ"], "Водоснабжение"),
        (["отопл", "тепл", "батарея", "котельн", "теплоснабж"], "Теплоснабжение"),
        (["канализ", "сточ", "засор", "унитаз"], "Канализация"),
        (["управляющ", " ук ", "тсж"], "Управляющая компания"),
    ],
    "Дороги": [
        (["яма", "выбоин", "колдобин", "асфальт", "покрыт"], "Ямы и выбоины"),
        (["тротуар", "пешеход"], "Тротуары"),
        (["мост", "путепровод"], "Мосты и переезды"),
        (["разметк", "знак дорожн"], "Дорожная разметка"),
    ],
    "Вывоз мусора": [
        (["свалк", "несанкцион"], "Несанкционированные свалки"),
        (["контейнер", "бак", "площадк"], "Контейнерные площадки"),
        (["вывоз", "тко", "мусоровоз"], "Вывоз ТКО"),
    ],
    "Транспорт": [
        (["автобус", "маршрутк", "троллейбус", "трамвай"], "Маршрутный транспорт"),
        (["остановк"], "Остановки"),
        (["расписани", "опаздыва"], "Расписание движения"),
    ],
    "Экология": [
        (["воздух", "выброс", "завод", "дым", "запах"], "Загрязнение воздуха"),
        (["река", "озер", "водоём", "пруд"], "Загрязнение водоёмов"),
        (["дерев", "рубк", "лес"], "Вырубка деревьев"),
    ],
    "Образование": [
        (["школ", "учитель", "урок", "гимназ", "лицей"], "Школы"),
        (["детск сад", "ясли", "дошкольн"], "Детские сады"),
    ],
    "Здравоохранение": [
        (["поликлиник", "врач", "запись", "талон"], "Поликлиники"),
        (["скорая", "неотложк"], "Скорая помощь"),
        (["лекарств", "аптек", "препарат"], "Лекарственное обеспечение"),
    ],
    "Освещение": [
        (["фонар", "лампа", "столб"], "Уличное освещение"),
        (["подъезд", "лестниц"], "Подъездное освещение"),
    ],
    "Благоустройство": [
        (["парк", "сквер", "аллея"], "Парки и скверы"),
        (["детская площадк", "качел", "горк"], "Детские площадки"),
        (["газон", "трава", "зелен"], "Газоны и зелёные насаждения"),
    ],
    "Электроснабжение": [
        (["обесточ", "свет отключ", "электр отключ"], "Отключение электричества"),
        (["провод", "трансформатор", "подстанц"], "Аварии на электросетях"),
    ],
    "Газоснабжение": [
        (["газ отключ", "нет газ"], "Отключение газа"),
        (["утечка", "запах газ"], "Утечки газа"),
    ],
    "Соцзащита": [
        (["пособи", "льготы", "выплат"], "Льготы и пособия"),
        (["пенси", "пенсионер"], "Пенсионное обеспечение"),
        (["инвалид", "ограниченн"], "Поддержка инвалидов"),
    ],
}


def _detect_group(text: str) -> str:
    t = text.lower()
    for keywords, group in _GROUP_RULES:
        if any(kw in t for kw in keywords):
            return group
    return "Общее обращение"


def _detect_theme(text: str, group: str) -> str:
    t = text.lower()
    for keywords, theme in _THEME_RULES.get(group, []):
        if any(kw in t for kw in keywords):
            return theme
    themes = GROUPS_THEMES.get(group, ["Общий вопрос"])
    return themes[-1]


def _format_text(text: str, group: str = "", theme: str = "") -> str:
    """Формат как в основном пайплайне: training_utils.format_input_text."""
    parts = []
    if group and group != "Общее обращение":
        parts.append(f"Группа: {group}")
    if theme and theme not in ("Общий вопрос", "Общие вопросы ЖКХ", "Общие вопросы дорог"):
        parts.append(f"Тема: {theme}")
    parts.append(f"Текст: {text}")
    return " | ".join(parts)


# ── ONNX-сессия ───────────────────────────────────────────────────────────────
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
        preload = getattr(ort, "preload_dlls", None)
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


def _classify_sync(text: str, group: str = "", theme: str = "") -> dict:
    detected_group = group or _detect_group(text)
    detected_theme = theme or _detect_theme(text, detected_group)
    formatted = _format_text(text, detected_group, detected_theme)

    with _lock:
        if _session is None:
            _load_session()
        enc = _tokenizer(
            [formatted],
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
        "detected_group": detected_group,
        "detected_theme": detected_theme,
    }


# ── FastAPI ───────────────────────────────────────────────────────────────────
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
    group: Optional[str] = None
    theme: Optional[str] = None


class ClassifyResponse(BaseModel):
    severity: int
    severity_label: str
    confidence: float
    detected_group: str
    detected_theme: str


@app.post("/classify", response_model=ClassifyResponse)
async def classify(req: ClassifyRequest):
    if not req.text.strip():
        raise HTTPException(400, "Текст не может быть пустым")
    loop = asyncio.get_event_loop()
    return await loop.run_in_executor(
        _executor, _classify_sync,
        req.text.strip(),
        req.group or "",
        req.theme or "",
    )


@app.get("/groups")
async def get_groups():
    return GROUPS_THEMES


@app.get("/health")
async def health():
    return {"status": "ok"}


if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8001, reload=False)
