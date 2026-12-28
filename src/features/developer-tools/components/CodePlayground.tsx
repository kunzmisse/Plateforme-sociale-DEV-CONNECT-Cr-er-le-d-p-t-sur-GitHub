import { useMemo, useState } from 'react'
import { Code2, Play, RotateCcw, ShieldCheck } from 'lucide-react'

const initialHtml = '<main class="card">\n  <span class="eyebrow">DEV CONNECT PLAYGROUND</span>\n  <h1>Construis quelque chose.</h1>\n  <p>Modifie le code, puis lance l’aperçu.</p>\n  <button id="demo-button">Tester l’interaction</button>\n  <p id="output" aria-live="polite">En attente…</p>\n</main>'
const initialCss = 'body { margin: 0; padding: 28px; font-family: system-ui, sans-serif; color: #172033; background: #f5f7fb; }\n.card { max-width: 520px; padding: 28px; border: 1px solid #e4e9f1; border-radius: 18px; background: white; }\n.eyebrow { color: #64748b; font-size: 11px; letter-spacing: .12em; }\nh1 { margin: 12px 0; font-size: 28px; }\nbutton { padding: 10px 14px; border: 0; border-radius: 9px; color: white; background: #f07836; cursor: pointer; }'
const initialJs = "document.querySelector('#demo-button')?.addEventListener('click', () => {\n  document.querySelector('#output').textContent = 'Tout fonctionne !'\n})"

export default function CodePlayground() {
  const [html, setHtml] = useState(initialHtml)
  const [css, setCss] = useState(initialCss)
  const [js, setJs] = useState(initialJs)
  const [runKey, setRunKey] = useState(0)
  const [activeEditor, setActiveEditor] = useState<'html' | 'css' | 'js'>('html')
  const documentSource = useMemo(() => {
    const safeScript = js.replace(/<\/script/gi, '<\\/script')
    return '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>' + css.replace(/<\/style/gi, '<\\/style') + '</style></head><body>' + html.replace(/<script[\s\S]*?<\/script>/gi, '') + '<script>try{' + safeScript + '}catch(error){document.body.insertAdjacentHTML("beforeend","<pre></pre>");document.querySelector("pre").textContent=String(error)}</script></body></html>'
  }, [html, css, js])
  const activeValue = activeEditor === 'html' ? html : activeEditor === 'css' ? css : js

  function updateValue(value: string) {
    if (activeEditor === 'html') setHtml(value)
    else if (activeEditor === 'css') setCss(value)
    else setJs(value)
  }

  function reset() { setHtml(initialHtml); setCss(initialCss); setJs(initialJs); setRunKey(0) }

  return <div className="dw-panel dw-playground">
    <div className="dw-panel-title"><div><span className="dw-kicker">ENVIRONNEMENT LOCAL</span><h2>Code Playground</h2><p>Un espace rapide pour prototyper une interface web.</p></div><div className="dw-playground-actions"><button className="dw-button dw-button-quiet" onClick={reset}><RotateCcw size={14}/> Réinitialiser</button><button className="dw-button dw-button-primary" onClick={() => setRunKey(value => value + 1)}><Play size={15}/> Exécuter</button></div></div>
    <div className="dw-playground-grid">
      <section className="dw-editor">
        <div className="dw-editor-tabs" role="tablist" aria-label="Langage à éditer">
          {(['html', 'css', 'js'] as const).map(tab => <button key={tab} role="tab" aria-selected={activeEditor === tab} className={activeEditor === tab ? 'active' : ''} onClick={() => setActiveEditor(tab)}>{tab.toUpperCase()}</button>)}
        </div>
        <textarea className="dw-playground-input" aria-label={'Éditeur ' + activeEditor.toUpperCase()} value={activeValue} onChange={event => updateValue(event.target.value)} spellCheck={false} autoCapitalize="off" autoCorrect="off"/>
        <div className="dw-editor-footer"><Code2 size={13}/> {activeEditor.toUpperCase()} · Éditeur de démonstration</div>
      </section>
      <section className="dw-preview">
        <div className="dw-preview-toolbar"><strong>Aperçu</strong><span><i/> Isolé</span></div>
        {runKey > 0 ? <iframe key={runKey} title="Aperçu du code exécuté" sandbox="allow-scripts" srcDoc={documentSource}/> : <div className="dw-preview-placeholder"><ShieldCheck size={24}/><strong>Ton aperçu apparaîtra ici</strong><span>Exécute le code pour voir le résultat.</span></div>}
      </section>
    </div>
    <p className="dw-security-note"><ShieldCheck size={14}/> L’aperçu tourne dans une iframe isolée sans accès au stockage ni à l’application DevConnect. N’exécute que du code que tu comprends.</p>
  </div>
}
