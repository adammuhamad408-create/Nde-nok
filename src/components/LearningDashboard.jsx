import { useEffect, useMemo, useRef, useState } from 'react'
import { BRAND, FilmReelMark } from './CinemaArt.jsx'
import {
  addFocusMinutes,
  advanceReview,
  archiveItem,
  completeReview,
  deleteItem,
  createItem,
  listItems,
  setStatus,
  updateItem,
} from '../lib/learningService.js'
import { createRetro, listRetros } from '../lib/retroService.js'
import { createVault, deleteVault, listVault, updateVault } from '../lib/vaultService.js'
import { isDue, todayString } from '../lib/spacing.js'
import { ICONS } from './snowuiCore.jsx'
import { SnowKPICard, SnowReactionBar, SnowSemiDonutCard, SnowToolbar } from './SnowUI.jsx'

const CATEGORIES = ['Web Dev', 'Python', 'AI Agent', 'Hardware']
const COLUMNS = [
  ['planned', 'Akan Dipelajari'],
  ['in_progress', 'Sedang Dipelajari'],
  ['completed', 'Selesai'],
  ['mastered', 'Dikuasai'],
]
const PRIORITY = { 1: 'Tinggi', 2: 'Normal', 3: 'Rendah' }

const offset = (days) => {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return todayString(d)
}

const seed = () => [
  {
    id: 'seed-1',
    title: 'Basis data & RLS',
    category: 'Web Dev',
    status: 'completed',
    mastery_level: 'intermediate',
    priority: 2,
    target_date: offset(-2),
    review_stage: 1,
    next_review_at: offset(-1),
    total_focus_minutes: 45,
    feynman_notes: '',
    proof_of_work_url: '',
  },
  {
    id: 'seed-2',
    title: 'Kurva lupa H+7',
    category: 'AI Agent',
    status: 'completed',
    mastery_level: 'beginner',
    priority: 3,
    target_date: offset(-4),
    review_stage: 2,
    next_review_at: offset(2),
    total_focus_minutes: 30,
    feynman_notes: '',
    proof_of_work_url: '',
  },
  {
    id: 'seed-3',
    title: 'Spaced repetition dasar',
    category: 'Web Dev',
    status: 'mastered',
    mastery_level: 'builder',
    priority: 2,
    target_date: offset(-10),
    review_stage: 4,
    next_review_at: offset(-3),
    total_focus_minutes: 90,
    feynman_notes: 'Review terjadwal bertahap.',
    proof_of_work_url: 'https://example.com/review',
  },
  {
    id: 'seed-4',
    title: 'Feynman technique',
    category: 'Python',
    status: 'in_progress',
    mastery_level: 'beginner',
    priority: 1,
    target_date: offset(2),
    review_stage: 0,
    next_review_at: null,
    total_focus_minutes: 20,
    feynman_notes: '',
    proof_of_work_url: '',
  },
  {
    id: 'seed-5',
    title: 'Queue konkurensi',
    category: 'AI Agent',
    status: 'planned',
    mastery_level: 'beginner',
    priority: 2,
    target_date: offset(5),
    review_stage: 0,
    next_review_at: null,
    total_focus_minutes: 0,
    feynman_notes: '',
    proof_of_work_url: '',
  },
  {
    id: 'seed-6',
    title: 'Latihan lama',
    category: 'Hardware',
    status: 'archived',
    mastery_level: 'beginner',
    priority: 3,
    target_date: offset(-30),
    review_stage: 0,
    next_review_at: null,
    total_focus_minutes: 10,
    feynman_notes: '',
    proof_of_work_url: '',
  },
]

const emptyForm = { title: '', category: 'Web Dev', priority: 2, targetDate: '' }

const mondayStart = () => {
  const d = new Date()
  const diff = (d.getDay() + 6) % 7
  d.setDate(d.getDate() - diff)
  d.setHours(0, 0, 0, 0)
  return todayString(d)
}

const fmtTime = (totalSeconds) => {
  const m = Math.floor(totalSeconds / 60)
  const s = totalSeconds % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

const paletteCommands = [
  { id: 'board', label: 'Overview & Board', hint: 'Papan kanban', pillar: 'board' },
  { id: 'review', label: 'Review Queue', hint: 'Review hari ini', pillar: 'review' },
  { id: 'vault', label: 'Knowledge Vault', hint: 'Error log & snippet', pillar: 'vault' },
  { id: 'stats', label: 'Mastery & Retro', hint: 'Progres & fokus', pillar: 'stats' },
]

export default function LearningDashboard({ variant, email, onSignOut }) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [demo, setDemo] = useState(false)
  const [error, setError] = useState('')
  const [pillar, setPillar] = useState('board')
  const [filter, setFilter] = useState('All')
  const [showArchived, setShowArchived] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [fabOpen, setFabOpen] = useState(false)
  const [review, setReview] = useState(null)
  const [feynman, setFeynman] = useState('')
  const [quiz, setQuiz] = useState('')
  const [pow, setPow] = useState('')
  const [msg, setMsg] = useState('')
  const [vault, setVault] = useState([])
  const [retros, setRetros] = useState([])
  const [vaultForm, setVaultForm] = useState({
    entryType: 'error_log',
    title: '',
    category: 'Web Dev',
    problem: '',
    solution: '',
    tags: '',
    itemId: '',
  })
  const [vaultQuery, setVaultQuery] = useState('')
  const [selectedVault, setSelectedVault] = useState(null)
  const [vaultFormId, setVaultFormId] = useState(null)
  const [retroForm, setRetroForm] = useState({
    weekStart: mondayStart(),
    wins: '',
    blockers: '',
    nextFocus: '',
  })
  const [timerMode, setTimerMode] = useState('work')
  const [left, setLeft] = useState(25 * 60)
  const [running, setRunning] = useState(false)
  const [focusItem, setFocusItem] = useState('')
  const [vaultWide, setVaultWide] = useState(false)
  const [reactions, setReactions] = useState({})
  const [selectedItem, setSelectedItem] = useState(null)
  const [editForm, setEditForm] = useState({
    notes: '',
    resource_url: '',
    proof_of_work_url: '',
    target_date: '',
    mastery_level: 'beginner',
  })
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [paletteQuery, setPaletteQuery] = useState('')
  const [cmdIndex, setCmdIndex] = useState(0)
  const paletteInput = useRef(null)
  const stopAndSaveRef = useRef(null)
  const leftRef = useRef(left)

  useEffect(() => {
    let alive = true
    Promise.all([listItems(), listVault(), listRetros()])
      .then(([data, vaultRows, retroRows]) => {
        if (!alive) return
        setItems(data)
        setVault(vaultRows)
        setRetros(retroRows)
        setDemo(false)
      })
      .catch(() => {
        if (!alive) return
        setItems(seed())
        setDemo(true)
      })
      .finally(() => alive && setLoading(false))
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    leftRef.current = left
  }, [left])

  useEffect(() => {
    const onKeyDown = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setPaletteOpen((open) => !open)
      }
      if (event.key === 'Escape' && paletteOpen) setPaletteOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [paletteOpen])

  useEffect(() => {
    if (paletteOpen) paletteInput.current?.focus()
  }, [paletteOpen])

  useEffect(() => {
    if (!running) return undefined
    const tick = setInterval(() => {
      setLeft((value) => (value <= 1 ? 0 : value - 1))
      if (leftRef.current <= 1) setRunning(false)
    }, 1000)
    return () => clearInterval(tick)
  }, [running])

  const visible = useMemo(
    () => (showArchived ? items : items.filter((i) => i.status !== 'archived')),
    [items, showArchived]
  )

  const byStatus = (status) =>
    visible.filter((i) => i.status === status && (filter === 'All' || i.category === filter))

  const due = useMemo(
    () =>
      items
        .filter((i) => isDue(i) && (filter === 'All' || i.category === filter))
        .sort((a, b) =>
          (a.next_review_at ?? '9999-12-31').localeCompare(b.next_review_at ?? '9999-12-31')
                  ),
                  [items, filter]
  )

  const stats = useMemo(() => {
    const count = (status) => items.filter((i) => i.status === status).length
    const overdue = items.filter(
      (i) =>
        !['completed', 'mastered', 'archived'].includes(i.status) &&
        i.target_date &&
        i.target_date < todayString()
    ).length
    return {
      planned: count('planned'),
      in_progress: count('in_progress'),
      completed: count('completed'),
      mastered: count('mastered'),
      archived: count('archived'),
      overdue,
      focus: items.reduce((sum, i) => sum + (i.total_focus_minutes ?? 0), 0),
    }
  },
  [items])

  const activeTotal = items.filter((i) => i.status !== 'archived').length
  const kpiCards = (
    <>
      <SnowKPICard
        label="Total Tasks"
        value={activeTotal}
        hint={`${stats.planned} belum · ${stats.in_progress} berjalan`}
        tone="blue"
        icon={ICONS.layers}
      />
      <SnowKPICard
        label="Sedang Dipelajari"
        value={stats.in_progress}
        hint={`${stats.completed} selesai`}
        tone="indigo"
        icon={ICONS.bolt}
      />
      <SnowKPICard
        label="Review Queue"
        value={due.length}
        hint={`${stats.overdue} tenggat lewat`}
        tone="amber"
        icon={ICONS.clock}
      />
      <SnowKPICard
        label="Dikuasai"
        value={stats.mastered}
        hint={`${stats.focus} menit fokus`}
        tone="purple"
        icon={ICONS.trophy}
      />
    </>
  )
  const masteryDonut = (
    <SnowSemiDonutCard
      mastered={stats.mastered}
      inProgress={stats.in_progress + stats.completed}
      completed={stats.completed}
      todo={stats.planned}
    />
  )

  const focusLog = useMemo(() => {
    const map = {}
    retros.forEach((row) => {
      Object.entries(row.daily_focus_log ?? {}).forEach(([date, minutes]) => {
        map[date] = (map[date] ?? 0) + Number(minutes)
      })
    })
    return map
  }, [retros])

  const last14 = useMemo(() => {
    return Array.from({ length: 14 }, (_, index) => {
      const date = new Date()
      date.setDate(date.getDate() - (13 - index))
      const key = todayString(date)
      return { key, minutes: focusLog[key] ?? 0 }
    })
  }, [focusLog])

  const maxDay = Math.max(1, ...last14.map((day) => day.minutes))
  const categoryTotals = CATEGORIES.map((category) => ({
    category,
    total: items.filter((item) => item.category === category && item.status !== 'archived').length,
  }))
  const masteryLevels = ['beginner', 'intermediate', 'builder', 'architect'].map((level) => ({
    level,
    count: items.filter((item) => item.mastery_level === level).length,
  }))
  const projects = items.filter((item) => item.proof_of_work_url && item.status !== 'archived')


    const visibleVault = vault.filter((entry) => {
    const query = vaultQuery.trim().toLowerCase()
    if (!query) return true
    return (
      entry.title.toLowerCase().includes(query) ||
      (entry.tags ?? []).join(' ').toLowerCase().includes(query)
    )
  })

  const loadError = (err) => setError(err?.message ?? 'Gagal menyimpan perubahan.')

  const openItem = (item) => {
    setSelectedItem(item)
    setEditForm({
      notes: item.notes ?? '',
      resource_url: item.resource_url ?? '',
      proof_of_work_url: item.proof_of_work_url ?? '',
      target_date: item.target_date ?? '',
      mastery_level: item.mastery_level ?? 'beginner',
    })
  }

  const saveItem = async (event) => {
    event.preventDefault()
    if (!selectedItem) return
    try {
      const updated = await updateItem(selectedItem.id, {
        notes: editForm.notes,
        resource_url: editForm.resource_url || null,
        proof_of_work_url: editForm.proof_of_work_url || null,
        target_date: editForm.target_date || null,
        mastery_level: editForm.mastery_level,
      })
      setItems((prev) => prev.map((item) => (item.id === updated.id ? updated : item)))
      setSelectedItem(null)
      setMsg('Catatan materi disimpan.')
    } catch (err) {
      loadError(err)
    }
  }

  const reviewAction = async (item, mode) => {
    try {
      const updated = await advanceReview(item.id, mode)
      setItems((prev) => prev.map((row) => (row.id === updated.id ? updated : row)))
      setMsg(mode === 'remember' ? 'Review dijadwalkan ulang.' : 'Status dikembalikan ke sedang dipelajari.')
    } catch (err) {
      loadError(err)
    }
  }

  const openPalette = () => {
    setPaletteQuery('')
    setCmdIndex(0)
    setPaletteOpen(true)
  }

  const closePalette = () => setPaletteOpen(false)

  const goToPillar = (pillar) => {
    setPillar(pillar)
    setPaletteOpen(false)
  }

  const openItemFromPalette = (item) => {
    setPillar('board')
    openItem(item)
    setPaletteOpen(false)
  }

  const openVaultFromPalette = (entry) => {
    setPillar('vault')
    setSelectedVault(entry)
    setPaletteOpen(false)
  }

  const downloadBackup = () => {
    const payload = { exportedAt: new Date().toISOString(), items, vault, retros }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `my-nickindo-backup-${todayString()}.json`
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    URL.revokeObjectURL(url)
  }

  const paletteResults = useMemo(() => {
      const query = paletteQuery.trim().toLowerCase()
      const match = (...parts) => parts.join(' ').toLowerCase().includes(query)
      const itemMatches = items
        .filter((item) => !query || match(item.title, item.category, item.mastery_level))
        .slice(0, 6)
      const vaultMatches = vault
        .filter((entry) => !query || match(entry.title, entry.category, (entry.tags ?? []).join(' ')))
        .slice(0, 6)
      return [
        ...paletteCommands
        .filter((command) => !query || command.label.toLowerCase().includes(query))
        .map((command) => ({
          kind: 'command',
          id: command.id,
          label: command.label,
          hint: command.hint,
          run: () => goToPillar(command.pillar),
        })),
        ...itemMatches.map((item) => ({
          kind: 'item',
          id: item.id,
          label: item.title,
          hint: `${item.category} · ${item.mastery_level}`,
          run: () => openItemFromPalette(item),
        })),
        ...vaultMatches.map((entry) => ({
          kind: 'vault',
          id: entry.id,
          label: entry.title,
          hint: `${entry.entry_type} · ${entry.category}`,
          run: () => openVaultFromPalette(entry),
        })),
      ]
    }, [items, vault, paletteQuery])

    const activateFromPalette = () => {
      const entry = paletteResults[Math.min(cmdIndex, paletteResults.length - 1)] ?? paletteResults[0]
      if (entry) entry.run()
      else closePalette()
    }

    const onPaletteKeyDown = (event) => {
      if (event.key === 'ArrowDown') {
        event.preventDefault()
        setCmdIndex((index) => Math.max(0, Math.min(paletteResults.length - 1, index + 1)))
      } else if (event.key === 'ArrowUp') {
        event.preventDefault()
        setCmdIndex((index) => Math.max(0, Math.min(paletteResults.length - 1, index - 1)))
      } else if (event.key === 'Enter') {
        event.preventDefault()
        activateFromPalette()
      }
    }

  const addItem = async (event) => {
    event.preventDefault()
    if (!form.title.trim()) return setError('Nama materi masih kosong.')
    setError('')
    try {
      const created = await createItem(form)
      setItems((prev) => [created, ...prev])
      setForm(emptyForm)
      setMsg('Materi ditambahkan.')
    } catch (err) {
      loadError(err)
    }
  }

  const changeStatus = async (item, status) => {
    setError('')
    try {
      const updated = await setStatus(item.id, status)
      setItems((prev) => prev.map((i) => (i.id === item.id ? updated : i)))
      setMsg('')
    } catch (err) {
      loadError(err)
    }
  }

  const resetVaultForm = () => {
    setVaultForm({
      entryType: 'error_log',
      title: '',
      category: 'Web Dev',
      problem: '',
      solution: '',
      tags: '',
      itemId: '',
    })
    setVaultFormId(null)
  }

  const saveVault = async (event) => {
    event.preventDefault()
    if (!vaultForm.title.trim() || !vaultForm.solution.trim())
      return setError('Judul dan solusi/kode wajib diisi.')
    const tags = vaultForm.tags
      .split(',')
      .map((tag) => tag.trim())
      .filter(Boolean)
    setError('')
    const payload = {
      entryType: vaultForm.entryType,
      title: vaultForm.title,
      category: vaultForm.category,
      problemOrContext: vaultForm.problem,
      solutionOrCode: vaultForm.solution,
      tags,
      learningItemId: vaultForm.itemId || null,
    }
    try {
      const saved = vaultFormId ? await updateVault(vaultFormId, payload) : await createVault(payload)
      setVault((prev) =>
        vaultFormId ? prev.map((entry) => (entry.id === saved.id ? saved : entry)) : [saved, ...prev]
      )
      setSelectedVault(saved)
      if (!vaultFormId) resetVaultForm()
      setMsg(vaultFormId ? 'Entri vault diperbarui.' : 'Entri vault disimpan.')
    } catch (err) {
      loadError(err)
    }
  }

  const startEditVault = (entry) => {
    setVaultForm({
      entryType: entry.entry_type,
      title: entry.title,
      category: entry.category,
      problem: entry.problem_or_context ?? '',
      solution: entry.solution_or_code ?? '',
      tags: (entry.tags ?? []).join(', '),
      itemId: entry.learning_item_id ?? '',
    })
    setVaultFormId(entry.id)
    setSelectedVault(entry)
  }

  const cancelVaultEdit = () => {
    resetVaultForm()
    setSelectedVault((prev) => prev)
  }

  const removeVault = async (entry) => {
    if (!window.confirm(`Hapus entri "${entry.title}"?`)) return
    try {
      await deleteVault(entry.id)
      setVault((prev) => prev.filter((item) => item.id !== entry.id))
      setSelectedVault((prev) => (prev?.id === entry.id ? null : prev))
      setMsg('Entri vault dihapus.')
    } catch (err) {
      loadError(err)
    }
  }

  const saveRetro = async (event) => {
    event.preventDefault()
    if (!retroForm.wins.trim() || !retroForm.nextFocus.trim())
      return setError('Wins dan fokus minggu depan wajib diisi.')
    setError('')
    try {
      const created = await createRetro({
        weekStart: retroForm.weekStart,
        winsSummary: retroForm.wins,
        blockersSummary: retroForm.blockers,
        nextWeekFocus: retroForm.nextFocus,
      })
      setRetros((prev) => [created, ...prev])
      setRetroForm((form) => ({ ...form, wins: '', blockers: '', nextFocus: '' }))
      setMsg('Weekly retro disimpan.')
    } catch (err) {
      loadError(err)
    }
  }

  const timerTotal = timerMode === 'work' ? 25 * 60 : 5 * 60

  const stopAndSave = () => {
    setRunning(false)
    const elapsed = Math.max(0, timerTotal - left)
    setTimerMode('work')
    setLeft(25 * 60)
    if (timerMode !== 'work') {
      setMsg('Istirahat selesai.')
      return
    }
    const minutes = Math.round(elapsed / 60)
    if (!focusItem) return setMsg('Pilih materi untuk mencatat fokus.')
    if (minutes <= 0) return setMsg('Belum ada fokus yang dicatat.')
    addFocusMinutes(focusItem, minutes)
      .then((updated) => {
        setItems((prev) => prev.map((item) => (item.id === updated.id ? updated : item)))
        setMsg(`${minutes} menit fokus dicatat.`)
      })
      .catch((err) => loadError(err))
  }

  useEffect(() => {
    if (left === 0 && !running) stopAndSaveRef.current?.()
  }, [left, running])

  useEffect(() => {
    stopAndSaveRef.current = stopAndSave
  })

  const openReview = (item) => {
    setReview(item)
    setFeynman(item.feynman_notes ?? '')
    setQuiz(
      Array.isArray(item.self_quiz_qa)
        ? JSON.stringify(item.self_quiz_qa, null, 2)
        : item.self_quiz_qa ?? ''
    )
    setPow(item.proof_of_work_url ?? '')
    setMsg('')
  }

  const submitReview = async (event) => {
    event.preventDefault()
    if (!review) return
    if (!feynman.trim()) return setError('Catatan Feynman masih kosong.')
    if (!pow.trim()) return setError('Proof of work wajib diisi sebelum mastered.')
    let quizValue = []
    if (quiz.trim()) {
      try {
        quizValue = JSON.parse(quiz)
      } catch {
        return setError('Self-quiz harus JSON valid (array atau object).')
      }
    }
    setError('')
    try {
      const updated = await completeReview(review.id, {
        feynmanNotes: feynman,
        selfQuizQa: quizValue,
        proofOfWorkUrl: pow,
        stage: review.review_stage ?? 0,
      })
      setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)))
      setReview(null)
      setMsg('Review selesai. Status dikuasai + review berikutnya dijadwalkan.')
    } catch (err) {
      loadError(err)
    }
  }

  const archive = async (item) => {
    setError('')
    try {
      const updated = await archiveItem(item.id, true)
      setItems((prev) => prev.map((i) => (i.id === item.id ? updated : i)))
    } catch (err) {
      loadError(err)
    }
  }

  const removeItem = async (item) => {
    if (!window.confirm(`Hapus permanen "${item.title}"? Tindakan ini tidak bisa dibatalkan.`)) return
    try {
      await deleteItem(item.id)
      setItems((prev) => prev.filter((row) => row.id !== item.id))
      setSelectedItem(null)
      setMsg('Materi dihapus permanen.')
    } catch (err) {
      loadError(err)
    }
  }

  const card = (item) => (
    <article
      className="ld-card"
      key={item.id}
      draggable
      onDragStart={(event) => event.dataTransfer.setData('text/plain', item.id)}
    >
      <div className="ld-card-top">
        <h3>{item.title}</h3>
        <span className={`ld-prio p${item.priority ?? 2}`}>{PRIORITY[item.priority ?? 2]}</span>
      </div>
      <div className="ld-meta">
        <span>{item.category}</span>
        <span>{item.mastery_level ?? 'beginner'}</span>
        <span>{item.total_focus_minutes ?? 0} menit</span>
        {item.target_date && (
          <span
            className={
              item.target_date < todayString() && !['completed', 'mastered', 'archived'].includes(item.status)
                ? 'overdue'
                : ''
            }
          >
            {item.target_date}
          </span>
        )}
      </div>
      <div className="ld-actions">
        {item.status === 'planned' && (
          <button type="button" className="btn btn-ghost" onClick={() => changeStatus(item, 'in_progress')}>
            Mulai
          </button>
        )}
        {item.status === 'in_progress' && (
          <button type="button" className="btn btn-ghost" onClick={() => changeStatus(item, 'completed')}>
            Selesai
          </button>
        )}
        {(item.status === 'completed' || item.status === 'mastered') && (
          <button type="button" className="btn" onClick={() => openReview(item)}>
            {item.status === 'mastered' ? 'Review ulang' : 'Ulangi & Kuasai'}
          </button>
        )}
        <button type="button" className="btn btn-ghost" onClick={() => openItem(item)}>
          Detail
        </button>
        <button type="button" className="linklike" onClick={() => archive(item)}>
          Arsip
        </button>
      </div>
    </article>
  )

  const title = pillar === 'board' ? 'Overview & Kanban' : pillar === 'review' ? 'Review Queue' : pillar === 'vault' ? 'Knowledge Vault' : 'Mastery & Focus'
  const subtitle =
    pillar === 'board'
      ? 'Kolom status aktif, filter kategori, dan indikator tenggat.'
      : pillar === 'review'
        ? 'Kartu review hari ini (H+1, H+3, H+7, H+30).'
        : pillar === 'vault'
          ? 'Fase 4: error log, snippet, prompt vault, project lab.'
          : 'Progres, penguasaan, dan total fokus.'

  return (
    <div className={`ld ld-${variant}`}>
      <aside className="ld-side">
        <div className="ld-brand">
          <FilmReelMark />
          <span>{BRAND}</span>
        </div>
        <nav className="ld-nav" aria-label="Menu belajar">
          <button type="button" className={pillar === 'board' ? 'is-active' : ''} onClick={() => setPillar('board')}>
            Overview & Board
          </button>
          <button type="button" className={pillar === 'review' ? 'is-active' : ''} onClick={() => setPillar('review')}>
            Review Queue
          </button>
          <button type="button" className={pillar === 'vault' ? 'is-active' : ''} onClick={() => setPillar('vault')}>
            Knowledge Vault
          </button>
          <button type="button" className={pillar === 'stats' ? 'is-active' : ''} onClick={() => setPillar('stats')}>
            Mastery & Retro
          </button>
        </nav>
        <label className="ld-archive">
          <input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} />
          Tampilkan Arsip
        </label>
        <div className="ld-side-email">{email}</div>
      </aside>

      <div className="ld-main">
        <header className="ld-head">
          <div>
            <h1>{title}</h1>
            <p className="hint">{subtitle}</p>
          </div>
          <div className="ld-head-right">
            <span className="tagline">{email}</span>
            <button
              type="button"
              className="cmd-trigger"
              onClick={openPalette}
              aria-label="Command Palette, Ctrl K"
              title="Command Palette (Ctrl K)"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
              <kbd>Ctrl K</kbd>
            </button>
            <button type="button" className="btn btn-ghost" onClick={onSignOut}>
              Keluar
            </button>
          </div>
        </header>

        {demo && <p className="ld-banner">Mode demo: database belum terpasang. Jalankan supabase/learning_os.sql di Supabase SQL Editor.</p>}
        {error && <p className="ld-banner">{error}</p>}
        {msg && <p className="ld-ok" role="status">{msg}</p>}
        {loading && (
          <div className="ld-skeleton" role="status" aria-label="Memuat materi">
            <span />
            <span />
            <span />
          </div>
        )}

        {pillar === 'board' && (
          <>
            <div className="ld-kpis">{kpiCards}</div>
            <div className="ld-toolbar">
              <label className="ld-field-inline">
                Kategori
                <select value={filter} onChange={(e) => setFilter(e.target.value)}>
                  <option value="All">Semua</option>
                  {CATEGORIES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
              <form className="ld-add" onSubmit={addItem}>
                <input
                  placeholder="Nama materi"
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  aria-label="Nama materi"
                />
                <select
                  value={form.category}
                  onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                  aria-label="Kategori"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
                <select
                  value={form.priority}
                  onChange={(e) => setForm((f) => ({ ...f, priority: Number(e.target.value) }))}
                  aria-label="Prioritas"
                >
                  <option value={1}>Prioritas tinggi</option>
                  <option value={2}>Normal</option>
                  <option value={3}>Rendah</option>
                </select>
                <input
                  type="date"
                  value={form.targetDate}
                  onChange={(e) => setForm((f) => ({ ...f, targetDate: e.target.value }))}
                  aria-label="Tenggat"
                />
                <button type="submit" className="btn">Tambah</button>
              </form>
            </div>

            <div className="ld-board">
              {COLUMNS.map(([key, label]) => (
                <section
                  className={`ld-col ld-col--${key}`}
                  key={key}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={(event) => {
                    event.preventDefault()
                    const id = event.dataTransfer.getData('text/plain')
                    const target = items.find((item) => item.id === id)
                    if (target) changeStatus(target, key)
                  }}
                >
                  <h2>
                    {label} <span className="ld-count">{byStatus(key).length}</span>
                  </h2>
                  {byStatus(key).length === 0 && (
                    <button
                      type="button"
                      className="ld-empty-action"
                      onClick={() => document.querySelector('.ld-add input')?.focus()}
                    >
                      + Tambah materi
                    </button>
                  )}
                  {byStatus(key).map(card)}
                </section>
              ))}
              {showArchived && (
                <section className="ld-col ld-col--archived">
                  <h2>Arsip</h2>
                  {visible.filter((i) => i.status === 'archived').length === 0 && (
                    <p className="ld-empty">Kosong.</p>
                  )}
                  {visible.filter((i) => i.status === 'archived').map(card)}
                </section>
              )}
            </div>
          </>
        )}

        {pillar === 'review' && (
          <>
            <div className="ld-toolbar">
              <label className="ld-field-inline">
                Kategori
                <select value={filter} onChange={(e) => setFilter(e.target.value)}>
                  <option value="All">Semua</option>
                  {CATEGORIES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
              <span className="hint">{due.length} kartu review hari ini</span>
            </div>

            {review && (
              <form className="ld-review" onSubmit={submitReview}>
                <h3>{review.title}</h3>
                <label className="ld-block">
                  Catatan Feynman
                  <textarea rows={4} value={feynman} onChange={(e) => setFeynman(e.target.value)} required />
                </label>
                <label className="ld-block">
                  Self-quiz (JSON)
                  <textarea rows={4} value={quiz} onChange={(e) => setQuiz(e.target.value)} placeholder='[["Apa itu RLS?","..."]]' />
                </label>
                <label className="ld-block">
                  Proof of work (wajib)
                  <input type="url" value={pow} onChange={(e) => setPow(e.target.value)} required />
                </label>
                <div className="ld-actions">
                  <button type="submit" className="btn">Simpan & Kuasai</button>
                  <button type="button" className="btn btn-ghost" onClick={() => setReview(null)}>
                    Batal
                  </button>
                </div>
              </form>
            )}

            <div className="ld-list">
              {due.length === 0 && <p className="ld-empty">Tidak ada review hari ini.</p>}
              {due.map((item) => (
                <div className="ld-row" key={item.id}>
                  <div>
                    <h3>{item.title}</h3>
                    <p className="hint">
                      {item.category} · review berikutnya {item.next_review_at}
                    </p>
                    <SnowReactionBar
                      value={reactions[item.id]}
                      onChange={(value) => setReactions((prev) => ({ ...prev, [item.id]: value }))}
                    />
                  </div>
                  <button type="button" className="btn btn-ghost" onClick={() => reviewAction(item, 'remember')}>
                    Ingat
                  </button>
                  <button type="button" className="linklike" onClick={() => reviewAction(item, 'reset')}>
                    Ulangi
                  </button>
                  <button type="button" className="btn" onClick={() => openReview(item)}>
                    Review
                  </button>
                </div>
              ))}
            </div>
          </>
        )}

        {pillar === 'vault' && (
          <>
            <form className={`ld-review ${vaultWide ? 'ld-review--wide' : ''}`} onSubmit={saveVault}>
              <SnowToolbar
                targetId="vault-solution"
                expanded={vaultWide}
                onToggle={() => setVaultWide((value) => !value)}
              />
              <h3>{vaultFormId ? 'Edit entri vault' : 'Vault baru'}</h3>
              <div className="ld-grid-2">
                <label className="ld-block">
                  Tipe
                  <select
                    value={vaultForm.entryType}
                    onChange={(e) => setVaultForm((f) => ({ ...f, entryType: e.target.value }))}
                  >
                    <option value="error_log">Error & debugging log</option>
                    <option value="code_snippet">Code snippet</option>
                    <option value="prompt_template">Prompt template</option>
                    <option value="resource">Resource</option>
                  </select>
                </label>
                <label className="ld-block">
                  Kategori
                  <select
                    value={vaultForm.category}
                    onChange={(e) => setVaultForm((f) => ({ ...f, category: e.target.value }))}
                  >
                    {CATEGORIES.map((category) => (
                      <option key={category}>{category}</option>
                    ))}
                  </select>
                </label>
              </div>
              <label className="ld-block">
                Judul
                <input
                  value={vaultForm.title}
                  onChange={(e) => setVaultForm((f) => ({ ...f, title: e.target.value }))}
                  required
                />
              </label>
              <label className="ld-block">
                Masalah/konteks
                <textarea
                  rows={2}
                  value={vaultForm.problem}
                  onChange={(e) => setVaultForm((f) => ({ ...f, problem: e.target.value }))}
                />
              </label>
              <label className="ld-block">
                Solusi/kode
                <textarea
                  id="vault-solution"
                  rows={4}
                  value={vaultForm.solution}
                  onChange={(e) => setVaultForm((f) => ({ ...f, solution: e.target.value }))}
                  required
                />
              </label>
              <label className="ld-block">
                Tags (pisah koma)
                <input
                  value={vaultForm.tags}
                  onChange={(e) => setVaultForm((f) => ({ ...f, tags: e.target.value }))}
                  placeholder="rls, supabase, index"
                />
              </label>
              <label className="ld-block">
                Materi terkait
                <select
                  value={vaultForm.itemId}
                  onChange={(e) => setVaultForm((f) => ({ ...f, itemId: e.target.value }))}
                >
                  <option value="">-- pilih --</option>
                  {items
                    .filter((item) => item.status !== 'archived')
                    .map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.title}
                      </option>
                    ))}
                </select>
              </label>
              <div className="ld-actions">
                {vaultFormId && (
                  <button type="button" className="btn btn-ghost" onClick={cancelVaultEdit}>
                    Batal
                  </button>
                )}
                <button type="submit" className="btn">
                  {vaultFormId ? 'Simpan perubahan' : 'Simpan vault'}
                </button>
              </div>
            </form>

                        <div className="ld-lab">
                          <h3>Project Lab</h3>
                          {projects.length === 0 && <p className="ld-empty">Belum ada proof of work.</p>}
                          {projects.map((item) => (
                            <div className="ld-row" key={item.id}>
                              <div>
                                <h3>{item.title}</h3>
                                <p className="hint">{item.category}</p>
                              </div>
                              <a className="btn btn-ghost" href={item.proof_of_work_url} target="_blank" rel="noreferrer">
                                Buka
                              </a>
                            </div>
                          ))}
                        </div>

                        <div className="ld-vault-grid">
              <div className="ld-list">
                <input
                  className="ld-search"
                  placeholder="Cari judul/tags"
                  value={vaultQuery}
                  onChange={(e) => setVaultQuery(e.target.value)}
                />
                {visibleVault.length === 0 && <p className="ld-empty">Belum ada entri.</p>}
                {visibleVault.map((entry) => (
                  <button type="button" className="ld-row" key={entry.id} onClick={() => setSelectedVault(entry)}>
                    <span>
                      <strong>{entry.title}</strong>
                      <span className="hint">
                        {' '}
                        {entry.entry_type} · {entry.category}
                      </span>
                    </span>
                    <span className="hint">{(entry.tags ?? []).join(', ')}</span>
                  </button>
                ))}
              </div>
              <div className="ld-preview">
                {selectedVault ? (
                  <>
                    <h3>{selectedVault.title}</h3>
                    <p className="hint">
                      {selectedVault.entry_type} · {selectedVault.category} ·{' '}
                      {(selectedVault.tags ?? []).join(', ') || 'tanpa tags'}
                    </p>
                    <p>{selectedVault.problem_or_context ?? '—'}</p>
                    <pre>{selectedVault.solution_or_code}</pre>
                    <div className="ld-actions">
                      <button type="button" className="btn btn-ghost" onClick={() => startEditVault(selectedVault)}>
                        Edit
                      </button>
                      <button type="button" className="linklike" onClick={() => removeVault(selectedVault)}>
                        Hapus
                      </button>
                    </div>
                  </>
                ) : (
                  <p className="ld-empty">Pilih entri untuk pratinjau.</p>
                )}
              </div>
            </div>
          </>
        )}

        {pillar === 'stats' && (
          <div className="ld-stats">
            {items.length === 0 && (
              <div className="ld-empty-state">
                <div>
                  <strong>Belum ada materi</strong>
                  <p>Mulai dengan menambahkan materi pertama di Board, lalu kekuatannya muncul di sini.</p>
                </div>
                <button type="button" className="btn" onClick={() => setPillar('board')}>
                  Tambah materi
                </button>
              </div>
            )}
            <div className="ld-kpis">{kpiCards}</div>
            <div className="ld-donut-wrap">{masteryDonut}</div>
            <div className="ld-stats-grid">
              <p><span>{stats.planned}</span>Planned</p>
              <p><span>{stats.in_progress}</span>Sedang</p>
              <p><span>{stats.completed}</span>Selesai</p>
              <p><span>{stats.mastered}</span>Dikuasai</p>
              <p><span>{stats.overdue}</span>Terlewat</p>
              <p><span>{stats.focus}</span>Menit fokus</p>
            </div>
            <table className="ld-matrix">
              <thead>
                <tr>
                  <th>Kategori</th>
                  <th>Planned</th>
                  <th>Progress</th>
                  <th>Selesai</th>
                  <th>Master</th>
                </tr>
              </thead>
              <tbody>
                {CATEGORIES.map((c) => (
                  <tr key={c}>
                    <td>{c}</td>
                    <td>{items.filter((i) => i.category === c && i.status === 'planned').length}</td>
                    <td>{items.filter((i) => i.category === c && i.status === 'in_progress').length}</td>
                    <td>{items.filter((i) => i.category === c && i.status === 'completed').length}</td>
                    <td>{items.filter((i) => i.category === c && i.status === 'mastered').length}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="ld-analytics">
              <div className="ld-heatmap-card">
                <h4>Aktivitas 14 hari</h4>
                <div className="ld-heatmap">
                  {last14.map((day) => (
                    <span
                      key={day.key}
                      className="ld-heat"
                      style={{ opacity: 0.18 + 0.82 * (day.minutes / maxDay) }}
                      title={`${day.key}: ${day.minutes} menit`}
                    />
                  ))}
                </div>
              </div>
              <div className="ld-cat-card">
                <h4>Per kategori</h4>
                {categoryTotals.map(({ category, total }) => {
                  const pct = activeTotal ? Math.round((total / activeTotal) * 100) : 0
                  return (
                    <div className="ld-cat-row" key={category}>
                      <span>{category}</span>
                      <div className="ld-bar">
                        <span style={{ width: `${pct}%` }} />
                      </div>
                      <strong>{total}</strong>
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="ld-levels">
              <h4>Level penguasaan</h4>
              <div className="ld-level-grid">
                {masteryLevels.map(({ level, count }) => (
                  <p key={level}>
                    <span>{count}</span>
                    {level}
                  </p>
                ))}
              </div>
            </div>

                        <div className="ld-export-row">
                          <div>
                            <h4>Backup data</h4>
                            <p>Unduh materi, vault, dan weekly retro sebagai JSON.</p>
                          </div>
                          <button type="button" className="btn" onClick={downloadBackup}>
                            Unduh JSON
                          </button>
                        </div>

                        <div className="ld-focus">
                          <h3>Deep Work Timer</h3>
              <p className="ld-timer">{fmtTime(left)}</p>
              <div className="ld-actions">
                <button type="button" className="btn" onClick={() => setRunning((value) => !value)}>
                  {running ? 'Pause' : 'Start'}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => {
                    setRunning(false)
                    setTimerMode('work')
                    setLeft(25 * 60)
                  }}
                >
                  Reset
                </button>
                <button type="button" className="btn btn-ghost" onClick={stopAndSave}>
                  Stop & simpan
                </button>
              </div>
              <div className="ld-grid-2">
                <label className="ld-block">
                  Mode
                  <select
                    value={timerMode}
                    onChange={(e) => {
                      setRunning(false)
                      setTimerMode(e.target.value)
                      setLeft(e.target.value === 'work' ? 25 * 60 : 5 * 60)
                    }}
                  >
                    <option value="work">Fokus 25 menit</option>
                    <option value="break">Istirahat 5 menit</option>
                  </select>
                </label>
                <label className="ld-block">
                  Catat ke materi
                  <select value={focusItem} onChange={(e) => setFocusItem(e.target.value)}>
                    <option value="">-- pilih --</option>
                    {items
                      .filter((item) => item.status !== 'archived')
                      .map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.title}
                        </option>
                      ))}
                  </select>
                </label>
              </div>
            </div>

            <form className="ld-review" onSubmit={saveRetro}>
              <h3>Weekly retro</h3>
              <label className="ld-block">
                Minggu mulai
                <input
                  type="date"
                  value={retroForm.weekStart}
                  onChange={(e) => setRetroForm((f) => ({ ...f, weekStart: e.target.value }))}
                  required
                />
              </label>
              <label className="ld-block">
                Wins
                <textarea
                  rows={2}
                  value={retroForm.wins}
                  onChange={(e) => setRetroForm((f) => ({ ...f, wins: e.target.value }))}
                  required
                />
              </label>
              <label className="ld-block">
                Blockers
                <textarea
                  rows={2}
                  value={retroForm.blockers}
                  onChange={(e) => setRetroForm((f) => ({ ...f, blockers: e.target.value }))}
                />
              </label>
              <label className="ld-block">
                Fokus minggu depan
                <textarea
                  rows={2}
                  value={retroForm.nextFocus}
                  onChange={(e) => setRetroForm((f) => ({ ...f, nextFocus: e.target.value }))}
                  required
                />
              </label>
              <div className="ld-actions">
                <button type="submit" className="btn">
                  Simpan retro
                </button>
              </div>
            </form>

            <div className="ld-list">
              {retros.length === 0 && <p className="ld-empty">Belum ada weekly retro.</p>}
              {retros.slice(0, 3).map((row) => (
                <div className="ld-row" key={row.id}>
                  <div>
                    <h3>{row.week_start_date}</h3>
                    <p className="hint">{row.wins_summary}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {paletteOpen && (
        <div className="cmd-palette" role="dialog" aria-label="Command palette">
          <button type="button" className="cmd-backdrop" onClick={closePalette} aria-label="Tutup command palette" />
          <div className="cmd-panel">
            <div className="cmd-search">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
              <input
                ref={paletteInput}
                value={paletteQuery}
                onChange={(event) => setPaletteQuery(event.target.value)}
                onKeyDown={onPaletteKeyDown}
                placeholder="Cari materi, vault, atau tab..."
                aria-label="Cari materi atau vault"
                aria-activedescendant={paletteResults[cmdIndex] ? `cmd-opt-${cmdIndex}` : undefined}
              />
              <kbd>Ctrl K</kbd>
            </div>
            <div className="cmd-list" role="listbox" aria-label="Hasil pencarian">
              {paletteResults.length === 0 && <p className="cmd-empty">Tidak ditemukan.</p>}
              {paletteResults.map((entry, index) => (
                <button
                  key={`${entry.kind}-${entry.id}`}
                  id={`cmd-opt-${index}`}
                  role="option"
                  aria-selected={index === cmdIndex}
                  className={index === cmdIndex ? 'is-active' : ''}
                  onMouseEnter={() => setCmdIndex(index)}
                  onClick={entry.run}
                >
                  <span>{entry.label}</span>
                  <small>{entry.hint}</small>
                </button>
              ))}
            </div>
            <div className="cmd-foot">
              <kbd>↑↓</kbd> pindah <kbd>Enter</kbd> buka <kbd>Esc</kbd> tutup
            </div>
          </div>
        </div>
      )}

      {variant === 'mobile' && (
        <nav className="ld-bottom" aria-label="Menu belajar mobile">
          <button type="button" className={pillar === 'board' ? 'is-active' : ''} onClick={() => setPillar('board')}>
            Board
          </button>
          <button type="button" className={pillar === 'review' ? 'is-active' : ''} onClick={() => setPillar('review')}>
            Review
          </button>
          <button type="button" className={pillar === 'vault' ? 'is-active' : ''} onClick={() => setPillar('vault')}>
            Vault
          </button>
          <button type="button" className={pillar === 'stats' ? 'is-active' : ''} onClick={() => setPillar('stats')}>
            Stats
          </button>
        </nav>
      )}

      {variant === 'mobile' && pillar === 'board' && (
        <button
          type="button"
          className="ld-fab"
          aria-label="Tambah materi"
          onClick={() => setFabOpen((v) => !v)}
        >
          +
        </button>
      )}

            {selectedItem && (
              <div className="ld-drawer" role="dialog" aria-label="Detail materi">
                <button
                  type="button"
                  className="ld-drawer-backdrop"
                  aria-label="Tutup detail"
                  onClick={() => setSelectedItem(null)}
                />
                <aside className="ld-drawer-panel">
                  <form className="ld-review" onSubmit={saveItem}>
                    <div className="ld-drawer-head">
                      <h3>{selectedItem.title}</h3>
                      <button type="button" className="btn btn-ghost" onClick={() => setSelectedItem(null)}>
                        Tutup
                      </button>
                    </div>
                    <label className="ld-block">
                      Catatan
                      <textarea
                        rows={4}
                        value={editForm.notes}
                        onChange={(e) => setEditForm((form) => ({ ...form, notes: e.target.value }))}
                      />
                    </label>
                    <label className="ld-block">
                      Referensi
                      <input
                        type="url"
                        value={editForm.resource_url}
                        onChange={(e) => setEditForm((form) => ({ ...form, resource_url: e.target.value }))}
                      />
                    </label>
                    <div className="ld-grid-2">
                      <label className="ld-block">
                        Tenggat
                        <input
                          type="date"
                          value={editForm.target_date}
                          onChange={(e) => setEditForm((form) => ({ ...form, target_date: e.target.value }))}
                        />
                      </label>
                      <label className="ld-block">
                        Mastery
                        <select
                          value={editForm.mastery_level}
                          onChange={(e) => setEditForm((form) => ({ ...form, mastery_level: e.target.value }))}
                        >
                          <option value="beginner">Beginner</option>
                          <option value="intermediate">Intermediate</option>
                          <option value="builder">Builder</option>
                          <option value="architect">Architect</option>
                        </select>
                      </label>
                    </div>
                    <div className="ld-actions">
                      <button type="submit" className="btn">
                        Simpan
                      </button>
                      <button type="button" className="btn btn-ghost" onClick={() => setSelectedItem(null)}>
                        Batal
                      </button>
                      <button type="button" className="linklike" onClick={() => removeItem(selectedItem)}>
                        Hapus permanen
                      </button>
                    </div>
                  </form>
                </aside>
              </div>
            )}

            {variant === 'mobile' && fabOpen && (
                    <form className="ld-review ld-add-mobile" onSubmit={addItem}>
          <input
            placeholder="Nama materi"
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            required
          />
          <select
            value={form.category}
            onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
          >
            {CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <select
            value={form.priority}
            onChange={(e) => setForm((f) => ({ ...f, priority: Number(e.target.value) }))}
          >
            <option value={1}>Prioritas tinggi</option>
            <option value={2}>Normal</option>
            <option value={3}>Rendah</option>
          </select>
          <input
            type="date"
            value={form.targetDate}
            onChange={(e) => setForm((f) => ({ ...f, targetDate: e.target.value }))}
          />
          <button type="submit" className="btn">Tambah</button>
        </form>
      )}
    </div>
  )
}