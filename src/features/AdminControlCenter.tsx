import { useCallback, useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import { supabase } from '../lib/supabase'

type Row = Record<string, any>
type Props = { userId: string; permissions: string[]; superAdmin: boolean; onNotice: (message: string) => void }
type Tab = 'security'|'sanctions'|'reports'|'audit'|'members'|'roles'|'verification'|'support'|'analytics'|'activity'|'exports'|'features'|'settings'|'maintenance'|'announcements'|'communities'|'backups'|'tasks'
const tabs: Array<[Tab,string,string]> = [
 ['security','Centre de sécurité','Surveillance DEV CONNECT'],['sanctions','Sanctions','Avertissements et restrictions'],['reports','Signalements','File de modération'],['audit','Journal d’audit','Historique append-only'],['members','Membres','Recherche et gestion'],['roles','Équipe & modération','Rôles et accès de l’équipe'],['verification','Vérifications','Badges officiels'],['support','Support','Tickets et réponses'],['analytics','Analytiques','Indicateurs de la plateforme'],['activity','Activité en temps réel','Événements récents'],['exports','Rapports exportables','CSV'],['features','Fonctionnalités','Feature flags'],['settings','Paramètres généraux','Configuration'],['maintenance','Mode maintenance','Accès temporaire'],['announcements','Annonces','Messages aux membres'],['communities','Communautés','Espaces DEV CONNECT'],['backups','Sauvegardes','Suivi des contrôles'],['tasks','Tâches admin','Travail de l’équipe']
]
const panel: CSSProperties = {background:'var(--card, #fff)',border:'1px solid var(--border, #eee)',borderRadius:16,padding:18,marginBottom:14}
const field: CSSProperties = {width:'100%',padding:'11px 12px',border:'1px solid var(--border, #ddd)',borderRadius:10,background:'var(--input, #fff)',color:'inherit',margin:'5px 0 10px',boxSizing:'border-box'}
const primary: CSSProperties = {border:0,borderRadius:10,padding:'10px 14px',background:'#ef7b32',color:'#fff',fontWeight:700,cursor:'pointer',marginRight:8}
const soft: CSSProperties = {border:'1px solid var(--border, #ddd)',borderRadius:10,padding:'9px 12px',background:'transparent',color:'inherit',cursor:'pointer',marginRight:6}
const muted: CSSProperties = {fontSize:12,opacity:.68}
const statusOptions = ['open','reviewing','resolved','dismissed']
const permissionOptions = ['panel.access','security.view','sanctions.manage','sanctions.warning','sanctions.messaging','sanctions.posting','reports.view','reports.manage','audit.view','members.view','members.manage','roles.view','verification.manage','support.view','support.manage','analytics.view','reports.export','features.manage','settings.view','settings.manage','announcements.manage','communities.view','communities.manage','backups.view','backups.manage','tasks.view','tasks.manage']
const defaultModerationRoles = [
 {role_key:'moderation_lead',name:'Responsable de modération',description:'Supervise l’équipe, traite les dossiers importants et gère les sanctions.',permissions:['panel.access','security.view','sanctions.manage','reports.view','reports.manage','audit.view','members.view','roles.view','support.view','support.manage','tasks.view']},
 {role_key:'moderator',name:'Modérateur',description:'Examine les signalements et peut avertir les membres.',permissions:['panel.access','reports.view','reports.manage','audit.view','sanctions.warning']},
 {role_key:'chat_moderator',name:'Modérateur de discussion',description:'Suit les signalements liés aux échanges et peut restreindre la messagerie.',permissions:['panel.access','reports.view','reports.manage','sanctions.messaging']},
 {role_key:'content_moderator',name:'Modérateur de contenu',description:'Suit les signalements de publications et peut restreindre la publication.',permissions:['panel.access','reports.view','reports.manage','sanctions.posting']},
 {role_key:'mediator',name:'Médiateur',description:'Accompagne les membres et aide à résoudre les conflits sans appliquer de sanction.',permissions:['panel.access','reports.view','support.view']},
 {role_key:'moderation_helper',name:'Assistant de modération (Helper)',description:'Aide à orienter les membres et à consulter les signalements, sans pouvoir appliquer de sanctions.',permissions:['panel.access','reports.view','support.view']}
]
function downloadCsv(name:string, rows:Row[]) {
 const keys=[...new Set(rows.flatMap(r=>Object.keys(r)))]
 const quote=(v:any)=>'"'+String(v??'').replace(/"/g,'""')+'"'
 const csv=[keys.map(quote).join(','),...rows.map(r=>keys.map(k=>quote(typeof r[k]==='object'?JSON.stringify(r[k]):r[k])).join(','))].join('\r\n')
 const blob=new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'})
 const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;a.click();URL.revokeObjectURL(url)
}
export default function AdminControlCenter({userId,permissions,superAdmin,onNotice}:Props) {
 const [tab,setTab]=useState<Tab>('security')
 const [data,setData]=useState<Record<string,Row[]>>({})
 const [counts,setCounts]=useState<Record<string,number>>({})
 const [busy,setBusy]=useState(false)
 const [search,setSearch]=useState('')
 const [reportFilter,setReportFilter]=useState('open')
 const [target,setTarget]=useState('')
 const [sanctionType,setSanctionType]=useState('warning')
 const [reason,setReason]=useState('')
 const [duration,setDuration]=useState('24')
 const [roleName,setRoleName]=useState('')
 const [roleKey,setRoleKey]=useState('')
 const [roleDescription,setRoleDescription]=useState('')
 const [rolePermissions,setRolePermissions]=useState<string[]>(['panel.access'])
 const [assignRole,setAssignRole]=useState('moderator')
 const [assignUser,setAssignUser]=useState('')
 const [sanctionMemberSearch,setSanctionMemberSearch]=useState('')
 const [teamMemberSearch,setTeamMemberSearch]=useState('')
 
 const [taskTitle,setTaskTitle]=useState('')
 const [taskPriority,setTaskPriority]=useState('normal')
 const [taskDue,setTaskDue]=useState('')
 const [announcementTitle,setAnnouncementTitle]=useState('')
 const [announcementMessage,setAnnouncementMessage]=useState('')
 const [settingKey,setSettingKey]=useState('community_limits')
 const [settingValue,setSettingValue]=useState('{"max_members":500}')
 const [maintenanceMessage,setMaintenanceMessage]=useState('DEV CONNECT est temporairement en maintenance.')
 const [maintenanceEnabled,setMaintenanceEnabled]=useState(false)
 const [maintenanceProgress,setMaintenanceProgress]=useState(0)
 const [maintenanceStatus,setMaintenanceStatus]=useState('Travaux en cours')
 const [maintenanceEta,setMaintenanceEta]=useState('')
 const [maintenanceServices,setMaintenanceServices]=useState<Array<{title:string;status:string}>>([{title:'Serveurs',status:'À vérifier'},{title:'Base de données',status:'À vérifier'},{title:'Messagerie',status:'À vérifier'},{title:'Notifications',status:'À vérifier'},{title:'Application',status:'À vérifier'}])
 const [newMaintenanceService,setNewMaintenanceService]=useState('')
 const [backupNote,setBackupNote]=useState('')
 const [backupStatus,setBackupStatus]=useState('verified')
 const [replies,setReplies]=useState<Record<string,string>>({})
 const implied:Record<string,string[]>={ 'security.view':['sanctions.manage'],'reports.view':['reports.manage'],'support.view':['support.manage'],'settings.view':['settings.manage'],'communities.view':['communities.manage'],'backups.view':['backups.manage'],'tasks.view':['tasks.manage'],'members.view':['members.manage'] }
 const can=(p:string)=>p==='roles.manage'?superAdmin:superAdmin||permissions.includes(p)||(implied[p]||[]).some(x=>permissions.includes(x))
 const canSanction=(kind:string)=>can('sanctions.manage')||can('sanctions.'+kind)
 const refresh=useCallback(async()=>{
  if(!supabase)return
  if(superAdmin){const seeded=await supabase.from('dc_admin_role_definitions').upsert(defaultModerationRoles.map(r=>({...r,is_system:true})),{onConflict:'role_key',ignoreDuplicates:true});if(seeded.error)onNotice('Préparation des rôles : '+seeded.error.message)}
  const jobs:Record<string,any>={}
  if(can('members.view'))jobs.members=supabase.from('dc_profiles').select('id,username,display_name,created_at').order('created_at',{ascending:false}).limit(500)
  if(can('reports.view'))jobs.reports=supabase.from('dc_account_reports').select('*').order('created_at',{ascending:false}).limit(300)
  if(can('audit.view'))jobs.audit=supabase.from('dc_admin_audit_log').select('*').order('created_at',{ascending:false}).limit(300)
  if(can('security.view')||can('sanctions.warning')||can('sanctions.messaging')||can('sanctions.posting'))jobs.sanctions=supabase.from('dc_admin_sanctions').select('*').order('created_at',{ascending:false}).limit(200)
  if(can('support.view'))jobs.tickets=supabase.from('dc_support_tickets').select('*').order('created_at',{ascending:false}).limit(300)
  if(can('verification.manage')){jobs.verifications=supabase.from('dc_verification_requests').select('*').order('submitted_at',{ascending:false}).limit(200);jobs.verified=supabase.from('dc_verified_profiles').select('*')}
  if(can('roles.view')){jobs.roles=supabase.from('dc_admin_role_definitions').select('*').order('name');jobs.assignments=supabase.from('dc_admin_role_assignments').select('*')}
  if(can('features.manage'))jobs.flags=supabase.from('dc_admin_feature_flags').select('*').order('flag_key')
  if(can('settings.view')||can('settings.manage'))jobs.settings=supabase.from('dc_admin_settings').select('*').order('setting_key')
  if(can('tasks.view'))jobs.tasks=supabase.from('dc_admin_tasks').select('*').order('created_at',{ascending:false}).limit(200)
  if(can('backups.view'))jobs.backups=supabase.from('dc_admin_backup_checks').select('*').order('checked_at',{ascending:false}).limit(100)
  if(can('communities.view'))jobs.communities=supabase.from('dc_communities').select('id,name,description,owner_id,created_at').order('created_at',{ascending:false}).limit(300)
  const entries=await Promise.all(Object.entries(jobs).map(async([k,p])=>[k,await p] as const))
  const next:Record<string,Row[]>={}
  for(const [k,r] of entries){if(r.error){onNotice('Chargement '+k+' : '+r.error.message);continue}next[k]=r.data??[]}
  setData(next)
  if(next.settings){const m=next.settings.find(x=>x.setting_key==='maintenance_mode')?.value;if(m){setMaintenanceEnabled(!!m.enabled);setMaintenanceMessage(m.message||'DEV CONNECT est temporairement en maintenance.');setMaintenanceProgress(Math.max(0,Math.min(100,Number(m.progress)||0)));setMaintenanceStatus(m.status||'Travaux en cours');setMaintenanceEta(m.eta||'');setMaintenanceServices(Array.isArray(m.improvements)&&m.improvements.length?m.improvements.map((x:any)=>({title:String(x.title||''),status:String(x.status||'À vérifier')})):[{title:'Serveurs',status:'À vérifier'},{title:'Base de données',status:'À vérifier'},{title:'Messagerie',status:'À vérifier'},{title:'Notifications',status:'À vérifier'}])}const other=next.settings.find(x=>x.setting_key!=='maintenance_mode');if(other){setSettingKey(other.setting_key);setSettingValue(JSON.stringify(other.value,null,2))}}
  const tables=['dc_profiles','dc_posts','dc_messages','dc_communities','dc_account_reports','dc_support_tickets']
  const values=await Promise.all(tables.map(async t=>{const {count,error}=await supabase!.from(t).select('*',{count:'exact',head:true});return [t,error?0:(count??0)] as const}))
  setCounts(Object.fromEntries(values))
 },[userId,permissions.join('|'),superAdmin])
 useEffect(()=>{void refresh()},[refresh])
 useEffect(()=>{
  if(!supabase)return
  const ch=supabase.channel('dc-admin-control-live')
   .on('postgres_changes',{event:'*',schema:'public',table:'dc_account_reports'},()=>{void refresh()})
   .on('postgres_changes',{event:'*',schema:'public',table:'dc_admin_audit_log'},()=>{void refresh()})
   .on('postgres_changes',{event:'*',schema:'public',table:'dc_admin_sanctions'},()=>{void refresh()})
   .subscribe()
  return()=>{void supabase!.removeChannel(ch)}
 },[refresh])
 async function act(fn:()=>any,message:string){
  if(!supabase||busy)return
  setBusy(true)
  try{const r=await fn();if(r?.error)throw r.error;onNotice(message);await refresh()}
  catch(e:any){onNotice('Action refusée : '+(e?.message||'erreur inconnue'))}
  finally{setBusy(false)}
 }
 async function resolveMember(term:string):Promise<string|null>{
  if(!supabase)return null
  const q=term.trim().replace(/^@/,'')
  if(!q)return null
  const byName=await supabase.from('dc_profiles').select('id').eq('username',q).maybeSingle()
  if(byName.data?.id)return byName.data.id
  const byId=await supabase.from('dc_profiles').select('id').eq('id',q).maybeSingle()
  return byId.data?.id??null
 }
 async function addSanction(){
  if(!canSanction(sanctionType)){onNotice('Ton rôle ne permet pas cette catégorie de sanction.');return}
  const id=members.find(m=>m.id===target)?.id||await resolveMember(target)
  if(!id||reason.trim().length<3){onNotice('Indique un membre existant et un motif.');return}
  const expires=duration==='forever'?null:new Date(Date.now()+Number(duration)*3600000).toISOString()
  await act(()=>supabase!.from('dc_admin_sanctions').insert({target_user_id:id,sanction_type:sanctionType,reason:reason.trim(),expires_at:expires,created_by:userId}),'Sanction enregistrée.')
  setReason('');setTarget('');setSanctionMemberSearch('')
 }
 async function createRole(){
  if(!superAdmin){onNotice('Seul un administrateur peut créer des rôles.');return}
  const key=roleKey.trim().toLowerCase().replace(/[^a-z0-9_]/g,'_')
  if(!key||roleName.trim().length<2||!rolePermissions.includes('panel.access')){onNotice('Renseigne un nom et ajoute panel.access au rôle.');return}
  await act(()=>supabase!.from('dc_admin_role_definitions').insert({role_key:key,name:roleName.trim(),description:roleDescription.trim(),permissions:rolePermissions,is_system:false}),'Rôle créé.')
  setRoleKey('');setRoleName('');setRoleDescription('')
 }
 async function installDefaultRoles(){
  if(!superAdmin||!supabase)return
  await act(()=>supabase!.from('dc_admin_role_definitions').upsert(defaultModerationRoles.map(r=>({...r,is_system:true})),{onConflict:'role_key',ignoreDuplicates:true}),'Les rôles de modération disponibles ont été ajoutés sans modifier les rôles existants.')
 }
 async function assign(){
  if(!superAdmin){onNotice('Seul un administrateur peut nommer un membre dans l’équipe.');return}
  const defaults=await supabase!.from('dc_admin_role_definitions').upsert(defaultModerationRoles.map(r=>({...r,is_system:true})),{onConflict:'role_key',ignoreDuplicates:true});if(defaults.error){onNotice('Impossible de préparer les rôles : '+defaults.error.message);return}
  const id=members.find(m=>m.id===assignUser)?.id||await resolveMember(assignUser);if(!id){onNotice('Membre introuvable. Sélectionne un membre dans la liste.');return}
  if(id===userId){onNotice('Tu ne peux pas t’attribuer un rôle d’équipe depuis cet écran.');return}
  await act(()=>supabase!.from('dc_admin_role_assignments').upsert({user_id:id,role_key:assignRole,assigned_by:userId},{onConflict:'user_id'}),'Rôle attribué.')
  setAssignUser('');setTeamMemberSearch('')
 }
 async function reviewVerification(row:Row,approved:boolean){
  await act(async()=>{if(approved){const g=await supabase!.from('dc_verified_profiles').upsert({user_id:row.user_id,granted_by:userId},{onConflict:'user_id'});if(g.error)return g}return supabase!.from('dc_verification_requests').update({status:approved?'approved':'rejected',reviewed_by:userId,reviewed_at:new Date().toISOString()}).eq('id',row.id)},approved?'Profil vérifié.':'Demande refusée.')
 }
 async function saveSetting(){
  let value:any;try{value=JSON.parse(settingValue)}catch{onNotice('Le JSON des paramètres est invalide.');return}
  await act(()=>supabase!.from('dc_admin_settings').upsert({setting_key:settingKey.trim(),value,updated_by:userId},{onConflict:'setting_key'}),'Paramètre enregistré.')
 }
 async function saveMaintenance(){
  const improvements=maintenanceServices.filter(x=>x.title.trim()).map(x=>({title:x.title.trim(),status:x.status}))
  await act(()=>supabase!.from('dc_admin_settings').upsert({setting_key:'maintenance_mode',value:{enabled:maintenanceEnabled,message:maintenanceMessage,progress:Math.max(0,Math.min(100,maintenanceProgress)),status:maintenanceStatus,eta:maintenanceEta,improvements},updated_by:userId},{onConflict:'setting_key'}),'Mode maintenance mis à jour.')
 }
 async function saveAnnouncement(){
  if(announcementTitle.trim().length<3||!announcementMessage.trim())return
  await act(()=>supabase!.from('dc_announcements').insert({author_id:userId,title:announcementTitle.trim(),message:announcementMessage.trim()}),'Annonce publiée.')
  setAnnouncementTitle('');setAnnouncementMessage('')
 }
 async function createTask(){
  if(taskTitle.trim().length<2)return
  await act(()=>supabase!.from('dc_admin_tasks').insert({title:taskTitle.trim(),priority:taskPriority,due_at:taskDue?new Date(taskDue).toISOString():null,created_by:userId}),'Tâche créée.')
  setTaskTitle('');setTaskDue('')
 }
 const members=data.members||[]
 const filteredMembers=useMemo(()=>members.filter(m=>(m.display_name+' '+(m.username||'')).toLowerCase().includes(search.toLowerCase())),[members,search])
 const sanctionChoices=useMemo(()=>members.filter(m=>(m.display_name+' '+(m.username||'')).toLowerCase().includes(sanctionMemberSearch.toLowerCase())),[members,sanctionMemberSearch])
 const teamChoices=useMemo(()=>members.filter(m=>(m.display_name+' '+(m.username||'')).toLowerCase().includes(teamMemberSearch.toLowerCase())),[members,teamMemberSearch])
 const exportRows=(kind:string)=>{
  const source=kind==='members'?members:kind==='reports'?data.reports||[]:kind==='audit'?data.audit||[]:data.tickets||[]
  downloadCsv('dev-connect-'+kind+'-'+new Date().toISOString().slice(0,10)+'.csv',source)
 }
 const card=(title:string,value:number,sub:string)=><div style={{...panel,margin:0,minWidth:120}}><div style={muted}>{title}</div><div style={{fontSize:28,fontWeight:800,margin:'5px 0'}}>{value.toLocaleString('fr-FR')}</div><div style={muted}>{sub}</div></div>
 const rows=(items:Row[],render:(r:Row)=>ReactNode,empty='Aucun élément.')=>items.length?items.map(r=><div key={r.id||r.user_id||r.setting_key} style={{padding:'12px 0',borderBottom:'1px solid var(--border,#eee)'}}>{render(r)}</div>):<p style={muted}>{empty}</p>
 const content=()=>{
 switch(tab){
 case 'security':return <><div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(145px,1fr))',gap:10}}>{card('Signalements ouverts',(data.reports||[]).filter(r=>r.status==='open').length,'À examiner')}{card('Sanctions actives',(data.sanctions||[]).filter(s=>s.active&&(!s.expires_at||new Date(s.expires_at)>new Date())).length,'Restrictions en cours')}{card('Actions auditées',(data.audit||[]).length,'Événements récents')}{card('Tickets ouverts',(data.tickets||[]).filter(t=>t.status==='open').length,'Demandes support')}</div><section style={panel}><h3>État de sécurité</h3><p style={muted}>Cette vue agrège les signalements, sanctions et actions administratives enregistrées. Elle ne prétend pas détecter les connexions suspectes : les journaux d’authentification ne sont pas collectés ici.</p>{rows((data.sanctions||[]).slice(0,8),s=><><b>{s.sanction_type}</b> · membre {String(s.target_user_id).slice(0,8)} · {s.active?'Active':'Inactive'}<div style={muted}>{s.reason}</div></>)}</section></>
 case 'sanctions':return <><section style={panel}><h3>Nouvelle sanction</h3><p style={muted}>Les catégories disponibles dépendent des permissions attribuées à ton rôle.</p><input style={field} value={sanctionMemberSearch} onChange={e=>setSanctionMemberSearch(e.target.value)} placeholder="Rechercher un membre par son nom ou son @pseudo"/><select style={field} value={target} onChange={e=>setTarget(e.target.value)}><option value="">Sélectionner un membre…</option>{sanctionChoices.map(m=><option key={m.id} value={m.id}>{m.display_name||'Membre'} · @{m.username||'sans pseudo'}</option>)}</select><select style={field} value={sanctionType} onChange={e=>setSanctionType(e.target.value)}><option value="warning" disabled={!canSanction('warning')}>Avertissement</option><option value="posting" disabled={!canSanction('posting')}>Restriction de publication</option><option value="messaging" disabled={!canSanction('messaging')}>Restriction de messagerie</option></select><textarea style={field} value={reason} onChange={e=>setReason(e.target.value)} placeholder="Motif de la décision"/><select style={field} value={duration} onChange={e=>setDuration(e.target.value)}><option value="24">24 heures</option><option value="168">7 jours</option><option value="720">30 jours</option><option value="forever">Sans expiration</option></select><button style={primary} disabled={busy||!canSanction(sanctionType)} onClick={()=>void addSanction()}>Appliquer la sanction</button></section>{rows(data.sanctions||[],s=><><b>{s.sanction_type}</b> · {String(s.target_user_id).slice(0,8)} · {s.active?'Active':'Inactive'}<div style={muted}>{s.reason} · {s.expires_at?new Date(s.expires_at).toLocaleString('fr-FR'):'Sans expiration'}</div>{s.active&&can('sanctions.manage')&&<button style={soft} onClick={()=>void act(()=>supabase!.from('dc_admin_sanctions').update({active:false,updated_at:new Date().toISOString()}).eq('id',s.id),'Sanction levée.')}>Lever la sanction</button>}</>)}</>
 case 'reports':{
  const reportRows=(data.reports||[]).filter(r=>reportFilter==='all'||r.status===reportFilter).sort((a,b)=>({high:3,normal:2,low:1}[b.priority as 'high'|'normal'|'low']||0)-({high:3,normal:2,low:1}[a.priority as 'high'|'normal'|'low']||0)||new Date(b.created_at).getTime()-new Date(a.created_at).getTime())
  return <><select style={field} value={reportFilter} onChange={e=>setReportFilter(e.target.value)}><option value="open">Ouverts</option><option value="reviewing">En examen</option><option value="resolved">Traités</option><option value="dismissed">Classés</option><option value="all">Tous les signalements</option></select>{rows(reportRows,r=><><b>{r.reason}</b> · {r.status} · <strong>{r.priority==='high'?'Priorité haute':r.priority==='normal'?'Priorité normale':'Priorité basse'}</strong> · compte {String(r.reported_user_id).slice(0,8)}<p style={muted}>{r.details}</p><p style={muted}>{r.assigned_to?'Pris en charge par '+String(r.assigned_to).slice(0,8):'Non attribué'} · {new Date(r.created_at).toLocaleString('fr-FR')}</p>{can('reports.manage')&&<button style={soft} onClick={()=>void act(()=>supabase!.from('dc_account_reports').update({assigned_to:userId,status:'reviewing',updated_at:new Date().toISOString()}).eq('id',r.id),'Signalement pris en charge.')}>Me l’attribuer</button>}<select style={field} value={r.status} onChange={e=>void act(()=>supabase!.from('dc_account_reports').update({status:e.target.value,updated_at:new Date().toISOString()}).eq('id',r.id),'Signalement mis à jour.')} disabled={!can('reports.manage')}><option value="open">Ouvert</option><option value="reviewing">En examen</option><option value="resolved">Traité</option><option value="dismissed">Classé</option></select></>)}</>
 }
 case 'audit':return <><p style={muted}>Journal alimenté par des déclencheurs SQL. Il est consultable mais non modifiable depuis l’interface.</p>{rows(data.audit||[],r=><><b>{r.action}</b> · {r.target_type} · {String(r.target_id||'').slice(0,8)}<div style={muted}>{new Date(r.created_at).toLocaleString('fr-FR')} · acteur {String(r.actor_id||'système').slice(0,8)}</div></>)}</>
 case 'members':return <><input style={field} value={search} onChange={e=>setSearch(e.target.value)} placeholder="Rechercher un membre par son nom ou son @pseudo"/>{rows(filteredMembers,m=><><b>{m.display_name||'Membre'}</b> · @{m.username||'—'}<div style={muted}>{m.id} · inscrit le {new Date(m.created_at).toLocaleDateString('fr-FR')}</div><button style={soft} onClick={()=>{setTarget(m.username||m.id);setTab('sanctions')}}>Gérer une sanction</button></>)}</>
 case 'roles':return <><section style={panel}><h3>Rôles prêts à l’emploi</h3><p style={muted}>Ajoute les rôles recommandés sans écraser les rôles déjà configurés. Chaque membre reçoit un seul rôle d’équipe ; son rôle administrateur principal reste séparé et réservé aux comptes configurés comme administrateurs.</p><div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(190px,1fr))',gap:10}}>{defaultModerationRoles.map(r=><div key={r.role_key} style={{border:'1px solid var(--border,#eee)',borderRadius:12,padding:12}}><b>{r.name}</b><p style={muted}>{r.description}</p></div>)}</div><button style={primary} disabled={!superAdmin||busy} onClick={()=>void installDefaultRoles()}>Ajouter les rôles recommandés</button></section><section style={panel}><h3>Nommer un membre dans l’équipe</h3><p style={muted}>Recherche par nom ou @pseudo, puis sélection dans la liste. Aucun identifiant à saisir. Seul l’administrateur principal peut attribuer ou retirer un rôle.</p><input style={field} value={teamMemberSearch} onChange={e=>setTeamMemberSearch(e.target.value)} placeholder="Rechercher un membre par son nom ou son @pseudo" disabled={!superAdmin}/><select style={field} value={assignUser} onChange={e=>setAssignUser(e.target.value)} disabled={!superAdmin}><option value="">Sélectionner un membre…</option>{teamChoices.map(m=><option key={m.id} value={m.id}>{m.display_name||'Membre'} · @{m.username||'sans pseudo'}</option>)}</select><select style={field} value={assignRole} onChange={e=>setAssignRole(e.target.value)} disabled={!superAdmin}>{[...defaultModerationRoles.map(r=>({...r,name:r.name})),...(data.roles||[]).filter(r=>!defaultModerationRoles.some(d=>d.role_key===r.role_key))].map(r=><option key={r.role_key} value={r.role_key}>{r.name}</option>)}</select><button style={primary} disabled={!superAdmin||busy||!assignUser.trim()||!(data.roles||[]).some(r=>r.role_key===assignRole)} onClick={()=>void assign()}>Nommer dans l’équipe</button>{!superAdmin&&<p style={muted}>Tu peux consulter l’équipe, mais seul l’administrateur principal peut modifier les nominations.</p>}</section><section style={panel}><h3>Rôles personnalisés</h3>{superAdmin?<><input style={field} value={roleKey} onChange={e=>setRoleKey(e.target.value)} placeholder="Clé (ex. community_helper)"/><input style={field} value={roleName} onChange={e=>setRoleName(e.target.value)} placeholder="Nom du rôle"/><input style={field} value={roleDescription} onChange={e=>setRoleDescription(e.target.value)} placeholder="Description"/><div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(220px,1fr))',gap:6}}>{permissionOptions.filter(p=>p!=='roles.manage').map(p=><label key={p} style={{fontSize:12}}><input type="checkbox" checked={rolePermissions.includes(p)} onChange={e=>setRolePermissions(old=>e.target.checked?[...old,p]:old.filter(x=>x!==p))}/> {p}</label>)}</div><button style={primary} disabled={busy} onClick={()=>void createRole()}>Créer le rôle personnalisé</button></>:<p style={muted}>La création et la configuration des rôles sont réservées à l’administrateur principal.</p>}</section><section style={panel}><h3>Membres de l’équipe</h3>{rows(data.assignments||[],a=>{const member=(data.members||[]).find(m=>m.id===a.user_id);const role=(data.roles||[]).find(r=>r.role_key===a.role_key);return <><b>{member?.display_name||'Membre DEV CONNECT'}</b> · @{member?.username||String(a.user_id).slice(0,8)}<div style={muted}>{role?.name||a.role_key} · nommé le {a.created_at?new Date(a.created_at).toLocaleDateString('fr-FR'):'date inconnue'}</div>{superAdmin&&<button style={soft} onClick={()=>void act(()=>supabase!.from('dc_admin_role_assignments').delete().eq('user_id',a.user_id),'Rôle retiré de l’équipe.') } disabled={busy}>Retirer de l’équipe</button>}</>})}</section></>
 case 'verification':return <>{rows(data.verifications||[],v=><><b>{String(v.user_id).slice(0,8)}</b> · {v.status}<p style={muted}>{v.reason}</p>{v.status==='pending'&&<><button style={primary} onClick={()=>void reviewVerification(v,true)} disabled={!can('verification.manage')}>Approuver + badge</button><button style={soft} onClick={()=>void reviewVerification(v,false)} disabled={!can('verification.manage')}>Refuser</button></>}</>)}<h3>Profils vérifiés</h3>{rows(data.verified||[],v=><>{String(v.user_id).slice(0,8)} · attribué le {new Date(v.granted_at).toLocaleDateString('fr-FR')}<button style={soft} onClick={()=>void act(()=>supabase!.from('dc_verified_profiles').delete().eq('user_id',v.user_id),'Badge retiré.')} disabled={!can('verification.manage')}>Retirer</button></>)}</>
 case 'support':return <>{rows(data.tickets||[],t=><><b>{t.subject}</b> · {t.category} · {t.status}<p>{t.message}</p><textarea style={field} value={replies[t.id]??t.admin_reply??''} onChange={e=>setReplies(v=>({...v,[t.id]:e.target.value}))} placeholder="Réponse à envoyer au membre"/><select style={field} value={t.status} onChange={e=>setData(d=>({...d,tickets:(d.tickets||[]).map(x=>x.id===t.id?{...x,status:e.target.value}:x)}))}><option value="open">Ouvert</option><option value="in_progress">En cours</option><option value="resolved">Résolu</option><option value="closed">Fermé</option></select><button style={primary} disabled={!can('support.manage')} onClick={()=>void act(()=>supabase!.from('dc_support_tickets').update({admin_reply:replies[t.id]??t.admin_reply,status:t.status,updated_at:new Date().toISOString()}).eq('id',t.id),'Réponse enregistrée.')}>Enregistrer la réponse</button></>)}</>
 case 'analytics':return <><div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(150px,1fr))',gap:10}}>{card('Membres',counts.dc_profiles||0,'Profils DEV CONNECT')}{card('Publications',counts.dc_posts||0,'Posts')}{card('Messages',counts.dc_messages||0,'Messages privés')}{card('Communautés',counts.dc_communities||0,'Espaces')}{card('Signalements',counts.dc_account_reports||0,'Dossiers')}{card('Tickets',counts.dc_support_tickets||0,'Support')}</div><p style={muted}>Comptages exacts côté base de données. Les tendances historiques nécessitent une collecte périodique dédiée.</p></>
 case 'activity':return <>{rows((data.audit||[]).slice(0,60),r=><><b>{r.action}</b> · {r.target_type}<div style={muted}>{new Date(r.created_at).toLocaleString('fr-FR')}</div></>)}</>
 case 'exports':return <section style={panel}><h3>Exporter les données administratives</h3><p style={muted}>Les fichiers sont générés dans ton navigateur, à partir des données visibles selon tes permissions.</p>{[['Membres','members'],['Signalements','reports'],['Journal d’audit','audit'],['Tickets support','tickets']].map(([label,key])=><button key={key} style={soft} onClick={()=>exportRows(key)}>{label} · CSV</button>)}</section>
 case 'features':return <>{rows(data.flags||[],f=><><b>{f.label}</b><div style={muted}>{f.flag_key} · {f.description}</div><label><input type="checkbox" checked={f.enabled} disabled={!can('features.manage')} onChange={e=>void act(()=>supabase!.from('dc_admin_feature_flags').update({enabled:e.target.checked,updated_by:userId,updated_at:new Date().toISOString()}).eq('flag_key',f.flag_key),'Fonctionnalité mise à jour.')}/> Activée</label></>)}</>
 case 'settings':return <><section style={panel}><h3>Paramètres JSON</h3><input style={field} value={settingKey} onChange={e=>setSettingKey(e.target.value)} placeholder="Clé du paramètre"/><textarea style={{...field,minHeight:140,fontFamily:'monospace'}} value={settingValue} onChange={e=>setSettingValue(e.target.value)}/><button style={primary} disabled={!can('settings.manage')} onClick={()=>void saveSetting()}>Enregistrer</button></section>{rows((data.settings||[]).filter(s=>s.setting_key!=='maintenance_mode'),s=><><b>{s.setting_key}</b><pre style={{whiteSpace:'pre-wrap',fontSize:12}}>{JSON.stringify(s.value,null,2)}</pre></>)}</>
 case 'maintenance':return <><section style={panel}><h3>Mode maintenance DEV CONNECT</h3><p style={muted}>Personnalise l’écran visible par les membres. Le panneau admin reste accessible.</p><label><input type="checkbox" checked={maintenanceEnabled} onChange={e=>setMaintenanceEnabled(e.target.checked)}/> Activer le mode maintenance</label><label style={{display:'block',fontSize:12,fontWeight:700,marginTop:14}}>Message détaillé<textarea rows={7} maxLength={5000} style={{...field,minHeight:150}} value={maintenanceMessage} onChange={e=>setMaintenanceMessage(e.target.value)} placeholder="Explique les travaux, les raisons et ce que les membres retrouveront après la maintenance…"/></label><div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(170px,1fr))',gap:12}}><label style={{fontSize:12,fontWeight:700}}>Progression : {maintenanceProgress}%<input type="range" min="0" max="100" value={maintenanceProgress} onChange={e=>setMaintenanceProgress(Number(e.target.value))} style={{width:'100%'}}/></label><label style={{fontSize:12,fontWeight:700}}>État<select style={field} value={maintenanceStatus} onChange={e=>setMaintenanceStatus(e.target.value)}><option>Préparation</option><option>Travaux en cours</option><option>Vérifications</option><option>Terminé</option></select></label></div><label style={{display:'block',fontSize:12,fontWeight:700}}>Estimation de retour<input style={field} value={maintenanceEta} onChange={e=>setMaintenanceEta(e.target.value)} placeholder="Ex. Retour prévu prochainement"/></label><div style={{marginTop:16}}><b>État détaillé des services et améliorations</b><p style={muted}>Choisis un état pour chaque service. Les statuts sont mis à jour manuellement : « Opérationnel » signifie que tu confirmes toi-même le bon fonctionnement.</p>{maintenanceServices.map((service,index)=><div key={service.title+'-'+index} style={{display:'grid',gridTemplateColumns:'minmax(100px,1fr) minmax(150px,1fr) auto',gap:8,alignItems:'center',margin:'8px 0',padding:10,border:'1px solid var(--border,#eee)',borderRadius:10}}><strong style={{fontSize:13}}>{service.title}</strong><select aria-label={'État de '+service.title} style={{...field,margin:0}} value={service.status} onChange={e=>setMaintenanceServices(items=>items.map((x,i)=>i===index?{...x,status:e.target.value}:x))}><option>À vérifier</option><option>Opérationnel</option><option>Opérationnel avec surveillance</option><option>Perturbations</option><option>En cours de maintenance</option><option>En vérification</option><option>À venir</option><option>Hors service</option><option>Terminé</option></select><button type="button" style={soft} aria-label={'Retirer '+service.title} onClick={()=>setMaintenanceServices(items=>items.filter((_,i)=>i!==index))}>Retirer</button></div>)}<div style={{display:'flex',gap:8,marginTop:10}}><input style={{...field,margin:0}} value={newMaintenanceService} onChange={e=>setNewMaintenanceService(e.target.value)} placeholder="Ajouter un service (ex. API)"/><button type="button" style={soft} disabled={!newMaintenanceService.trim()} onClick={()=>{setMaintenanceServices(items=>[...items,{title:newMaintenanceService.trim(),status:'À vérifier'}]);setNewMaintenanceService('')}}>Ajouter</button></div></div><div style={{...panel,marginTop:12,marginBottom:14}}><b>Aperçu de la progression</b><div style={{display:'flex',justifyContent:'space-between',margin:'12px 0 6px',fontSize:12}}><span>{maintenanceStatus}</span><strong>{maintenanceProgress}%</strong></div><div style={{height:10,background:'var(--border,#eee)',borderRadius:20,overflow:'hidden'}}><div style={{height:'100%',width:maintenanceProgress+'%',background:'#ef7b32',transition:'width .2s'}}/></div></div><button style={primary} disabled={!can('settings.manage')||busy} onClick={()=>void saveMaintenance()}>{busy?'Enregistrement…':'Enregistrer les paramètres'}</button></section><section style={panel}><h3>Améliorations proposées</h3><p style={muted}>Les statuts affichés sont ceux que tu renseignes manuellement depuis ce panneau.</p></section></>
 case 'announcements':return <section style={panel}><h3>Publier une annonce</h3><input style={field} value={announcementTitle} onChange={e=>setAnnouncementTitle(e.target.value)} placeholder="Titre"/><textarea style={field} value={announcementMessage} onChange={e=>setAnnouncementMessage(e.target.value)} placeholder="Message à tous les membres"/><button style={primary} disabled={!can('announcements.manage')||busy||!announcementTitle.trim()||!announcementMessage.trim()} onClick={()=>void saveAnnouncement()}>Publier l’annonce</button></section>
 case 'communities':return <>{rows(data.communities||[],c=><><b>{c.name}</b><div style={muted}>{c.description} · propriétaire {String(c.owner_id).slice(0,8)}</div><button style={soft} disabled={!can('communities.manage')} onClick={()=>{if(window.confirm('Supprimer cette communauté DEV CONNECT ?'))void act(()=>supabase!.from('dc_communities').delete().eq('id',c.id),'Communauté supprimée.')}}>Supprimer</button></>)}</>
 case 'backups':return <><section style={panel}><h3>Enregistrer un contrôle de sauvegarde</h3><p style={muted}>Ce module suit les vérifications humaines. Il ne déclenche pas une sauvegarde Supabase ni une restauration depuis le client.</p><select style={field} value={backupStatus} onChange={e=>setBackupStatus(e.target.value)}><option value="verified">Sauvegarde vérifiée</option><option value="attention">Vérification nécessaire</option><option value="unknown">État inconnu</option></select><textarea style={field} value={backupNote} onChange={e=>setBackupNote(e.target.value)} placeholder="Note du contrôle"/><button style={primary} disabled={!can('backups.manage')} onClick={()=>void act(()=>supabase!.from('dc_admin_backup_checks').insert({status:backupStatus,note:backupNote,checked_by:userId}),'Contrôle enregistré.')}>Enregistrer le contrôle</button><p style={muted}>Pour créer ou restaurer une vraie sauvegarde, utiliser les sauvegardes du projet Supabase.</p></section>{rows(data.backups||[],b=><><b>{b.status}</b> · {new Date(b.checked_at).toLocaleString('fr-FR')}<div style={muted}>{b.note}</div></>)}</>
 case 'tasks':return <><section style={panel}><h3>Nouvelle tâche</h3><input style={field} value={taskTitle} onChange={e=>setTaskTitle(e.target.value)} placeholder="Titre de la tâche"/><select style={field} value={taskPriority} onChange={e=>setTaskPriority(e.target.value)}><option value="low">Faible</option><option value="normal">Normale</option><option value="high">Haute</option><option value="urgent">Urgente</option></select><input style={field} type="datetime-local" value={taskDue} onChange={e=>setTaskDue(e.target.value)}/><button style={primary} disabled={!can('tasks.manage')} onClick={()=>void createTask()}>Créer la tâche</button></section>{rows(data.tasks||[],t=><><b>{t.title}</b> · {t.priority}<select style={field} value={t.status} disabled={!can('tasks.manage')} onChange={e=>void act(()=>supabase!.from('dc_admin_tasks').update({status:e.target.value,updated_at:new Date().toISOString()}).eq('id',t.id),'Tâche mise à jour.')}><option value="todo">À faire</option><option value="in_progress">En cours</option><option value="done">Terminée</option><option value="cancelled">Annulée</option></select>{t.due_at&&<div style={muted}>Échéance {new Date(t.due_at).toLocaleString('fr-FR')}</div>}<button style={soft} disabled={!can('tasks.manage')} onClick={()=>void act(()=>supabase!.from('dc_admin_tasks').delete().eq('id',t.id),'Tâche supprimée.')}>Supprimer</button></>)}</>
 }
 }
 const allowedTabs=tabs.filter(([key])=>{
 const perm:Record<Tab,string>={security:'security.view',sanctions:'security.view',reports:'reports.view',audit:'audit.view',members:'members.view',roles:'roles.view',verification:'verification.manage',support:'support.view',analytics:'analytics.view',activity:'audit.view',exports:'reports.export',features:'features.manage',settings:'settings.view',maintenance:'settings.manage',announcements:'announcements.manage',communities:'communities.view',backups:'backups.view',tasks:'tasks.view'}
 return key==='sanctions'?(can('security.view')||can('sanctions.warning')||can('sanctions.messaging')||can('sanctions.posting')):can(perm[key])
 })
 return <section style={{marginBottom:24}}>
  <div style={{...panel,background:'linear-gradient(120deg,rgba(239,123,50,.12),transparent)'}}><div style={muted}>CONSOLE DE CONTRÔLE · DEV CONNECT UNIQUEMENT</div><h2 style={{margin:'6px 0'}}>Centre d’administration avancé</h2><p style={muted}>Accès selon les permissions Supabase. Les actions importantes sont journalisées.</p><button style={soft} onClick={()=>void refresh()} disabled={busy}>Actualiser les données</button></div>
  <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(150px,1fr))',gap:8,marginBottom:12}}>{allowedTabs.map(([key,label,desc])=><button key={key} onClick={()=>setTab(key)} style={{...soft,margin:0,textAlign:'left',borderColor:tab===key?'#ef7b32':undefined,background:tab===key?'rgba(239,123,50,.1)':undefined}}><b style={{display:'block'}}>{label}</b><span style={muted}>{desc}</span></button>)}</div>
  <div style={panel}><div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8,flexWrap:'wrap'}}><h2 style={{margin:'0 0 12px'}}>{tabs.find(x=>x[0]===tab)?.[1]||'Administration'}</h2>{busy&&<span style={muted}>Traitement…</span>}</div>{allowedTabs.some(x=>x[0]===tab)?content():<p style={muted}>Tu n’as pas la permission d’ouvrir cette section.</p>}</div>
 </section>
}
