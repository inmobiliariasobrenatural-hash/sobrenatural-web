// ─────────────────────────────────────────────────────────────────────────────
// Renderiza el contenido Markdown básico de los blogs a elementos React.
// Soporta: ## H2, ### H3, - listas, ✅ / 🚩 ítems, **negrita**, *cursiva*,
// [texto](url) enlaces y [youtube:ID] videos. Se usa tanto en la página pública
// del blog como en la vista previa del editor del admin (mismo resultado visual).
// ─────────────────────────────────────────────────────────────────────────────

// Parser en línea: negrita, cursiva y enlaces dentro de una misma línea.
function renderInline(text) {
  const out = []
  const regex = /(\*\*[^*]+\*\*|\*[^*\s][^*]*\*|\[[^\]]+\]\([^)]+\))/
  let rest = String(text)
  let key = 0
  while (rest.length) {
    const m = rest.match(regex)
    if (!m) { out.push(rest); break }
    if (m.index > 0) out.push(rest.slice(0, m.index))
    const t = m[0]
    if (t.startsWith('**')) {
      out.push(<strong key={key++}>{t.slice(2, -2)}</strong>)
    } else if (t.startsWith('[')) {
      const lm = t.match(/\[([^\]]+)\]\(([^)]+)\)/)
      out.push(<a key={key++} href={lm[2]} target="_blank" rel="noopener noreferrer">{lm[1]}</a>)
    } else {
      out.push(<em key={key++}>{t.slice(1, -1)}</em>)
    }
    rest = rest.slice(m.index + t.length)
  }
  return out
}

export function renderContent(content) {
  if (!content) return null
  return String(content).split('\n').map((line, i) => {
    if (line.startsWith('## '))  return <h2 key={i} className="blog-h2">{renderInline(line.slice(3))}</h2>
    if (line.startsWith('### ')) return <h3 key={i} className="blog-h3">{renderInline(line.slice(4))}</h3>
    if (line.startsWith('- '))   return <li key={i} className="blog-li">{renderInline(line.slice(2))}</li>
    if (line.startsWith('✅ '))  return <li key={i} className="check-item">{renderInline(line.slice(2))}</li>
    if (line.startsWith('🚩 '))  return <li key={i} className="flag-item">{renderInline(line.slice(2))}</li>
    if (line.startsWith('[youtube:')) {
      const vid = line.replace('[youtube:', '').replace(']', '').trim()
      return (
        <div key={i} className="blog-video-wrap">
          <iframe src={`https://www.youtube.com/embed/${vid}`} frameBorder="0" allowFullScreen title="Video" />
        </div>
      )
    }
    if (line.trim() === '') return <br key={i} />
    return <p key={i}>{renderInline(line)}</p>
  })
}
