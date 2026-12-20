export const icon = (path) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {path}
  </svg>
)

export const ICONS = {
  layers: icon(<><path d="M12 3 3 8l9 5 9-5-9-5Z" /><path d="m3 12 9 5 9-5" /></>),
  bolt: icon(<path d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z" />),
  clock: icon(<><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>),
  trophy: icon(<><path d="M8 4h8v6a4 4 0 0 1-8 0V4Z" /><path d="M8 6H4v2a4 4 0 0 0 4 4M16 6h4v2a4 4 0 0 1-4 4" /></>),
}

export const formatTextarea = (id, before, after = '', list = false) => {
  const el = document.getElementById(id)
  if (!el) return
  const start = el.selectionStart ?? el.value.length
  const end = el.selectionEnd ?? start
  let from = start
  let to = end
  if (start === end && !list) {
    const left = el.value.slice(0, start)
    const right = el.value.slice(start)
    const wordBefore = left.match(/([\w-]+)$/)
    const wordAfter = right.match(/^([\w-]+)/)
    if (wordBefore || wordAfter) {
      from = wordBefore ? start - wordBefore[0].length : start
      to = wordAfter ? start + wordAfter[0].length : end
    }
  }
  const selected = el.value.slice(from, to)
  const text = list ? `- ${selected.replace(/\n/g, '\n- ')}` : before + selected + after
  el.value = el.value.slice(0, from) + text + el.value.slice(to)
  el.dispatchEvent(new Event('input', { bubbles: true }))
  const caret = from + before.length
  el.selectionStart = el.selectionEnd = caret
  el.focus()
}