import { useEffect, useRef } from 'react'
import './FicheChamp.css'

function ajusterHauteur(textarea) {
  textarea.style.height = 'auto'
  textarea.style.height =
    `${textarea.scrollHeight + textarea.offsetHeight - textarea.clientHeight}px`
}

function FicheChamp({
  label,
  value,
  onChange,
  type = 'text',
  maxLength,
  onLimitReached,
  multiline = false,
  large = false,
  inputRef,
}) {
  const id = `fiche-${label.toLowerCase().replace(/\s+/g, '-')}`

  const textareaRef = useRef(null)

  useEffect(() => {
    if (textareaRef.current) {
      ajusterHauteur(textareaRef.current)
    }
  }, [value])

  useEffect(() => {
    const textarea = textareaRef.current
    if (!textarea) return

    if (typeof ResizeObserver === 'undefined') {
      const ajuster = () => ajusterHauteur(textarea)
      window.addEventListener('resize', ajuster)
      return () => window.removeEventListener('resize', ajuster)
    }

    let largeur
    const observer = new ResizeObserver(([entree]) => {
      if (entree.contentRect.width === largeur) return
      largeur = entree.contentRect.width
      ajusterHauteur(textarea)
    })
    observer.observe(textarea)
    return () => observer.disconnect()
  }, [])

  const handleChange = (event) => {
    const nextValue = event.target.value

    if (maxLength && nextValue.length > maxLength) {
      onLimitReached?.(event.currentTarget)
    }

    onChange(maxLength ? nextValue.slice(0, maxLength) : nextValue)
  }

  return (
    <div className={`fiche-champ ${multiline ? 'fiche-champ--multiline' : ''} ${large ? 'fiche-champ--large' : ''}`}>
      <label htmlFor={id}>{label}</label>

      {multiline ? (
        <textarea
          ref={textareaRef}
          id={id}
          rows={1}
          placeholder="À renseigner"
          value={value ?? ''}
          onChange={handleChange}
        />
      ) : (
        <input
          ref={inputRef}
          id={id}
          type={type}
          placeholder={type === 'date' ? undefined : 'À renseigner'}
          value={value ?? ''}
          onChange={handleChange}
        />
      )}
    </div>
  )
}

export default FicheChamp
