import { useState } from 'react'
import { Activity, Braces, Cloud, Code2, Command, Layers3, TerminalSquare } from 'lucide-react'
import ApiExplorer from './developer-tools/components/ApiExplorer'
import CodePlayground from './developer-tools/components/CodePlayground'
import EndpointMonitor from './developer-tools/components/EndpointMonitor'
import HostingGuide from './developer-tools/components/HostingGuide'
import SnippetLibrary from './developer-tools/components/SnippetLibrary'
import type { ToolTab } from './developer-tools/types'
import './developer-tools/developer-tools.css'

const navigation: { id: ToolTab; label: string; description: string; icon: typeof Code2 }[] = [
  { id: 'api', label: 'API Explorer', description: 'Construire et envoyer des requêtes HTTP', icon: Command },
  { id: 'playground', label: 'Code Playground', description: 'Prototyper HTML, CSS et JavaScript', icon: Braces },
  { id: 'snippets', label: 'Bibliothèque de code', description: 'Organiser les extraits utiles', icon: Layers3 },
  { id: 'monitor', label: 'Endpoint Monitor', description: 'Tester des endpoints manuellement', icon: Activity },
  { id: 'hosting', label: 'Hébergement', description: 'Préparer un déploiement', icon: Cloud },
]

const descriptions: Record<ToolTab, string> = {
  api: 'Teste des endpoints, configure tes en-têtes et inspecte les réponses HTTP.',
  playground: 'Écris du code web et visualise le résultat dans un environnement isolé.',
  snippets: 'Centralise les morceaux de code que tu réutilises dans tes projets.',
  monitor: 'Lance des contrôles ponctuels et consulte les derniers résultats.',
  hosting: 'Comprends les options d’hébergement et le cycle de livraison.',
}

export default function DeveloperTools() {
  const [activeTab, setActiveTab] = useState<ToolTab>('api')
  const activeItem = navigation.find(item => item.id === activeTab) ?? navigation[0]
  const ActiveIcon = activeItem.icon

  return <section className="dev-workbench">
    <header className="dw-hero">
      <div className="dw-hero-copy"><span className="dw-kicker"><TerminalSquare size={14}/> ESPACE DE TRAVAIL</span><h1>Developer <span>Workbench</span></h1><p>Un environnement organisé pour explorer des APIs, prototyper, conserver ton code et préparer tes déploiements.</p></div>
      <div className="dw-hero-mark" aria-hidden="true"><Code2 size={48}/><span>DEV / 01</span></div>
    </header>
    <div className="dw-workspace">
      <nav className="dw-sidebar" aria-label="Outils développeurs">
        <span className="dw-sidebar-label">WORKSPACE</span>
        {navigation.map(item => { const Icon = item.icon; return <button key={item.id} className={activeTab === item.id ? 'dw-nav-item active' : 'dw-nav-item'} onClick={() => setActiveTab(item.id)} aria-current={activeTab === item.id ? 'page' : undefined}><Icon size={17}/><span><strong>{item.label}</strong><small>{item.description}</small></span></button> })}
        <div className="dw-sidebar-foot"><span className="dw-live-label"><i/> Outils prêts</span><small>DEV CONNECT · WORKBENCH</small></div>
      </nav>
      <main className="dw-main">
        <div className="dw-page-heading"><div><div className="dw-breadcrumb">Developer Tools <span>/</span> {activeItem.label}</div><h2><ActiveIcon size={21}/>{activeItem.label}</h2><p>{descriptions[activeTab]}</p></div><span className="dw-page-index">0{navigation.findIndex(item => item.id === activeTab) + 1} <i>/</i> 05</span></div>
        {activeTab === 'api' && <ApiExplorer/>}
        {activeTab === 'playground' && <CodePlayground/>}
        {activeTab === 'snippets' && <SnippetLibrary/>}
        {activeTab === 'monitor' && <EndpointMonitor/>}
        {activeTab === 'hosting' && <HostingGuide/>}
      </main>
    </div>
  </section>
}
