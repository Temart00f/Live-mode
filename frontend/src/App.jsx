import { useState, useEffect, useRef } from 'react'
import {
  Zap, Send, RotateCcw, AlertTriangle, Sun, Moon,
  Tag, TrendingUp, ChevronRight, Loader2,
} from 'lucide-react'

/* ── Конфиг тяжести ──────────────────────────────────────────────────────── */
const SEV = {
  0: {
    label: 'Не инцидент',
    desc: 'Обращение не является инцидентом или носит информационный характер',
    color: '#64748b', glow: '100,116,139',
    bg: 'rgba(100,116,139,0.09)', border: 'rgba(100,116,139,0.28)',
    emoji: '💬', grad: 'linear-gradient(135deg,#475569,#64748b)',
  },
  1: {
    label: 'Низкая тяжесть',
    desc: 'Незначительная проблема, не требует срочного вмешательства',
    color: '#22c55e', glow: '34,197,94',
    bg: 'rgba(34,197,94,0.08)', border: 'rgba(34,197,94,0.28)',
    emoji: '🟢', grad: 'linear-gradient(135deg,#16a34a,#22c55e)',
  },
  2: {
    label: 'Средняя тяжесть',
    desc: 'Требует внимания в ближайшее время, плановое реагирование',
    color: '#eab308', glow: '234,179,8',
    bg: 'rgba(234,179,8,0.08)', border: 'rgba(234,179,8,0.28)',
    emoji: '🟡', grad: 'linear-gradient(135deg,#ca8a04,#eab308)',
  },
  3: {
    label: 'Высокая тяжесть',
    desc: 'Системная проблема, требует оперативного реагирования',
    color: '#f97316', glow: '249,115,22',
    bg: 'rgba(249,115,22,0.08)', border: 'rgba(249,115,22,0.28)',
    emoji: '🟠', grad: 'linear-gradient(135deg,#ea580c,#f97316)',
  },
  4: {
    label: 'Критическая / ЧС',
    desc: 'Чрезвычайная ситуация, требует немедленного вмешательства',
    color: '#ef4444', glow: '239,68,68',
    bg: 'rgba(239,68,68,0.09)', border: 'rgba(239,68,68,0.32)',
    emoji: '🔴', grad: 'linear-gradient(135deg,#dc2626,#ef4444)',
  },
}

/* ── Примеры для быстрого заполнения ─────────────────────────────────────── */
const EXAMPLES = [
  'В доме №12 по ул. Ленина уже неделю нет горячей воды, управляющая компания не реагирует на заявки',
  'На перекрёстке Маркса и Гагарина огромная яма на дороге, машины объезжают по тротуару',
  'В школе №15 третий месяц не работает отопление, дети учатся в верхней одежде',
  'Незаконная свалка строительного мусора образовалась у берега озера Чередовое',
  'Прорыв трубы горячего водоснабжения на ул. Красный Путь, кипяток заливает подвал жилого дома',
]

/* ── Компонент ───────────────────────────────────────────────────────────── */
export default function App() {
  const [dark, setDark] = useState(false)
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [animKey, setAnimKey] = useState(0)
  const resultRef = useRef(null)
  const textareaRef = useRef(null)

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light')
  }, [dark])

  useEffect(() => {
    if (result) {
      setAnimKey(k => k + 1)
      setTimeout(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 100)
    }
  }, [result])

  const classify = async () => {
    const trimmed = text.trim()
    if (!trimmed || loading) return
    setLoading(true)
    setError('')
    setResult(null)
    try {
      const res = await fetch('/classify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: trimmed }),
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      setResult(await res.json())
    } catch {
      setError('Не удалось подключиться к серверу. Убедитесь что backend.py запущен.')
    } finally {
      setLoading(false)
    }
  }

  const reset = () => {
    setText('')
    setResult(null)
    setError('')
    setTimeout(() => textareaRef.current?.focus(), 50)
  }

  const useExample = (ex) => {
    setText(ex)
    setResult(null)
    setError('')
    textareaRef.current?.focus()
  }

  const cfg = result ? SEV[result.severity] : null

  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'var(--bg)', transition: 'background 0.25s' }}>

      {/* ── Фоновые блобы ───────────────────────────────────────────────── */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none select-none" aria-hidden>
        <div
          className="blob-1 absolute -top-32 -right-32 w-[500px] h-[500px] rounded-full opacity-[0.18]"
          style={{ background: 'radial-gradient(circle, #dc2626 0%, transparent 70%)', filter: 'blur(60px)' }}
        />
        <div
          className="blob-2 absolute -bottom-40 -left-40 w-[600px] h-[600px] rounded-full opacity-[0.10]"
          style={{ background: 'radial-gradient(circle, #7c3aed 0%, transparent 70%)', filter: 'blur(80px)' }}
        />
        {dark && (
          <div
            className="absolute inset-0 opacity-[0.03]"
            style={{
              backgroundImage: 'radial-gradient(circle, #fff 1px, transparent 1px)',
              backgroundSize: '32px 32px',
            }}
          />
        )}
      </div>

      {/* ── Хедер ───────────────────────────────────────────────────────── */}
      <header
        className="relative z-10 flex items-center justify-between px-6 py-4 border-b"
        style={{ borderColor: 'var(--border)', background: dark ? 'rgba(2,6,23,0.85)' : 'rgba(255,255,255,0.85)', backdropFilter: 'blur(16px)' }}
      >
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-red-600 flex items-center justify-center shadow-lg shadow-red-900/40">
            <Zap className="w-5 h-5 text-white" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-bold text-sm tracking-tight" style={{ color: 'var(--text)' }}>ZeroProblems</span>
            <span
              className="text-[11px] font-semibold px-2 py-0.5 rounded-full"
              style={{ background: 'rgba(220,38,38,0.15)', color: '#ef4444' }}
            >
              Классификатор
            </span>
          </div>
        </div>
        <button
          onClick={() => setDark(d => !d)}
          className="p-2 rounded-xl transition-all duration-200 hover:scale-105"
          style={{ background: 'var(--bg-sub)', color: 'var(--text-2)' }}
          title="Переключить тему"
        >
          {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </header>

      {/* ── Основной контент ─────────────────────────────────────────────── */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 py-12 gap-8">

        {/* Заголовок */}
        <div className="text-center anim-fade max-w-xl">
          <h1
            className="text-4xl font-extrabold tracking-tight mb-3 leading-tight"
            style={{ color: 'var(--text)' }}
          >
            Классификатор обращений граждан
          </h1>
          <p className="text-base leading-relaxed" style={{ color: 'var(--text-2)' }}>
            Введите текст обращения — ИИ-модель RuBERT определит категорию тяжести
            менее чем за секунду
          </p>
        </div>

        {/* Карточка ввода */}
        <div
          className="w-full max-w-2xl rounded-2xl border p-6 anim-up"
          style={{
            background: 'var(--bg-card)',
            borderColor: 'var(--border)',
            boxShadow: dark
              ? '0 0 0 1px rgba(255,255,255,0.04), 0 20px 60px rgba(0,0,0,0.5)'
              : '0 4px 32px rgba(0,0,0,0.08)',
          }}
        >
          {/* Примеры */}
          <div className="flex flex-wrap gap-2 mb-4">
            <span className="text-[11px] font-semibold uppercase tracking-wider self-center mr-1" style={{ color: 'var(--muted)' }}>
              Примеры:
            </span>
            {EXAMPLES.map((ex, i) => (
              <button
                key={i}
                onClick={() => useExample(ex)}
                className="flex items-center gap-1 text-[11px] px-3 py-1 rounded-full transition-all duration-150 hover:scale-105 active:scale-95"
                style={{
                  background: 'var(--bg-sub)',
                  color: 'var(--text-2)',
                  border: '1px solid var(--border)',
                }}
              >
                <ChevronRight className="w-3 h-3 opacity-60" />
                Пример {i + 1}
              </button>
            ))}
          </div>

          {/* Текстовое поле */}
          <textarea
            ref={textareaRef}
            value={text}
            onChange={e => setText(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && e.ctrlKey) classify() }}
            placeholder="Например: В нашем доме по ул. Ленина 5 уже неделю нет горячей воды. Управляющая компания не реагирует на заявки…"
            rows={5}
            className="w-full resize-none rounded-xl px-4 py-3 text-sm outline-none transition-all duration-200"
            style={{
              background: 'var(--bg-sub)',
              color: 'var(--text)',
              border: '1.5px solid var(--border)',
              lineHeight: '1.65',
            }}
            onFocus={e => { e.target.style.borderColor = '#dc2626'; e.target.style.boxShadow = '0 0 0 3px rgba(220,38,38,0.12)' }}
            onBlur={e => { e.target.style.borderColor = 'var(--border)'; e.target.style.boxShadow = 'none' }}
          />

          {/* Панель управления */}
          <div className="flex items-center justify-between mt-3">
            <span className="text-xs" style={{ color: 'var(--muted)' }}>
              {text.length > 0 ? `${text.length} симв.` : 'Ctrl+Enter — отправить'}
            </span>
            <div className="flex gap-2">
              {(result || text) && (
                <button
                  onClick={reset}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 hover:scale-105 active:scale-95"
                  style={{ background: 'var(--bg-sub)', color: 'var(--text-2)' }}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Сброс
                </button>
              )}
              <button
                onClick={classify}
                disabled={!text.trim() || loading}
                className="flex items-center gap-2 px-6 py-2 rounded-xl text-sm font-semibold transition-all duration-200 active:scale-95"
                style={
                  text.trim() && !loading
                    ? {
                        background: '#dc2626',
                        color: '#fff',
                        boxShadow: '0 4px 16px rgba(220,38,38,0.4)',
                        transform: 'translateY(0)',
                      }
                    : { background: 'var(--bg-sub)', color: 'var(--muted)', cursor: 'not-allowed' }
                }
                onMouseEnter={e => { if (text.trim() && !loading) e.currentTarget.style.transform = 'translateY(-1px)' }}
                onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)' }}
              >
                {loading
                  ? <><Loader2 className="w-4 h-4 animate-spin" />Анализ…</>
                  : <><Send className="w-4 h-4" />Классифицировать</>
                }
              </button>
            </div>
          </div>
        </div>

        {/* Ошибка */}
        {error && (
          <div
            className="w-full max-w-2xl flex items-start gap-3 px-4 py-3 rounded-xl text-sm anim-fade"
            style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)', color: '#f87171' }}
          >
            <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            {error}
          </div>
        )}

        {/* Карточка результата */}
        {result && cfg && (
          <div
            key={animKey}
            ref={resultRef}
            className="w-full max-w-2xl rounded-2xl overflow-hidden anim-up"
            style={{
              border: `1.5px solid ${cfg.border}`,
              background: 'var(--bg-card)',
              boxShadow: dark
                ? `0 0 0 1px rgba(${cfg.glow},0.15), 0 20px 60px rgba(${cfg.glow},0.12), 0 0 80px rgba(${cfg.glow},0.06)`
                : `0 8px 40px rgba(${cfg.glow},0.15)`,
            }}
          >
            {/* Верхний баннер тяжести */}
            <div
              className="flex items-center gap-5 px-6 py-5"
              style={{ background: cfg.bg, borderBottom: `1px solid ${cfg.border}` }}
            >
              {/* Число тяжести */}
              <div
                className="anim-pop w-16 h-16 rounded-2xl flex items-center justify-center flex-shrink-0 font-black text-3xl text-white"
                style={{
                  background: cfg.grad,
                  boxShadow: `0 8px 24px rgba(${cfg.glow},0.45)`,
                }}
              >
                {result.severity}
              </div>

              <div className="flex-1 min-w-0">
                <div className="font-bold text-lg mb-1" style={{ color: cfg.color }}>
                  {cfg.label}
                </div>
                <div className="text-sm leading-snug" style={{ color: 'var(--text-2)' }}>
                  {cfg.desc}
                </div>
              </div>

              <div className="text-4xl flex-shrink-0 select-none">{cfg.emoji}</div>
            </div>

            {/* Детали */}
            <div className="grid grid-cols-2 gap-4 px-6 py-5">
              {/* Категория */}
              <div
                className="rounded-xl p-4 flex items-start gap-3"
                style={{ background: 'var(--bg-sub)' }}
              >
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
                  style={{ background: 'rgba(220,38,38,0.13)' }}
                >
                  <Tag className="w-4 h-4 text-red-500" />
                </div>
                <div>
                  <div
                    className="text-[11px] font-semibold uppercase tracking-wider mb-1"
                    style={{ color: 'var(--muted)' }}
                  >
                    Категория
                  </div>
                  <div className="font-bold text-sm" style={{ color: 'var(--text)' }}>
                    {result.category}
                  </div>
                </div>
              </div>

              {/* Уверенность */}
              <div
                className="rounded-xl p-4 flex items-start gap-3"
                style={{ background: 'var(--bg-sub)' }}
              >
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
                  style={{ background: 'rgba(220,38,38,0.13)' }}
                >
                  <TrendingUp className="w-4 h-4 text-red-500" />
                </div>
                <div className="flex-1 min-w-0">
                  <div
                    className="text-[11px] font-semibold uppercase tracking-wider mb-1"
                    style={{ color: 'var(--muted)' }}
                  >
                    Уверенность
                  </div>
                  <div className="font-bold text-sm mb-2" style={{ color: 'var(--text)' }}>
                    {(result.confidence * 100).toFixed(1)}%
                  </div>
                  <div
                    className="h-1.5 rounded-full overflow-hidden"
                    style={{ background: 'var(--border)' }}
                  >
                    <div
                      className="conf-bar h-full rounded-full"
                      style={{
                        width: `${result.confidence * 100}%`,
                        background: cfg.grad,
                        boxShadow: `0 0 6px rgba(${cfg.glow},0.6)`,
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Шкала тяжести */}
            <div className="px-6 pb-5">
              <div
                className="text-[11px] font-semibold uppercase tracking-wider mb-3"
                style={{ color: 'var(--muted)' }}
              >
                Шкала тяжести
              </div>
              <div className="flex gap-2 items-end">
                {[0, 1, 2, 3, 4].map(lvl => {
                  const s = SEV[lvl]
                  const isActive = lvl === result.severity
                  const isPast = lvl < result.severity
                  return (
                    <div key={lvl} className="flex-1 flex flex-col items-center gap-2">
                      <div
                        className="w-full rounded-full transition-all duration-500"
                        style={{
                          height: isActive ? '10px' : '6px',
                          background: isActive ? s.grad : isPast ? s.color : 'var(--border)',
                          opacity: isActive ? 1 : isPast ? 0.45 : 0.2,
                          boxShadow: isActive ? `0 0 10px rgba(${s.glow},0.7)` : 'none',
                          transitionDelay: `${lvl * 80}ms`,
                        }}
                      />
                      <span
                        className="text-[10px] font-semibold"
                        style={{ color: isActive ? s.color : 'var(--muted)' }}
                      >
                        {lvl}
                      </span>
                    </div>
                  )
                })}
              </div>
              <div className="flex justify-between mt-1 px-0.5">
                <span className="text-[10px]" style={{ color: 'var(--muted)' }}>Не инцидент</span>
                <span className="text-[10px]" style={{ color: 'var(--muted)' }}>Критическая / ЧС</span>
              </div>
            </div>
          </div>
        )}

        {/* Статистика модели */}
        {!result && !loading && (
          <div className="flex items-center gap-6 anim-fade">
            {[
              ['0.75', 'F1-score'],
              ['5', 'классов тяжести'],
              ['16 700', 'строк/мин'],
            ].map(([val, label]) => (
              <div key={label} className="text-center">
                <div className="text-lg font-bold" style={{ color: 'var(--text)' }}>{val}</div>
                <div className="text-[11px]" style={{ color: 'var(--muted)' }}>{label}</div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* ── Футер ───────────────────────────────────────────────────────── */}
      <footer
        className="relative z-10 text-center py-4 text-xs border-t"
        style={{ color: 'var(--muted)', borderColor: 'var(--border)' }}
      >
        ZeroProblems · Омская область · 2026 · Модель RuBERT (ONNX)
      </footer>
    </div>
  )
}
