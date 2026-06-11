# ZeroProblems — Классификатор обращений

Отдельный мини-сайт для живой демонстрации работы ML-модели на презентации.  
Вводишь текст обращения гражданина → модель RuBERT за ~0.2 сек определяет тяжесть (0–4) и категорию.

---

## Структура

```
complaint_classifier/
├── backend.py        # FastAPI-сервер с /classify endpoint (порт 8001)
├── start.bat         # Запуск backend + frontend одной командой
├── README.md
├── fast_rubert/      # ONNX-модель (model.onnx, tokenizer и др.)
└── frontend/
    ├── src/
    │   ├── App.jsx   # Главный компонент (UI)
    │   └── index.css # Стили + анимации
    ├── package.json
    └── vite.config.js
```

---

## Требования

- Python 3.10+
- Node.js 20+
- Папка `fast_rubert/` с моделью (уже внутри проекта)
- Python-зависимости: `pip install onnxruntime-gpu transformers fastapi uvicorn`
- Для GPU дополнительно: `pip install nvidia-cublas-cu12 nvidia-cudnn-cu12 nvidia-cuda-runtime-cu12 nvidia-curand-cu12 nvidia-cufft-cu12 nvidia-cusolver-cu12 nvidia-cusparse-cu12 nvidia-nvjitlink-cu12`

---

## Запуск

### Вариант 1 — одной командой (Windows)

```bat
start.bat
```

Откроет два терминала: backend на порту 8001 и frontend на порту 5174.

---

### Вариант 2 — вручную (два терминала)

**Терминал 1 — Backend:**

```powershell
cd C:\Users\Artur\Desktop\Hack_twink\complaint_classifier
python backend.py
```

Ждёшь строку:
```
Classifier: ONNX ready — ['CUDAExecutionProvider', 'CPUExecutionProvider']
INFO:     Uvicorn running on http://0.0.0.0:8001
```

**Терминал 2 — Frontend:**

```powershell
cd C:\Users\Artur\Desktop\Hack_twink\complaint_classifier\frontend
npm run dev
```

Ждёшь строку:
```
VITE ready in 300ms
Local: http://localhost:5174/
```

**Открыть в браузере:** http://localhost:5174

---

## Как пользоваться

1. Введи текст обращения в поле (или нажми один из примеров)
2. Нажми **«Классифицировать»** или **Ctrl+Enter**
3. Модель вернёт:
   - **Уровень тяжести** (0–4)
   - **Категория** (ЖКХ, Дороги, Мусор и т.д.)
   - **Уверенность модели** в процентах
   - **Шкала тяжести** с подсветкой текущего уровня

### Уровни тяжести

| Уровень | Название | Описание |
|---------|----------|----------|
| 0 | Не инцидент | Общая информация, не является проблемой |
| 1 | Низкая тяжесть | Незначительная проблема, не срочно |
| 2 | Средняя тяжесть | Требует внимания в ближайшее время |
| 3 | Высокая тяжесть | Системная проблема, оперативное реагирование |
| 4 | Критическая / ЧС | Чрезвычайная ситуация, немедленно |

---

## Связь с основным проектом

Проект полностью независим — не требует `Hackaton_Backend` рядом.  
Использует ту же ONNX-модель RuBERT, но модель теперь хранится локально в `fast_rubert/`.  
Разница только в том, что основной проект обрабатывает **тысячи строк** из Excel пачками,  
а этот сайт классифицирует **одну строку** и показывает результат мгновенно.

На презентации это позволяет показать работу модели вживую:
> *«Скажите любую жалобу — и мы прямо сейчас увидим что система определит»*

---

## Технологии

- **Backend:** Python 3.10, FastAPI, ONNX Runtime, HuggingFace Transformers
- **Frontend:** React 18, Vite 5, Tailwind CSS, Lucide React
- **Модель:** RuBERT (ONNX), 5 классов, F1 = 0.75, ~16 700 строк/мин
