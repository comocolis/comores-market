'use client'

import { Children, isValidElement, useEffect, useId, useRef, useState, type ReactNode, type SelectHTMLAttributes } from 'react'
import { Check, ChevronDown, X, Search, Car, House, Shirt, Smartphone, Sofa, Gamepad2, Utensils, Wrench, Sparkles, Briefcase, type LucideIcon } from 'lucide-react'
import styles from './Select.module.css'
import { fieldBorder, fieldLabelClasses, fieldShellClasses } from './fieldStyles'

export interface UiSelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string
  error?: string
  startAdornment?: ReactNode
  wrapperClassName?: string
}

type Option = { value: string; label: ReactNode; disabled: boolean }
const categoryIcons: Record<string, LucideIcon> = {
  'Véhicules': Car, 'Immobilier': House, 'Mode': Shirt, 'Tech': Smartphone, 'Maison': Sofa,
  'Loisirs': Gamepad2, 'Alimentation': Utensils, 'Services': Wrench, 'Beauté': Sparkles, 'Emploi': Briefcase,
}
function normalizeText(value: ReactNode): string {
  return Children.toArray(value).map(part => typeof part === 'string' || typeof part === 'number' ? String(part) : '').join(' ')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
}

export function UiSelect({ label, error, id, startAdornment, wrapperClassName = '', className = '', disabled, children, value, defaultValue, onChange, onInvalid, ...props }: UiSelectProps) {
  const generatedId = useId()
  const selectId = id ?? props.name ?? generatedId
  const nativeRef = useRef<HTMLSelectElement>(null)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [internalValue, setInternalValue] = useState(String(defaultValue ?? ''))
  const selected = String(value ?? internalValue)
  const options: Option[] = Children.toArray(children).flatMap(child => {
    if (!isValidElement<{ value?: string | number; disabled?: boolean; children?: ReactNode }>(child) || child.type !== 'option') return []
    const text = child.props.children
    return [{ value: String(child.props.value ?? text ?? ''), label: text, disabled: Boolean(child.props.disabled) }]
  })
  const current = options.find(option => option.value === selected) ?? options[0]
  const searchable = options.length >= 8
  const filteredOptions = options.filter(option => !query || normalizeText(option.label).includes(normalizeText(query)))

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) {
      dialog.showModal()
      const selectedButton = dialog.querySelector<HTMLButtonElement>('[aria-selected="true"]:not(:disabled)')
      selectedButton?.focus({ preventScroll: true })
      selectedButton?.scrollIntoView({ block: 'nearest' })
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = previous }
  }, [open])

  function choose(next: string) {
    const native = nativeRef.current
    if (!native) return
    if (next !== selected) {
      native.value = next
      native.dispatchEvent(new Event('change', { bubbles: true }))
    }
    setOpen(false)
  }

  return (
    <div className={`block w-full ${wrapperClassName}`.trim()}>
      {label && <label htmlFor={selectId} className={fieldLabelClasses}>{label}</label>}
      <div className={`${fieldShellClasses} relative ${fieldBorder(error, disabled)}`}>
        {startAdornment && <span className="flex shrink-0 items-center text-gray-500 dark:text-slate-400">{startAdornment}</span>}
        <button ref={triggerRef} id={selectId} type="button" disabled={disabled}
          aria-label={props['aria-label'] ?? label} aria-haspopup="dialog" aria-expanded={open}
          onClick={() => setOpen(true)}
          className={`flex min-w-0 flex-1 items-center justify-between gap-2 py-3 text-left text-base font-medium text-gray-900 outline-none dark:text-slate-100 disabled:opacity-60 ${className}`.trim()}>
          <span className="truncate">{current?.label ?? 'Choisir...'}</span>
          <ChevronDown size={18} aria-hidden="true" className="shrink-0 text-gray-500 dark:text-slate-400" />
        </button>
        <select ref={nativeRef} id={`${selectId}-native`} value={value} defaultValue={defaultValue}
          disabled={disabled} tabIndex={-1} aria-hidden="true" className="sr-only"
          onChange={event => {
            if (value === undefined) setInternalValue(event.target.value)
            onChange?.(event)
          }}
          onInvalid={event => { event.preventDefault(); setOpen(true); onInvalid?.(event) }} {...props}>
          {children}
        </select>
      </div>
      {error && <span role="alert" className="mt-1 block text-xs font-bold text-red-600 dark:text-red-400">{error}</span>}
      <dialog ref={dialogRef} aria-labelledby={`${selectId}-heading`}
        onClose={() => { setOpen(false); setQuery(''); triggerRef.current?.focus({ preventScroll: true }) }}
        onClick={event => { if (event.target === event.currentTarget) setOpen(false) }}
        className={styles.dialog + " fixed inset-x-0 bottom-0 top-auto mx-auto mb-0 max-h-[85dvh] w-full max-w-[500px] overflow-hidden rounded-t-3xl border-0 bg-white p-0 text-gray-900 shadow-2xl backdrop:bg-slate-950/50 dark:bg-slate-900 dark:text-slate-100 sm:inset-0 sm:my-auto sm:max-w-sm sm:rounded-3xl"}>
        <div className="flex max-h-[85dvh] flex-col">
          <div className="flex items-center justify-between gap-3 border-b border-gray-100 px-5 py-3 dark:border-slate-700">
            <h2 id={`${selectId}-heading`} className="text-lg font-extrabold">{label ?? props['aria-label'] ?? 'Sélectionner'}</h2>
            <button type="button" aria-label="Fermer" onClick={() => setOpen(false)}
              className="flex h-11 w-11 items-center justify-center rounded-full bg-gray-100 dark:bg-slate-800 active:scale-95 transition-transform"><X size={20} /></button>
          </div>
          {searchable && <div className="px-5 pt-3">
            <div className="flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-3 dark:border-slate-700 dark:bg-slate-800">
              <Search size={18} aria-hidden="true" className="shrink-0 text-gray-500" />
              <input type="search" value={query} onChange={event => setQuery(event.target.value)} aria-label="Rechercher une option"
                placeholder="Rechercher..." className="min-w-0 flex-1 bg-transparent py-2.5 text-base outline-none" />
            </div>
          </div>}
          <div role="listbox" aria-label={label ?? props['aria-label'] ?? 'Options'}
            onKeyDown={event => {
              if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return
              event.preventDefault()
              const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'))
              if (!buttons.length) return
              const index = buttons.indexOf(document.activeElement as HTMLButtonElement)
              const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 :
                (index + (event.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length
              buttons[next]?.focus()
            }}
            className="overflow-y-auto overscroll-contain px-3 pb-[max(1rem,env(safe-area-inset-bottom))] pt-2">
            {filteredOptions.length === 0 && <p className="px-3 py-5 text-sm text-gray-500 dark:text-slate-400">Aucun résultat</p>}
            {filteredOptions.map((option, index) => (
              <button key={`${option.value}-${index}`} type="button" role="option" aria-selected={option.value === selected}
                disabled={option.disabled} onClick={() => choose(option.value)}
                className={`mb-1 flex min-h-11 w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-base font-medium transition-transform active:scale-95 disabled:opacity-50 ${option.value === selected ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' : 'hover:bg-gray-50 dark:hover:bg-slate-800'}`}>
                <span className="flex min-w-0 items-center gap-3">
                  {typeof option.label === 'string' && categoryIcons[option.label] && (() => {
                    const Icon = categoryIcons[option.label]
                    return <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"><Icon size={19} aria-hidden="true" /></span>
                  })()}
                  {option.label}
                </span>{option.value === selected && <Check size={19} aria-hidden="true" className="shrink-0" />}
              </button>
            ))}
          </div>
        </div>
      </dialog>
    </div>
  )
}
