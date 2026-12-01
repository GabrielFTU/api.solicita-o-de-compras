import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import styles from './Select.module.css'

export default function Select({
  value,
  onChange,
  options,
  placeholder = 'Escolha uma opção',
  id,
  ariaLabel,
  ariaLabelledby,
  invalid = false,
  className = '',
  triggerClassName = '',
  renderValue,
  align = 'start',
}) {
  const autoId = useId()
  const baseId = id ?? `sel-${autoId}`
  const listId = `${baseId}-lista`
  const btnRef = useRef(null)
  const listRef = useRef(null)
  const wrapRef = useRef(null)
  const typeRef = useRef({ text: '', t: 0 })
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [dropUp, setDropUp] = useState(false)

  const selectedIndex = options.findIndex(o => o.value === value)
  const selected = options[selectedIndex]

  function abrir() {
    const r = btnRef.current.getBoundingClientRect()
    setDropUp(window.innerHeight - r.bottom < 280 && r.top > 280)
    setActive(selectedIndex >= 0 ? selectedIndex : 0)
    setOpen(true)
  }

  function fechar(devolverFoco = true) {
    setOpen(false)
    if (devolverFoco) btnRef.current?.focus()
  }

  function escolher(i) {
    onChange(options[i].value)
    fechar()
  }

  useLayoutEffect(() => {
    if (open) listRef.current?.focus()
  }, [open])

  useEffect(() => {
    if (!open) return
    listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [open, active])

  useEffect(() => {
    if (!open) return
    function onDown(e) {
      if (!wrapRef.current?.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open])

  function procurarPorTexto(ch, agora) {
    const t = typeRef.current
    t.text = agora - t.t > 700 ? ch : t.text + ch
    t.t = agora
    const q = t.text.toLowerCase()
    const i = options.findIndex(o => String(o.label).toLowerCase().startsWith(q))
    return i
  }

  function onTriggerKey(e) {
    if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
      e.preventDefault()
      abrir()
    } else if (e.key.length === 1 && /\S/.test(e.key)) {
      const i = procurarPorTexto(e.key, e.timeStamp)
      if (i >= 0) onChange(options[i].value)
    }
  }

  function onListKey(e) {
    const ultimo = options.length - 1
    switch (e.key) {
      case 'ArrowDown': e.preventDefault(); setActive(a => Math.min(a + 1, ultimo)); break
      case 'ArrowUp':   e.preventDefault(); setActive(a => Math.max(a - 1, 0)); break
      case 'Home':      e.preventDefault(); setActive(0); break
      case 'End':       e.preventDefault(); setActive(ultimo); break
      case 'Enter':
      case ' ':         e.preventDefault(); e.stopPropagation(); escolher(active); break
      case 'Escape':    e.preventDefault(); e.stopPropagation(); fechar(); break
      case 'Tab':       fechar(); break
      default:
        if (e.key.length === 1 && /\S/.test(e.key)) {
          const i = procurarPorTexto(e.key, e.timeStamp)
          if (i >= 0) setActive(i)
        }
    }
  }

  return (
    <div ref={wrapRef} className={`${styles.wrap} ${className}`}>
      <button
        ref={btnRef}
        id={baseId}
        type="button"
        className={`${styles.trigger} ${invalid ? styles.invalid : ''} ${open ? styles.triggerOpen : ''} ${triggerClassName}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledby ? `${ariaLabelledby} ${baseId}` : undefined}
        aria-invalid={invalid || undefined}
        onClick={() => (open ? fechar() : abrir())}
        onKeyDown={onTriggerKey}
      >
        <span className={selected ? styles.value : styles.placeholder}>
          {selected ? (renderValue ? renderValue(selected) : selected.label) : placeholder}
        </span>
        <svg className={styles.chevron} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <polyline points="6 9 12 15 18 9"/>
        </svg>
      </button>

      {open && (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          tabIndex={-1}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledby}
          aria-activedescendant={`${baseId}-op-${active}`}
          className={`${styles.list} ${dropUp ? styles.listUp : ''} ${align === 'end' ? styles.listEnd : ''}`}
          onKeyDown={onListKey}
        >
          {options.map((o, i) => (
            <li
              key={o.value}
              id={`${baseId}-op-${i}`}
              data-index={i}
              role="option"
              aria-selected={o.value === value}
              className={`${styles.option} ${i === active ? styles.optionActive : ''} ${o.value === value ? styles.optionSelected : ''}`}
              onMouseEnter={() => setActive(i)}
              onMouseDown={e => e.preventDefault()}
              onClick={() => escolher(i)}
            >
              <span className={styles.optionLabel}>{o.label}</span>
              {o.hint && <span className={styles.optionHint}>{o.hint}</span>}
              {o.value === value && (
                <svg className={styles.check} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polyline points="20 6 9 17 4 12"/>
                </svg>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
