import { formatTextarea } from './snowuiCore.jsx'

export function SnowKPICard({ label, value, hint, tone, icon: Icon, delta }) {
  return (
    <article className={`snow-kpi snow-kpi--${tone}`}>
      <div className="snow-kpi-top">
        <span className="snow-kpi-label">{label}</span>
        <span className="snow-kpi-icon">{Icon}</span>
      </div>
      <strong className="snow-kpi-value">{value}</strong>
      <div className="snow-kpi-foot">
        {delta && <span className="snow-kpi-delta">{delta}</span>}
        {hint && <span className="snow-kpi-hint">{hint}</span>}
      </div>
    </article>
  )
}

export function SnowSemiDonutCard({ mastered, inProgress, todo, completed = 0 }) {
  const total = mastered + inProgress + todo
  const radius = 24
  const half = Math.PI * radius
  const parts = [
    { n: mastered, color: '#2ecc61', label: 'Dikuasai' },
    { n: inProgress, color: '#0a84ff', label: 'Berjalan' },
    { n: todo, color: '#636366', label: 'Belum' },
  ]
  let cursor = 0
  const arcs = parts.map((part) => {
    const length = total ? (half * part.n) / total * 0.92 : 0
    const arc = {
      ...part,
      length,
      dasharray: `${length} ${Math.PI * 2 * radius - length}`,
      offset: -cursor,
    }
    cursor += length
    return arc
  })
  const pct = total ? Math.round(((mastered + completed) / total) * 100) : 0

  return (
    <article className="snow-donut">
      <header className="snow-donut-head">
        <h3>Sebaran penguasaan</h3>
        <span>{total} materi aktif</span>
      </header>
      <div className="snow-donut-body">
        <div className="snow-donut-chart">
          <svg viewBox="0 0 120 64" role="img" aria-label={`Sebaran penguasaan: ${mastered} dikuasai, ${inProgress} berjalan, ${todo} belum`}>
            <defs>
              <clipPath id="snow-donut-half">
                <rect x="0" y="32" width="120" height="32" />
              </clipPath>
            </defs>
            <g clipPath="url(#snow-donut-half)">
              {arcs.map((arc) => (
                <circle
                  key={arc.label}
                  cx="60"
                  cy="32"
                  r={radius}
                  fill="none"
                  stroke={arc.color}
                  strokeWidth="10"
                  strokeDasharray={arc.dasharray}
                  strokeDashoffset={arc.offset}
                  transform="rotate(90 60 32)"
                />
              ))}
            </g>
          </svg>
          <span className="snow-donut-center">{total ? `${pct}%` : '–'}</span>
        </div>
        <ul className="snow-donut-legend">
          {parts.map((part) => (
            <li key={part.label}>
              <span className="snow-dot" style={{ background: part.color }} />
              {part.label} <strong>{part.n}</strong>
            </li>
          ))}
        </ul>
      </div>
    </article>
  )
}

const MARKUP = [
  ['Bold', '**', '**'],
  ['Italic', '*', '*'],
  ['Garis bawah', '<u>', '</u>'],
  ['Coret', '~~', '~~'],
]

export function SnowToolbar({ targetId, expanded, onToggle }) {
  return (
    <div className="snow-toolbar" role="toolbar" aria-label="Format teks">
      {MARKUP.map(([label, before, after]) => (
        <button
          key={label}
          type="button"
          onClick={() => formatTextarea(targetId, before, after)}
          aria-label={`Bungkus dengan ${label.toLowerCase()}`}
          title={label}
        >
          {label}
        </button>
      ))}
      <button
        type="button"
        onClick={() => formatTextarea(targetId, '', '', true)}
        aria-label="Buat daftar"
        title="Daftar"
      >
        Daftar
      </button>
      <button
        type="button"
        onClick={() => formatTextarea(targetId, '### ', '')}
        aria-label="Buat heading"
        title="Heading"
      >
        H1
      </button>
      <button type="button" className="snow-toolbar-expand" onClick={onToggle} aria-expanded={expanded}>
        {expanded ? 'Perkecil' : 'Perbesar'}
      </button>
    </div>
  )
}

const REACTIONS = [
  ['paham', 'Paham'],
  ['ulang', 'Perlu ulang'],
  ['bantu', 'Bantuan'],
]

export function SnowReactionBar({ value, onChange }) {
  return (
    <div className="snow-reaction" role="group" aria-label="Umpan balik cepat">
      {REACTIONS.map(([id, label]) => (
        <button
          key={id}
          type="button"
          className={value === id ? 'is-active' : ''}
          aria-pressed={value === id}
          onClick={() => onChange(value === id ? '' : id)}
        >
          {label}
        </button>
      ))}
    </div>
  )
}