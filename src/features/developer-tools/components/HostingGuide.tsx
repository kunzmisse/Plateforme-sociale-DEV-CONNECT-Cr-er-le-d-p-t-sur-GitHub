import { ArrowUpRight, Cloud, GitBranch, ShieldCheck } from 'lucide-react'

const providers = [
  { name: 'Vercel', category: 'Applications front-end', description: 'Déploiements liés à Git, previews par branche et distribution globale.', href: 'https://vercel.com/docs', label: 'Lire la documentation', recommended: true },
  { name: 'Netlify', category: 'Sites et applications web', description: 'Builds automatisés, previews de pull requests et fonctions serverless.', href: 'https://docs.netlify.com/', label: 'Lire la documentation', recommended: false },
  { name: 'GitHub Pages', category: 'Sites statiques', description: 'Publication de documentation et de sites statiques depuis un dépôt.', href: 'https://docs.github.com/pages', label: 'Lire la documentation', recommended: false },
]

export default function HostingGuide() {
  return <div className="dw-hosting">
    <section className="dw-panel dw-hosting-intro"><div className="dw-hosting-icon"><Cloud size={24}/></div><div><span className="dw-kicker">DÉPLOIEMENT & INFRASTRUCTURE</span><h2>Publie tes projets proprement.</h2><p>Compare les options d’hébergement, comprends le flux Git et prépare tes environnements avant de mettre une application en production.</p></div></section>
    <div className="dw-provider-grid">{providers.map(provider => <article className="dw-panel dw-provider-card" key={provider.name}><div className="dw-provider-top"><span className="dw-provider-mark">{provider.name.slice(0, 1)}</span>{provider.recommended && <span className="dw-provider-tag">Fournisseur du projet</span>}</div><span className="dw-kicker">{provider.category}</span><h3>{provider.name}</h3><p>{provider.description}</p><a href={provider.href} target="_blank" rel="noreferrer">{provider.label}<ArrowUpRight size={15}/></a></article>)}</div>
    <section className="dw-panel dw-deploy-flow"><div><span className="dw-kicker">FLUX DE LIVRAISON</span><h2>Du commit à la production</h2><p>Un déploiement fiable repose sur une suite d’étapes vérifiables.</p></div><div className="dw-flow-steps"><div><GitBranch size={18}/><strong>1. Git</strong><small>Commit et revue du code</small></div><i/><div><ShieldCheck size={18}/><strong>2. CI</strong><small>Types, tests et build</small></div><i/><div><Cloud size={18}/><strong>3. Hébergement</strong><small>Preview puis production</small></div></div></section>
    <p className="dw-security-note">Ce guide ne connecte aucun compte tiers et ne déclenche aucun déploiement à ta place. Les secrets doivent rester dans les variables d’environnement du fournisseur, jamais dans le code client.</p>
  </div>
}
