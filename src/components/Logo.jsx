export default function Logo({ color = 'default' }) {
  const isDefault = color === 'default'
  return (
    <div className="logo" aria-label="Grupo Sobrenatural">
      <img
        src="/logo-sobrenatural.png"
        alt="Grupo Sobrenatural"
        className="logo-img"
        style={{
          filter: !isDefault ? 'brightness(0) invert(1)' : 'none',
        }}
      />
    </div>
  )
}
