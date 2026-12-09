import './FicheChamp.css'

function FicheChamp({
  label,
  value,
  onChange,
  type = 'text',
  maxLength,
  onLimitReached,
}) {
  const id = `fiche-${label.toLowerCase().replace(/\s+/g, '-')}`

  return (
    <div className="fiche-champ">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type={type}
        value={value ?? ''}
        onChange={(event) => {
          const nextValue = event.target.value
          if (maxLength && nextValue.length > maxLength) {
            onLimitReached?.(event.currentTarget)
          }
          onChange(maxLength ? nextValue.slice(0, maxLength) : nextValue)
        }}
      />
    </div>
  )
}

export default FicheChamp
