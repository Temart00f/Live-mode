import { useState, useEffect, useRef, useCallback } from 'react'
import {
  Zap, Send, RotateCcw, AlertTriangle, Sun, Moon,
  Tag, TrendingUp, ChevronRight, Loader2, Layers, X, MapPin,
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

/* ── Примеры ─────────────────────────────────────────────────────────────── */
const EXAMPLES = [
  'В доме №12 по ул. Ленина уже неделю нет горячей воды, управляющая компания не реагирует на заявки',
  'На перекрёстке Маркса и Гагарина огромная яма на дороге, машины объезжают по тротуару',
  'В школе №15 третий месяц не работает отопление, дети учатся в верхней одежде',
  'Незаконная свалка строительного мусора образовалась у берега озера Чередовое',
  'Прорыв трубы горячего водоснабжения на ул. Красный Путь, кипяток заливает подвал жилого дома',
]

/* ── Правила авто-определения группы (зеркало backend._GROUP_RULES) ────────── */
const GROUP_RULES = [
  { kws: ['жкх', 'водоснабж', 'канализ', 'отопл', 'горячая вода', 'холодная вода', 'управляющ', 'тепл', 'котельн', 'батарея', 'труб', 'сантехн'], group: 'ЖКХ' },
  { kws: ['дорог', 'яма', 'асфальт', 'тротуар', 'дорожн', 'мост', 'колдобин', 'покрыт', 'пешеход'], group: 'Дороги' },
  { kws: ['мусор', 'свалк', 'вывоз', 'тко', 'бак', 'контейнер', 'отход', 'полигон'], group: 'Вывоз мусора' },
  { kws: ['автобус', 'маршрут', 'остановк', 'проезд', 'маршрутк'], group: 'Транспорт' },
  { kws: ['экологи', 'выброс', 'запах завод', 'река загрязн', 'лес рубк'], group: 'Экология' },
  { kws: ['школ', 'детск сад', 'образован', 'учитель', 'гимназ', 'лицей'], group: 'Образование' },
  { kws: ['больниц', 'врач', 'медицин', 'скорая', 'поликлиник', 'фельдшер', 'аптек'], group: 'Здравоохранение' },
  { kws: ['фонар', 'освещен', 'темно на улиц'], group: 'Освещение' },
  { kws: ['благоустройств', 'парк', 'скамейк', 'детская площадк', 'газон', 'сквер'], group: 'Благоустройство' },
  { kws: ['электр', 'электроэнерги', 'обесточ'], group: 'Электроснабжение' },
  { kws: ['газоснабж', 'утечка газ'], group: 'Газоснабжение' },
  { kws: ['пособи', 'льготы', 'пенси', 'малоимущ', 'многодетн', 'инвалид'], group: 'Соцзащита' },
]

/* ── Правила авто-определения темы ───────────────────────────────────────── */
const THEME_RULES = {
  'ЖКХ': [
    { kws: ['водоснабж', 'горячая вода', 'холодная вода', 'водопров', 'вода отключ'], theme: 'Водоснабжение' },
    { kws: ['отопл', 'тепл', 'батарея', 'котельн', 'теплоснабж'], theme: 'Теплоснабжение' },
    { kws: ['канализ', 'сточ', 'засор', 'унитаз'], theme: 'Канализация' },
    { kws: ['управляющ', ' ук ', 'тсж'], theme: 'Управляющая компания' },
  ],
  'Дороги': [
    { kws: ['яма', 'выбоин', 'колдобин', 'асфальт', 'покрыт'], theme: 'Ямы и выбоины' },
    { kws: ['тротуар', 'пешеход'], theme: 'Тротуары' },
    { kws: ['мост', 'путепровод'], theme: 'Мосты и переезды' },
    { kws: ['разметк', 'знак дорожн'], theme: 'Дорожная разметка' },
  ],
  'Вывоз мусора': [
    { kws: ['свалк', 'несанкцион'], theme: 'Несанкционированные свалки' },
    { kws: ['контейнер', 'бак', 'площадк'], theme: 'Контейнерные площадки' },
    { kws: ['вывоз', 'тко', 'мусоровоз'], theme: 'Вывоз ТКО' },
  ],
  'Транспорт': [
    { kws: ['автобус', 'маршрутк', 'троллейбус', 'трамвай'], theme: 'Маршрутный транспорт' },
    { kws: ['остановк'], theme: 'Остановки' },
    { kws: ['расписани', 'опаздыва'], theme: 'Расписание движения' },
  ],
  'Экология': [
    { kws: ['воздух', 'выброс', 'завод', 'дым', 'запах'], theme: 'Загрязнение воздуха' },
    { kws: ['река', 'озер', 'водоём', 'пруд'], theme: 'Загрязнение водоёмов' },
    { kws: ['дерев', 'рубк', 'лес'], theme: 'Вырубка деревьев' },
  ],
  'Образование': [
    { kws: ['школ', 'учитель', 'урок', 'гимназ', 'лицей'], theme: 'Школы' },
    { kws: ['детск сад', 'ясли', 'дошкольн'], theme: 'Детские сады' },
  ],
  'Здравоохранение': [
    { kws: ['поликлиник', 'врач', 'запись', 'талон'], theme: 'Поликлиники' },
    { kws: ['скорая', 'неотложк'], theme: 'Скорая помощь' },
    { kws: ['лекарств', 'аптек', 'препарат'], theme: 'Лекарственное обеспечение' },
  ],
  'Освещение': [
    { kws: ['фонар', 'лампа', 'столб'], theme: 'Уличное освещение' },
    { kws: ['подъезд', 'лестниц'], theme: 'Подъездное освещение' },
  ],
  'Благоустройство': [
    { kws: ['парк', 'сквер', 'аллея'], theme: 'Парки и скверы' },
    { kws: ['детская площадк', 'качел', 'горк'], theme: 'Детские площадки' },
    { kws: ['газон', 'трава', 'зелен'], theme: 'Газоны и зелёные насаждения' },
  ],
  'Электроснабжение': [
    { kws: ['обесточ', 'свет отключ', 'электр отключ'], theme: 'Отключение электричества' },
    { kws: ['провод', 'трансформатор', 'подстанц'], theme: 'Аварии на электросетях' },
  ],
  'Газоснабжение': [
    { kws: ['газ отключ', 'нет газ'], theme: 'Отключение газа' },
    { kws: ['утечка', 'запах газ'], theme: 'Утечки газа' },
  ],
  'Соцзащита': [
    { kws: ['пособи', 'льготы', 'выплат'], theme: 'Льготы и пособия' },
    { kws: ['пенси', 'пенсионер'], theme: 'Пенсионное обеспечение' },
    { kws: ['инвалид', 'ограниченн'], theme: 'Поддержка инвалидов' },
  ],
}

function detectGroup(text) {
  const t = text.toLowerCase()
  for (const { kws, group } of GROUP_RULES) {
    if (kws.some(kw => t.includes(kw))) return group
  }
  return 'Общее обращение'
}

function detectTheme(text, group) {
  const t = text.toLowerCase()
  const rules = THEME_RULES[group] ?? []
  for (const { kws, theme } of rules) {
    if (kws.some(kw => t.includes(kw))) return theme
  }
  return null
}

/* ── Вспомогательный компонент: селект ────────────────────────────────────── */
function SelectField({ label, value, options, isAuto, onManualChange, onReset, dark }) {
  return (
    <div className="flex-1 min-w-0">
      <div className="flex items-center justify-between mb-1.5">
        <label className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--muted)' }}>
          {label}
        </label>
        {!isAuto ? (
          <button
            onClick={onReset}
            className="flex items-center gap-0.5 text-[10px] font-medium px-1.5 py-0.5 rounded-full transition-all hover:scale-105"
            style={{ background: 'rgba(220,38,38,0.12)', color: '#ef4444' }}
            title="Вернуть авто-определение"
          >
            <X className="w-2.5 h-2.5" />
            сброс
          </button>
        ) : (
          <span
            className="text-[10px] px-2 py-0.5 rounded-full font-medium"
            style={{ background: 'rgba(34,197,94,0.12)', color: '#22c55e' }}
          >
            авто
          </span>
        )}
      </div>
      <select
        value={value}
        onChange={e => onManualChange(e.target.value)}
        className="w-full rounded-xl px-3 py-2 text-sm font-medium outline-none transition-all duration-200 cursor-pointer appearance-none"
        style={{
          background: isAuto ? 'var(--bg-sub)' : 'rgba(220,38,38,0.07)',
          color: 'var(--text)',
          border: isAuto ? '1.5px solid var(--border)' : '1.5px solid rgba(220,38,38,0.35)',
          backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2394a3b8' stroke-width='2'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E")`,
          backgroundRepeat: 'no-repeat',
          backgroundPosition: 'right 12px center',
          paddingRight: '32px',
        }}
      >
        {options.map(opt => (
          <option key={opt} value={opt}>{opt}</option>
        ))}
      </select>
    </div>
  )
}

/* ── Главный компонент ───────────────────────────────────────────────────── */
export default function App() {
  const [dark, setDark] = useState(false)
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [animKey, setAnimKey] = useState(0)

  // Адрес обращения
  const [locality, setLocality] = useState('')
  const [street, setStreet] = useState('')
  const [house, setHouse] = useState('')
  const [municipality, setMunicipality] = useState('')

  // Группы и темы из /groups
  const [groupsMap, setGroupsMap] = useState({})
  const allGroups = ['Общее обращение', ...Object.keys(groupsMap).filter(g => g !== 'Общее обращение')]

  // Авто-определённые значения
  const [autoGroup, setAutoGroup] = useState('Общее обращение')
  const [autoTheme, setAutoTheme] = useState(null)

  // Ручные значения и флаги
  const [manualGroup, setManualGroup] = useState(null)
  const [manualTheme, setManualTheme] = useState(null)
  const [groupIsManual, setGroupIsManual] = useState(false)
  const [themeIsManual, setThemeIsManual] = useState(false)

  const effectiveGroup = groupIsManual ? manualGroup : autoGroup
  const defaultThemeForGroup = (g) => groupsMap[g]?.[groupsMap[g].length - 1] ?? 'Общий вопрос'
  const effectiveTheme = themeIsManual ? manualTheme : (autoTheme ?? defaultThemeForGroup(effectiveGroup))
  const themesForGroup = groupsMap[effectiveGroup] ?? ['Общий вопрос']

  const resultRef = useRef(null)
  const textareaRef = useRef(null)
  const debounceRef = useRef(null)

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light')
  }, [dark])

  useEffect(() => {
    fetch('/groups')
      .then(r => r.json())
      .then(data => setGroupsMap(data))
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (result) {
      setAnimKey(k => k + 1)
      setTimeout(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 100)
    }
  }, [result])

  // Debounced авто-определение при вводе текста
  const onTextChange = useCallback((val) => {
    setText(val)
    setResult(null)
    setError('')

    clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      if (!val.trim()) {
        if (!groupIsManual) { setAutoGroup('Общее обращение'); setAutoTheme(null) }
        return
      }
      if (!groupIsManual) {
        const g = detectGroup(val)
        setAutoGroup(g)
        if (!themeIsManual) {
          const th = detectTheme(val, g)
          setAutoTheme(th)
        }
      } else if (!themeIsManual) {
        const th = detectTheme(val, effectiveGroup)
        setAutoTheme(th)
      }
    }, 280)
  }, [groupIsManual, themeIsManual, effectiveGroup])

  const handleManualGroup = (g) => {
    setManualGroup(g)
    setGroupIsManual(true)
    setManualTheme(null)
    setThemeIsManual(false)
    setAutoTheme(null)
  }

  const handleManualTheme = (th) => {
    setManualTheme(th)
    setThemeIsManual(true)
  }

  const resetGroup = () => {
    setGroupIsManual(false)
    setManualGroup(null)
    setThemeIsManual(false)
    setManualTheme(null)
    const g = detectGroup(text)
    setAutoGroup(g)
    setAutoTheme(detectTheme(text, g))
  }

  const resetTheme = () => {
    setThemeIsManual(false)
    setManualTheme(null)
    setAutoTheme(detectTheme(text, effectiveGroup))
  }

  const classify = async () => {
    const trimmed = text.trim()
    if (!trimmed || loading) return
    setLoading(true)
    setError('')
    setResult(null)
    try {
      const body = {
        text: trimmed,
        group: effectiveGroup !== 'Общее обращение' ? effectiveGroup : null,
        theme: effectiveTheme !== 'Общий вопрос' ? effectiveTheme : null,
      }
      const res = await fetch('/classify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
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
    setAutoGroup('Общее обращение')
    setAutoTheme(null)
    setGroupIsManual(false)
    setManualGroup(null)
    setThemeIsManual(false)
    setManualTheme(null)
    setLocality('')
    setStreet('')
    setHouse('')
    setMunicipality('')
    setTimeout(() => textareaRef.current?.focus(), 50)
  }

  const useExample = (ex) => {
    setText(ex)
    setResult(null)
    setError('')
    if (!groupIsManual) {
      const g = detectGroup(ex)
      setAutoGroup(g)
      if (!themeIsManual) setAutoTheme(detectTheme(ex, g))
    }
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
          className="w-full max-w-2xl rounded-[28px] border p-6 anim-up"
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
            onChange={e => onTextChange(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && e.ctrlKey) classify() }}
            placeholder="Например: В нашем доме по ул. Ленина 5 уже неделю нет горячей воды. Управляющая компания не реагирует на заявки…"
            rows={4}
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

          {/* ── Адрес обращения ───────────────────────────────────────── */}
          <div className="mt-3">
            <div className="flex items-center gap-1.5 mb-2">
              <MapPin className="w-3.5 h-3.5" style={{ color: 'var(--muted)' }} />
              <span className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--muted)' }}>
                Адрес обращения
              </span>
            </div>
            <div className="flex gap-2 mb-2">
              <input
                type="text"
                value={locality}
                onChange={e => setLocality(e.target.value)}
                placeholder="Населённый пункт"
                className="flex-1 rounded-xl px-3 py-2 text-sm outline-none transition-all duration-200"
                style={{ background: 'var(--bg-sub)', color: 'var(--text)', border: '1.5px solid var(--border)' }}
                onFocus={e => { e.target.style.borderColor = '#dc2626'; e.target.style.boxShadow = '0 0 0 3px rgba(220,38,38,0.10)' }}
                onBlur={e => { e.target.style.borderColor = 'var(--border)'; e.target.style.boxShadow = 'none' }}
              />
              <input
                type="text"
                value={street}
                onChange={e => setStreet(e.target.value)}
                placeholder="Улица"
                className="flex-[1.4] rounded-xl px-3 py-2 text-sm outline-none transition-all duration-200"
                style={{ background: 'var(--bg-sub)', color: 'var(--text)', border: '1.5px solid var(--border)' }}
                onFocus={e => { e.target.style.borderColor = '#dc2626'; e.target.style.boxShadow = '0 0 0 3px rgba(220,38,38,0.10)' }}
                onBlur={e => { e.target.style.borderColor = 'var(--border)'; e.target.style.boxShadow = 'none' }}
              />
              <input
                type="text"
                value={house}
                onChange={e => setHouse(e.target.value)}
                placeholder="Дом"
                className="w-20 rounded-xl px-3 py-2 text-sm outline-none transition-all duration-200"
                style={{ background: 'var(--bg-sub)', color: 'var(--text)', border: '1.5px solid var(--border)' }}
                onFocus={e => { e.target.style.borderColor = '#dc2626'; e.target.style.boxShadow = '0 0 0 3px rgba(220,38,38,0.10)' }}
                onBlur={e => { e.target.style.borderColor = 'var(--border)'; e.target.style.boxShadow = 'none' }}
              />
            </div>
            <input
              type="text"
              value={municipality}
              onChange={e => setMunicipality(e.target.value)}
              placeholder="Муниципалитет (необязательно)"
              className="w-full rounded-xl px-3 py-2 text-sm outline-none transition-all duration-200"
              style={{ background: 'var(--bg-sub)', color: 'var(--text)', border: '1.5px solid var(--border)' }}
              onFocus={e => { e.target.style.borderColor = '#dc2626'; e.target.style.boxShadow = '0 0 0 3px rgba(220,38,38,0.10)' }}
              onBlur={e => { e.target.style.borderColor = 'var(--border)'; e.target.style.boxShadow = 'none' }}
            />
          </div>

          {/* ── Группа и тема ─────────────────────────────────────────── */}
          <div className="flex gap-3 mt-3">
            <SelectField
              label="Группа тем"
              value={effectiveGroup}
              options={allGroups.length > 1 ? allGroups : ['Общее обращение']}
              isAuto={!groupIsManual}
              onManualChange={handleManualGroup}
              onReset={resetGroup}
              dark={dark}
            />
            <SelectField
              label="Тема"
              value={effectiveTheme}
              options={themesForGroup}
              isAuto={!themeIsManual}
              onManualChange={handleManualTheme}
              onReset={resetTheme}
              dark={dark}
            />
          </div>

          {/* Подсказка */}
          {(!groupIsManual || !themeIsManual) && text.trim().length > 5 && (
            <p className="text-[11px] mt-2" style={{ color: 'var(--muted)' }}>
              <Layers className="w-3 h-3 inline mr-1 opacity-60" />
              Группа и тема определяются автоматически по тексту — можно переопределить вручную
            </p>
          )}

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
            className="w-full max-w-2xl rounded-[28px] overflow-hidden anim-up"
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
              <div className="flex-shrink-0 select-none relative w-12 h-12">
                {/* внешнее свечение */}
                <div className="absolute inset-0 rounded-full blur-md opacity-60" style={{ background: cfg.grad }} />
                {/* кольцо */}
                <div
                  className="absolute inset-0 rounded-full"
                  style={{ background: cfg.grad, boxShadow: `0 0 0 3px rgba(${cfg.glow},0.25), 0 4px 16px rgba(${cfg.glow},0.5)` }}
                />
                {/* блик */}
                <div
                  className="absolute rounded-full"
                  style={{ top: '18%', left: '20%', width: '35%', height: '28%', background: 'rgba(255,255,255,0.45)', filter: 'blur(2px)' }}
                />
              </div>
            </div>

            {/* Детали: группа, тема, уверенность */}
            <div className="grid grid-cols-3 gap-3 px-6 py-5">
              {/* Группа тем */}
              <div className="rounded-xl p-3 flex items-start gap-2.5" style={{ background: 'var(--bg-sub)' }}>
                <div
                  className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5"
                  style={{ background: 'rgba(220,38,38,0.13)' }}
                >
                  <Layers className="w-3.5 h-3.5 text-red-500" />
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: 'var(--muted)' }}>
                    Группа тем
                  </div>
                  <div className="font-bold text-xs leading-snug" style={{ color: 'var(--text)' }}>
                    {result.detected_group}
                  </div>
                </div>
              </div>

              {/* Тема */}
              <div className="rounded-xl p-3 flex items-start gap-2.5" style={{ background: 'var(--bg-sub)' }}>
                <div
                  className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5"
                  style={{ background: 'rgba(220,38,38,0.13)' }}
                >
                  <Tag className="w-3.5 h-3.5 text-red-500" />
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: 'var(--muted)' }}>
                    Тема
                  </div>
                  <div className="font-bold text-xs leading-snug" style={{ color: 'var(--text)' }}>
                    {result.detected_theme}
                  </div>
                </div>
              </div>

              {/* Уверенность */}
              <div className="rounded-xl p-3 flex items-start gap-2.5" style={{ background: 'var(--bg-sub)' }}>
                <div
                  className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5"
                  style={{ background: 'rgba(220,38,38,0.13)' }}
                >
                  <TrendingUp className="w-3.5 h-3.5 text-red-500" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: 'var(--muted)' }}>
                    Уверенность
                  </div>
                  <div className="font-bold text-xs mb-1.5" style={{ color: 'var(--text)' }}>
                    {(result.confidence * 100).toFixed(1)}%
                  </div>
                  <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--border)' }}>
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

            {/* Адрес */}
            {(locality || street || house || municipality) && (
              <div className="px-6 pb-1">
                <div
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm"
                  style={{ background: 'var(--bg-sub)' }}
                >
                  <MapPin className="w-3.5 h-3.5 flex-shrink-0 text-red-500" />
                  <span style={{ color: 'var(--text-2)' }}>
                    {[municipality, locality, street && `ул. ${street}`, house && `д. ${house}`].filter(Boolean).join(', ')}
                  </span>
                </div>
              </div>
            )}

            {/* Шкала тяжести */}
            <div className="px-6 pb-5">
              <div className="text-[11px] font-semibold uppercase tracking-wider mb-3" style={{ color: 'var(--muted)' }}>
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
                      <span className="text-[10px] font-semibold" style={{ color: isActive ? s.color : 'var(--muted)' }}>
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
              ['5%', 'ошибка модели'],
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
