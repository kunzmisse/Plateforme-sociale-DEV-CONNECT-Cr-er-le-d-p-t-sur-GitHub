import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'

type Tab = 'questions'|'challenges'|'memories'|'lists'|'guestbook'|'scheduled'|'trends'|'tournaments'|'status'|'notes'|'portfolio'|'polls'
type Row = Record<string, any>
const panel:React.CSSProperties={background:'#fff',border:'1px solid #eee4dc',borderRadius:15,padding:18,marginTop:14}
const input:React.CSSProperties={width:'100%',padding:'11px 12px',border:'1px solid #e8ddd4',borderRadius:9,font:'inherit',fontSize:13,boxSizing:'border-box',marginTop:7}
const primary:React.CSSProperties={border:0,borderRadius:9,padding:'10px 14px',background:'#f47b2b',color:'#fff',fontWeight:700,cursor:'pointer',marginTop:9}
const soft:React.CSSProperties={border:'1px solid #e8ddd4',borderRadius:9,padding:'8px 11px',background:'#fff',cursor:'pointer',fontSize:12}
const muted:React.CSSProperties={color:'#887d75',fontSize:12}
const safeChallengeTemplates=["Créer une petite idée créative","Découvrir un sujet qui t’intéresse","Apprendre une notion nouvelle","Écrire un message d’encouragement","Organiser un petit espace de travail","Faire une pause calme loin des écrans"]
const tabs:Array<[Tab,string]>=[['questions','Boîte à questions'],['challenges','Défis quotidiens'],['memories','Mur de souvenirs'],['lists','Listes collaboratives'],['guestbook','Livre d’or'],['scheduled','Publications programmées'],['trends','Tendances'],['tournaments','Tournois'],['status','Statut'],['notes','Notes partagées'],['portfolio','Portfolio'],['polls','Sondages & reposts']]
export default function CommunitySuite({userId,onNotice,onNavigate}:{userId:string;onNotice:(s:string)=>void;onNavigate:(s:string)=>void}){
 const [tab,setTab]=useState<Tab>('questions')
 const [rows,setRows]=useState<Record<string,Row[]>>({})
 const [busy,setBusy]=useState(false)
 const [username,setUsername]=useState('')
 const [text,setText]=useState('')
 const [title,setTitle]=useState('')
 const [description,setDescription]=useState('')
 const [date,setDate]=useState('')
 const [selected,setSelected]=useState('')
 const [status,setStatus]=useState('')
 const [privacy,setPrivacy]=useState('public')
 const [answer,setAnswer]=useState<Record<string,string>>({})
 const [invite,setInvite]=useState('')
 const [entryName,setEntryName]=useState('')
 const [searchPosts,setSearchPosts]=useState<Row[]>([])
 const [listItem,setListItem]=useState('')
 const [trendMode,setTrendMode]=useState<'day'|'week'>('week')
 const [noteBody,setNoteBody]=useState('')
 const [url,setUrl]=useState('')
 const [imageUrl,setImageUrl]=useState('')
 const [endDate,setEndDate]=useState('')
 const [questionAnon,setQuestionAnon]=useState(false)
 const [publicTarget,setPublicTarget]=useState('')
 const [statusExpires,setStatusExpires]=useState('24h')
 const [challengeTemplate,setChallengeTemplate]=useState(safeChallengeTemplates[0])

 const load=async()=>{
  if(!supabase)return
  const jobs:Record<string,any>={
   questions:supabase.from('dc_profile_questions').select('*').or('profile_id.eq.'+userId+',asker_id.eq.'+userId).order('created_at',{ascending:false}),
   challenges:supabase.from('dc_community_challenges').select('*').order('created_at',{ascending:false}).limit(50),
   challengeEntries:supabase.from('dc_challenge_entries').select('*').eq('user_id',userId),
   memories:supabase.from('dc_memory_wall').select('*').order('created_at',{ascending:false}).limit(80),
   lists:supabase.from('dc_collab_lists').select('*').order('created_at',{ascending:false}),
   guestbook:supabase.from('dc_guestbook_entries').select('*').eq('profile_id',userId).order('created_at',{ascending:false}),
   scheduled:supabase.from('dc_scheduled_posts').select('*').eq('user_id',userId).order('scheduled_for',{ascending:true}),
   tournaments:supabase.from('dc_tournaments').select('*').order('created_at',{ascending:false}),
   tournamentEntries:supabase.from('dc_tournament_entries').select('*').eq('user_id',userId),
   status:supabase.from('dc_member_statuses').select('*').eq('user_id',userId).maybeSingle(),
   communityStatuses:supabase.from('dc_member_statuses').select('user_id,status,expires_at,updated_at').order('updated_at',{ascending:false}).limit(30),
   notes:supabase.from('dc_shared_notes').select('*').order('updated_at',{ascending:false}),
   portfolio:supabase.from('dc_portfolio_items').select('*').order('created_at',{ascending:false}),
   posts:supabase.from('dc_posts').select('id,user_id,caption,created_at').order('created_at',{ascending:false}).limit(100),
   polls:supabase.from('dc_post_polls').select('id,question,options,post_id,ends_at').order('created_at',{ascending:false}).limit(30)
  }
  const results=await Promise.all(Object.entries(jobs).map(async([k,p])=>[k,await p]))
  const next:Record<string,Row[]>={}
  for(const [k,v] of results){const r=v as any;if(r?.error){console.warn('DEV CONNECT '+k,r.error.message);continue}next[k]=Array.isArray(r?.data)?r.data:r?.data?[r.data]:[]}
  const statusIds=(next.communityStatuses??[]).map(x=>x.user_id)
  const {data:statusProfiles}=statusIds.length?await supabase.from('dc_profiles').select('id,display_name,username').in('id',statusIds):{data:[]}
  next.communityStatuses=(next.communityStatuses??[]).filter(x=>!x.expires_at||new Date(x.expires_at)>new Date()).map(x=>({...x,profile:(statusProfiles??[]).find(p=>p.id===x.user_id)}))
  setRows(next)
  setStatus(next.status?.[0]?.status??'')
 }
 useEffect(()=>{void load()},[userId])
 useEffect(()=>{if(!supabase)return; if(tab==='lists'&&selected)void loadListDetails(selected);},[tab,selected])
 async function loadListDetails(id:string){
  if(!supabase)return
  const [members,items]=await Promise.all([supabase.from('dc_collab_list_members').select('*').eq('list_id',id),supabase.from('dc_collab_list_items').select('*').eq('list_id',id).order('created_at')])
  if(members.error||items.error){onNotice('Impossible de charger la liste : '+(members.error||items.error)?.message);return}
  setRows(v=>({...v,listMembers:members.data??[],listItems:items.data??[]}))
 }
 async function profileId():Promise<string|null>{
  if(!supabase||username.trim().length<2)return null
  const term=username.trim().replace(/^@/,'')
  const {data,error}=await supabase.from('dc_profiles').select('id').eq('username',term).maybeSingle()
  if(error||!data){onNotice('Membre introuvable. Vérifie son identifiant public.');return null}
  return data.id
 }
 async function act(run:()=>any,success:string){
  if(!supabase)return
  setBusy(true)
  try{const r=await run();if(r?.error)throw r.error;onNotice(success);await load();return r}
  catch(e:any){onNotice('Action impossible : '+(e?.message||'erreur inconnue'))}
  finally{setBusy(false)}
 }
 async function createQuestion(){const id=await profileId();if(!id||!text.trim())return;await act(()=>supabase!.from('dc_profile_questions').insert({profile_id:id,asker_id:questionAnon?null:userId,question:text.trim(),is_anonymous:questionAnon}), 'Question envoyée.');setText('');setUsername('')}
 async function answerQuestion(id:string){const value=(answer[id]||'').trim();if(!value)return;await act(()=>supabase!.from('dc_profile_questions').update({answer:value,answered_at:new Date().toISOString()}).eq('id',id).eq('profile_id',userId),'Réponse enregistrée.');setAnswer(v=>({...v,[id]:''}))}
 async function createChallenge(){if(!endDate)return;await act(()=>supabase!.from('dc_community_challenges').insert({creator_id:userId,title:challengeTemplate,description:'Défi communautaire positif, à réaliser librement et sans pression.',starts_on:new Date().toISOString().slice(0,10),ends_on:endDate}),'Défi publié.');setDescription('')}
 async function joinChallenge(id:string){
  await act(()=>supabase!.from('dc_challenge_entries').insert({challenge_id:id,user_id:userId,note:text.trim()}),"Participation enregistree.");
  setText('');
 }
 async function completeChallenge(id:string){
  const entry=challengeEntries.find(e=>e.challenge_id===id);
  if(!entry)return;
  await act(()=>supabase!.from('dc_challenge_entries').update({completed_at:new Date().toISOString()}).eq('id',entry.id).eq('user_id',userId),"Defi marque comme termine.");
 }
 async function createMemory(){if(!title.trim())return;if(url.trim()&&!/^https?:\/\//i.test(url.trim())){onNotice('Le lien du média doit commencer par https:// ou http://.');return}await act(()=>supabase!.from('dc_memory_wall').insert({owner_id:userId,title:title.trim(),body:text.trim(),media_url:url.trim()||null,is_public:privacy==='public'}),'Souvenir ajouté.');setTitle('');setText('');setUrl('')}
 async function createList(){if(!title.trim())return;const r=await act(()=>supabase!.from('dc_collab_lists').insert({owner_id:userId,title:title.trim(),description:description.trim()}).select().single(),'Liste créée.');if(r?.data)setSelected(r.data.id);setTitle('');setDescription('')}
 async function addListItem(){if(!selected||!listItem.trim())return;await act(()=>supabase!.from('dc_collab_list_items').insert({list_id:selected,created_by:userId,content:listItem.trim()}),'Élément ajouté.');setListItem('');await loadListDetails(selected)}
 async function inviteListMember(){if(!supabase||!selected)return;const id=await (async()=>{const {data}=await supabase!.from('dc_profiles').select('id').eq('username',invite.trim().replace(/^@/,'')).maybeSingle();return data?.id||null})();if(!id){onNotice('Membre introuvable.');return}await act(()=>supabase!.from('dc_collab_list_members').insert({list_id:selected,user_id:id,added_by:userId}),'Membre ajouté à la liste.');setInvite('');await loadListDetails(selected)}
 async function signGuestbook(){const id=await profileId();if(!id||!text.trim())return;await act(()=>supabase!.from('dc_guestbook_entries').insert({profile_id:id,author_id:userId,message:text.trim()}),'Message envoyé au livre d’or.');setText('');setUsername('')}
 async function viewGuestbook(){const id=await profileId();if(!id||!supabase)return;const {data,error}=await supabase.from('dc_guestbook_entries').select('*').eq('profile_id',id).order('created_at',{ascending:false});if(error){onNotice('Livre d’or indisponible : '+error.message);return}setRows(v=>({...v,publicGuestbook:data??[]}))}
 async function moderateGuestbook(id:string,approved:boolean){await act(()=>supabase!.from('dc_guestbook_entries').update({approved}).eq('id',id).eq('profile_id',userId),approved?'Message publié.':'Message masqué.')}
 async function schedulePost(){if(!title.trim()||!date)return;const scheduledFor=new Date(date).toISOString();if(new Date(scheduledFor)<=new Date()){onNotice('Choisis une date future.');return}await act(()=>supabase!.from('dc_scheduled_posts').insert({user_id:userId,caption:title.trim(),scheduled_for:scheduledFor}),'Publication programmée enregistrée.');setTitle('');setDate('')}
 async function publishScheduled(item:Row){if(!supabase)return;setBusy(true);try{const p=await supabase.from('dc_posts').insert({user_id:userId,caption:item.caption,media_type:'text',media_path:null}).select('id').single();if(p.error)throw p.error;const u=await supabase.from('dc_scheduled_posts').update({status:'published',published_post_id:p.data.id}).eq('id',item.id).eq('user_id',userId);if(u.error)throw u.error;onNotice('Publication créée dans ton fil.');await load()}catch(e:any){onNotice('Publication impossible : '+e.message)}finally{setBusy(false)}}
 async function createTournament(){if(!title.trim()||!date)return;if(/\b(mise|pari|parier|argent|casino|loterie|bet|stake|cash)\b/i.test(title+' '+description)){onNotice('Les tournois DEV CONNECT sont sans mise ni argent.');return}await act(()=>supabase!.from('dc_tournaments').insert({creator_id:userId,title:title.trim(),description:description.trim(),starts_at:new Date(date).toISOString(),ends_at:endDate?new Date(endDate).toISOString():null}),'Tournoi créé.');setTitle('');setDescription('')}
 async function enterTournament(id:string){if(!entryName.trim())return;await act(()=>supabase!.from('dc_tournament_entries').insert({tournament_id:id,user_id:userId,entry_name:entryName.trim()}),'Inscription au tournoi confirmée.');setEntryName('')}
 async function saveStatus(){const expires=statusExpires==='never'?null:new Date(Date.now()+(statusExpires==='1h'?3600000:86400000)).toISOString();await act(()=>supabase!.from('dc_member_statuses').upsert({user_id:userId,status:status.trim(),expires_at:expires,updated_at:new Date().toISOString()},{onConflict:'user_id'}),'Statut mis à jour.')}
 async function createNote(){if(!title.trim())return;const r=await act(()=>supabase!.from('dc_shared_notes').insert({owner_id:userId,title:title.trim(),body:noteBody}).select().single(),'Note créée.');if(r?.data)setSelected(r.data.id);setTitle('');setNoteBody('')}
 async function saveNote(id:string,body:string){await act(()=>supabase!.from('dc_shared_notes').update({body,updated_at:new Date().toISOString()}).eq('id',id),'Note enregistrée.')}
 async function inviteNote(id:string){if(!supabase)return;const {data}=await supabase.from('dc_profiles').select('id').eq('username',invite.trim().replace(/^@/,'')).maybeSingle();if(!data){onNotice('Membre introuvable.');return}await act(()=>supabase!.from('dc_shared_note_members').insert({note_id:id,user_id:data.id,added_by:userId}),'Accès à la note partagé.');setInvite('')}
 async function createPortfolio(){if(!title.trim())return;if((url.trim()&&!/^https?:\/\//i.test(url.trim()))||(imageUrl.trim()&&!/^https?:\/\//i.test(imageUrl.trim()))){onNotice('Les liens du portfolio doivent commencer par https:// ou http://.');return}await act(()=>supabase!.from('dc_portfolio_items').insert({user_id:userId,title:title.trim(),description:description.trim(),project_url:url.trim()||null,image_url:imageUrl.trim()||null,visibility:privacy}),'Projet ajouté au portfolio.');setTitle('');setDescription('');setUrl('');setImageUrl('')}
 async function deleteOwn(table:string,id:string){const allowed:Record<string,string>={memory:'dc_memory_wall',portfolio:'dc_portfolio_items',challenge:'dc_community_challenges',tournament:'dc_tournaments',schedule:'dc_scheduled_posts',list:'dc_collab_lists'};const t=allowed[table];if(!t||!supabase)return;await act(()=>supabase!.from(t).delete().eq('id',id), 'Élément supprimé.')}
 const trends=useMemo(()=>{const cutoff=Date.now()-(trendMode==='day'?86400000:7*86400000);const counts=new Map<string,number>();for(const p of rows.posts||[]){if(new Date(p.created_at).getTime()<cutoff)continue;const tags=(String(p.caption||'').match(/#[\p{L}\p{N}_-]{2,}/gu)||[]);for(const t of tags){const k=t.toLowerCase();counts.set(k,(counts.get(k)||0)+1)}}return [...counts.entries()].sort((a,b)=>b[1]-a[1]).slice(0,12)},[rows.posts,trendMode])
 const myQuestions=(rows.questions||[]).filter(q=>q.profile_id===userId)
 const incomingGuestbook=rows.guestbook||[]
 const myStatus=rows.status?.[0]
 const lists=rows.lists||[]
 const notes=rows.notes||[]
 const posts=rows.posts||[]
 const challengeEntries=rows.challengeEntries||[]
 const tournamentEntries=rows.tournamentEntries||[]
 const ownMemories=(rows.memories||[]).filter(m=>m.owner_id===userId)
 const publicMemories=(rows.memories||[]).filter(m=>m.owner_id!==userId)
 const render=()=>{
 switch(tab){
 case 'questions':return <><section style={panel}><h2>Poser une question</h2><input style={input} value={username} onChange={e=>setUsername(e.target.value)} placeholder="@identifiant du destinataire"/><textarea style={input} value={text} onChange={e=>setText(e.target.value)} maxLength={500} placeholder="Ta question…"/><label style={muted}><input type="checkbox" checked={questionAnon} onChange={e=>setQuestionAnon(e.target.checked)}/> Envoyer anonymement</label><button style={primary} disabled={busy||!text.trim()||!username.trim()} onClick={()=>void createQuestion()}>Envoyer la question</button></section><section style={panel}><h2>Questions reçues</h2>{myQuestions.length===0?<p style={muted}>Aucune question pour le moment.</p>:myQuestions.map(q=><article key={q.id} style={{padding:'12px 0',borderBottom:'1px solid #eee'}}><strong>{q.is_anonymous?'Membre anonyme':'Question reçue'}</strong><p>{q.question}</p>{q.answer&&<p><b>Ta réponse :</b> {q.answer}</p>}{!q.answer&&<><textarea style={input} value={answer[q.id]||''} onChange={e=>setAnswer(v=>({...v,[q.id]:e.target.value}))} placeholder="Ta réponse…"/><button style={soft} onClick={()=>void answerQuestion(q.id)}>Répondre</button></>}</article>)}</section></>
 case 'challenges':return <><section style={panel}><h2>Lancer un défi quotidien</h2><p style={muted}>Choisis une activité positive et sans risque. Les défis sont prédéfinis pour garder un cadre bienveillant.</p><select style={input} value={challengeTemplate} onChange={e=>setChallengeTemplate(e.target.value)}>{safeChallengeTemplates.map(x=><option key={x} value={x}>{x}</option>)}</select><label style={muted}>Fin du défi<input style={input} type="date" value={endDate} onChange={e=>setEndDate(e.target.value)}/></label><button style={primary} disabled={busy||!endDate} onClick={()=>void createChallenge()}>Publier le défi</button></section>{(rows.challenges||[]).map(c=><article style={panel} key={c.id}><h3>{c.title}</h3><p>{c.description}</p><small style={muted}>Jusqu’au {c.ends_on}</small>{challengeEntries.some(e=>e.challenge_id===c.id)?(challengeEntries.find(e=>e.challenge_id===c.id)?.completed_at?<p style={muted}>Défi terminé ✓</p>:<button style={soft} onClick={()=>void completeChallenge(c.id)}>Marquer comme terminé</button>):<button style={soft} onClick={()=>{setSelected(c.id);void joinChallenge(c.id)}}>Relever le défi</button>}{c.creator_id===userId&&<button style={soft} onClick={()=>void deleteOwn('challenge',c.id)}>Supprimer</button>}</article>)}</>
 case 'memories':return <><section style={panel}><h2>Ajouter un souvenir</h2><input style={input} value={title} onChange={e=>setTitle(e.target.value)} placeholder="Titre du souvenir"/><textarea style={input} value={text} onChange={e=>setText(e.target.value)} placeholder="Raconte ce moment…"/><input style={input} value={url} onChange={e=>setUrl(e.target.value)} placeholder="Lien image https:// (facultatif)"/><select style={input} value={privacy} onChange={e=>setPrivacy(e.target.value)}><option value="public">Visible par la communauté</option><option value="private">Privé</option></select><button style={primary} onClick={()=>void createMemory()}>Ajouter au mur</button></section><h2>Souvenirs de la communauté</h2>{[...ownMemories,...publicMemories].map(m=><article style={panel} key={m.id}><h3>{m.title}</h3><p>{m.body}</p>{m.media_url&&<a href={m.media_url} target="_blank" rel="noreferrer">Voir le média</a>}<small style={muted}>{new Date(m.created_at).toLocaleDateString('fr-FR')}</small>{m.owner_id===userId&&<button style={soft} onClick={()=>void deleteOwn('memory',m.id)}>Supprimer</button>}</article>)}</>
 case 'lists':return <><section style={panel}><h2>Créer une liste commune</h2><input style={input} value={title} onChange={e=>setTitle(e.target.value)} placeholder="Titre de la liste"/><input style={input} value={description} onChange={e=>setDescription(e.target.value)} placeholder="Description"/><button style={primary} onClick={()=>void createList()}>Créer la liste</button></section><section style={panel}><h2>Mes listes & listes partagées</h2><select style={input} value={selected} onChange={e=>setSelected(e.target.value)}><option value="">Choisir une liste</option>{lists.map(l=><option key={l.id} value={l.id}>{l.title}</option>)}</select>{selected&&<><input style={input} value={listItem} onChange={e=>setListItem(e.target.value)} placeholder="Nouvel élément"/><button style={soft} onClick={()=>void addListItem()}>Ajouter</button><div style={{marginTop:12}}>{(rows.listItems||[]).map(it=><label key={it.id} style={{display:'flex',gap:8,padding:8}}><input type="checkbox" checked={it.is_done} onChange={async e=>{await supabase!.from('dc_collab_list_items').update({is_done:e.target.checked}).eq('id',it.id);await loadListDetails(selected)}}/><span style={{textDecoration:it.is_done?'line-through':'none'}}>{it.content}</span></label>)}</div><input style={input} value={invite} onChange={e=>setInvite(e.target.value)} placeholder="@identifiant à inviter"/><button style={soft} onClick={()=>void inviteListMember()}>Inviter à collaborer</button>{(rows.listMembers||[]).map(m=><p key={m.user_id} style={muted}>Membre : {m.user_id===userId?'toi':m.user_id.slice(0,8)}</p>)}</>}</section></>
 case 'guestbook':return <><section style={panel}><h2>Laisser un mot</h2><input style={input} value={username} onChange={e=>setUsername(e.target.value)} placeholder="@identifiant du profil"/><textarea style={input} value={text} onChange={e=>setText(e.target.value)} placeholder="Un message positif…"/><button style={primary} onClick={()=>void signGuestbook()}>Signer le livre d’or</button><button style={soft} onClick={()=>void viewGuestbook()}>Consulter le livre d’or d’un membre</button>{(rows.publicGuestbook||[]).map(g=><p key={g.id} style={{borderBottom:'1px solid #eee',padding:8}}>{g.message}</p>)}</section><section style={panel}><h2>Messages sur ton profil</h2>{incomingGuestbook.map(g=><article key={g.id} style={{padding:10,borderBottom:'1px solid #eee'}}><p>{g.message}</p><small style={muted}>{new Date(g.created_at).toLocaleDateString('fr-FR')}</small>{!g.approved&&<button style={soft} onClick={()=>void moderateGuestbook(g.id,true)}>Publier</button>}<button style={soft} onClick={()=>void moderateGuestbook(g.id,false)}>Masquer</button></article>)}</section></>
 case 'scheduled':return <><section style={panel}><h2>Préparer une publication</h2><textarea style={input} value={title} onChange={e=>setTitle(e.target.value)} placeholder="Texte de la publication…"/><input style={input} type="datetime-local" value={date} onChange={e=>setDate(e.target.value)}/><button style={primary} onClick={()=>void schedulePost()}>Enregistrer la programmation</button><p style={muted}>La publication sera envoyée automatiquement à l’heure prévue par le service planifié DEV CONNECT. Tu peux aussi la publier immédiatement.</p></section>{(rows.scheduled||[]).map(s=><article style={panel} key={s.id}><p>{s.caption}</p><small style={muted}>{new Date(s.scheduled_for).toLocaleString('fr-FR')} · {s.status}</small>{s.status==='scheduled'&&<><button style={soft} disabled={busy} onClick={()=>void publishScheduled(s)}>Publier maintenant</button><button style={soft} onClick={()=>void deleteOwn('schedule',s.id)}>Annuler</button></>}</article>)}</>
 case 'trends':return <section style={panel}><h2>Tendances communautaires</h2><p style={muted}>Classement calculé à partir des hashtags des publications récentes visibles par DEV CONNECT.</p><select style={input} value={trendMode} onChange={e=>setTrendMode(e.target.value as 'day'|'week')}><option value="day">Dernières 24 heures</option><option value="week">7 derniers jours</option></select>{trends.length?trends.map(([tag,count],i)=><div key={tag} style={{display:'flex',justifyContent:'space-between',padding:10,borderBottom:'1px solid #eee'}}><strong>{i+1}. {tag}</strong><span style={muted}>{count} publication(s)</span></div>):<p style={muted}>Pas encore assez de hashtags sur cette période.</p>}</section>
 case 'tournaments':return <><section style={panel}><h2>Créer un tournoi communautaire</h2><p style={muted}>Tournois de participation et de créativité, sans mise ni argent.</p><input style={input} value={title} onChange={e=>setTitle(e.target.value)} placeholder="Nom du tournoi"/><textarea style={input} value={description} onChange={e=>setDescription(e.target.value)} placeholder="Description et règles"/><label style={muted}>Début<input style={input} type="datetime-local" value={date} onChange={e=>setDate(e.target.value)}/></label><label style={muted}>Fin facultative<input style={input} type="datetime-local" value={endDate} onChange={e=>setEndDate(e.target.value)}/></label><button style={primary} onClick={()=>void createTournament()}>Créer le tournoi</button></section>{(rows.tournaments||[]).map(t=><article style={panel} key={t.id}><h3>{t.title}</h3><p>{t.description}</p><small style={muted}>{new Date(t.starts_at).toLocaleString('fr-FR')} · {t.status}</small>{tournamentEntries.some(e=>e.tournament_id===t.id)?<p style={muted}>Inscription enregistrée.</p>:<><input style={input} value={entryName} onChange={e=>setEntryName(e.target.value)} placeholder="Nom de ton équipe ou participation"/><button style={soft} onClick={()=>void enterTournament(t.id)}>S’inscrire</button></>}{t.creator_id===userId&&<button style={soft} onClick={()=>void deleteOwn('tournament',t.id)}>Supprimer</button>}</article>)}</>
 case 'status':return <section style={panel}><h2>Mon statut personnalisé</h2><input style={input} maxLength={120} value={status} onChange={e=>setStatus(e.target.value)} placeholder="Ex. En train de créer un projet…"/><select style={input} value={statusExpires} onChange={e=>setStatusExpires(e.target.value)}><option value="1h">Expire dans 1 heure</option><option value="24h">Expire dans 24 heures</option><option value="never">Jusqu’à modification</option></select><button style={primary} onClick={()=>void saveStatus()}>Enregistrer le statut</button><button style={soft} onClick={()=>void act(()=>supabase!.from('dc_member_statuses').delete().eq('user_id',userId),'Statut supprimé.')}>Effacer</button><p style={muted}>Statut actuel : {myStatus?.status||'aucun'}</p><h3>Statuts de la communauté</h3>{(rows.communityStatuses||[]).map(s=><p key={s.user_id} style={{padding:8,borderBottom:'1px solid #eee'}}><strong>{s.profile?.display_name||'Membre'}</strong> · {s.status}</p>)}</section>
 case 'notes':return <><section style={panel}><h2>Créer une note partagée</h2><input style={input} value={title} onChange={e=>setTitle(e.target.value)} placeholder="Titre de la note"/><textarea style={input} value={noteBody} onChange={e=>setNoteBody(e.target.value)} placeholder="Contenu…"/><button style={primary} onClick={()=>void createNote()}>Créer la note</button></section>{notes.map(n=><article style={panel} key={n.id}><strong>{n.title}</strong><textarea style={input} defaultValue={n.body} onBlur={e=>{if(e.target.value!==n.body)void saveNote(n.id,e.target.value)}}/><input style={input} value={invite} onChange={e=>setInvite(e.target.value)} placeholder="@identifiant à inviter"/><button style={soft} onClick={()=>void inviteNote(n.id)}>Partager</button></article>)}</>
 case 'portfolio':return <><section style={panel}><h2>Ajouter un projet</h2><input style={input} value={title} onChange={e=>setTitle(e.target.value)} placeholder="Nom du projet"/><textarea style={input} value={description} onChange={e=>setDescription(e.target.value)} placeholder="Description"/><input style={input} value={url} onChange={e=>setUrl(e.target.value)} placeholder="Lien du projet https://"/><input style={input} value={imageUrl} onChange={e=>setImageUrl(e.target.value)} placeholder="Lien image https:// (facultatif)"/><select style={input} value={privacy} onChange={e=>setPrivacy(e.target.value)}><option value="public">Public</option><option value="private">Privé</option></select><button style={primary} onClick={()=>void createPortfolio()}>Ajouter au portfolio</button></section>{(rows.portfolio||[]).map(p=><article style={panel} key={p.id}><h3>{p.title}</h3><p>{p.description}</p>{p.project_url&&<a href={p.project_url} target="_blank" rel="noreferrer">Ouvrir le projet</a>}{p.image_url&&<img src={p.image_url} alt="" style={{maxWidth:'100%',maxHeight:180,display:'block',marginTop:8,borderRadius:8}}/>}{p.user_id===userId&&<button style={soft} onClick={()=>void deleteOwn('portfolio',p.id)}>Supprimer</button>}</article>)}</>
 case 'polls':return <section style={panel}><h2>Sondages & republications</h2><p>Les sondages existants sont gérés dans l’espace de création avancée.</p><button style={primary} onClick={()=>onNavigate('Création avancée')}>Ouvrir les sondages</button><p>Les republications sont disponibles depuis les cartes de publications du fil.</p><button style={soft} onClick={()=>onNavigate('Accueil')}>Ouvrir le fil</button><h3>Sondages récents</h3>{(rows.polls||[]).map(p=><p key={p.id}>{p.question}</p>)}</section>
 }
 }
 return <section style={{padding:'4px 0 24px'}}><div className="eyebrow">DEV CONNECT · ESPACE COMMUNAUTAIRE</div><h1>Créer, partager, <span>participer.</span></h1><p style={muted}>Des outils communautaires avec des accès contrôlés par Supabase.</p><div style={{display:'flex',flexWrap:'wrap',gap:7,marginTop:16}}>{tabs.map(([id,label])=><button key={id} style={{...soft,background:tab===id?'#fff0e5':'#fff',borderColor:tab===id?'#f47b2b':'#e8ddd4'}} onClick={()=>{setTab(id);setTitle('');setText('')}}>{label}</button>)}</div>{render()}<div style={{display:'flex',justifyContent:'flex-end',marginTop:14}}><button style={soft} disabled={busy} onClick={()=>void load()}>Actualiser</button></div></section>
}
