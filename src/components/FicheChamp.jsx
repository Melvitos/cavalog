import './FicheChamp.css'
import { useRef, useEffect } from 'react'

function FicheChamp({
  label,
  value,
  onChange,
  type = 'text',
  maxLength,
  onLimitReached,
  multiline = false,
}) {
  const id = `fiche-${label.toLowerCase().replace(/\s+/g, '-')}`

  const textareaRef = useRef(null)

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
      textareaRef.current.style.height =
        `${textareaRef.current.scrollHeight + 1}px`
    }
  }, [value])

  const handleChange = (event) => {
    const nextValue = event.target.value

    if (maxLength && nextValue.length > maxLength) {
      onLimitReached?.(event.currentTarget)
    }

    onChange(maxLength ? nextValue.slice(0, maxLength) : nextValue)
  }

  return (
    <div className={`fiche-champ ${multiline ? 'fiche-champ--multiline' : ''}`}>
      <label htmlFor={id}>{label}</label>

      {multiline ? (
        <textarea
          ref={textareaRef}
          id={id}
          rows={1}
          value={value ?? ''}
          onChange={handleChange}
        />
      ) : (
        <input
          id={id}
          type={type}
          value={value ?? ''}
          onChange={handleChange}
        />
      )}
    </div>
  )



}

export default FicheChamp
