import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import { Check, ChevronDown } from 'lucide-react'

export type DropdownOption<T extends string> = {
  value: T
  label: string
  icon?: ReactNode
  // Small text on the right, e.g. a count.
  meta?: string
}

type DropdownProps<T extends string> = {
  label: string
  value: T
  options: DropdownOption<T>[]
  onChange: (value: T) => void
  // Optional small heading shown at the top of the open list.
  heading?: string
}

// A styled replacement for <select>. Works with mouse and keyboard:
// arrows move, Enter/Space picks, Escape or clicking outside closes.
export function Dropdown<T extends string>({
  label,
  value,
  options,
  onChange,
  heading,
}: DropdownProps<T>) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const root = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const listId = useId()

  const selectedIndex = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  )
  const selected = options[selectedIndex]

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    list.current?.focus()
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open])

  const openList = () => {
    setActive(selectedIndex)
    setOpen(true)
  }

  const choose = (index: number) => {
    onChange(options[index].value)
    setOpen(false)
    button.current?.focus()
  }

  const onListKey = (event: KeyboardEvent) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActive((index) => (index + 1) % options.length)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActive((index) => (index - 1 + options.length) % options.length)
    } else if (event.key === 'Home') {
      event.preventDefault()
      setActive(0)
    } else if (event.key === 'End') {
      event.preventDefault()
      setActive(options.length - 1)
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      choose(active)
    } else if (event.key === 'Escape' || event.key === 'Tab') {
      setOpen(false)
      if (event.key === 'Escape') button.current?.focus()
    }
  }

  return (
    <div className={open ? 'dropdown open' : 'dropdown'} ref={root}>
      <button
        aria-controls={listId}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={`${label}: ${selected.label}`}
        className="dropdown-button"
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault()
            openList()
          }
        }}
        ref={button}
        type="button"
      >
        {selected.icon && <span className="dropdown-icon">{selected.icon}</span>}
        <span className="dropdown-value">{selected.label}</span>
        <ChevronDown className="dropdown-chevron" size={16} />
      </button>

      {open && (
        <div className="dropdown-panel">
          {heading && <p className="dropdown-heading">{heading}</p>}
          <ul
            aria-activedescendant={`${listId}-${active}`}
            aria-label={label}
            id={listId}
            onKeyDown={onListKey}
            ref={list}
            role="listbox"
            tabIndex={-1}
          >
            {options.map((option, index) => {
              const isSelected = option.value === value
              return (
                <li
                  aria-selected={isSelected}
                  className={[
                    'dropdown-option',
                    isSelected && 'selected',
                    index === active && 'active',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  id={`${listId}-${index}`}
                  key={option.value}
                  onClick={() => choose(index)}
                  onMouseEnter={() => setActive(index)}
                  role="option"
                >
                  {option.icon && <span className="dropdown-icon">{option.icon}</span>}
                  <span className="dropdown-option-label">{option.label}</span>
                  {option.meta && <span className="dropdown-meta">{option.meta}</span>}
                  <span className="dropdown-check">
                    {isSelected && <Check size={15} strokeWidth={2.4} />}
                  </span>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </div>
  )
}
