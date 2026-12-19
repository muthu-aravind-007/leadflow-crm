import { useState, type ReactNode } from 'react'
import { Columns3, Eye, Pencil, Trash2 } from 'lucide-react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Bar, BarChart, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { PRIORITIES, SOURCES, STATUSES, day, naira, type Activity, type FollowUp, type Lead, type Status } from './data'
import { useAuth } from './auth'
import { useStore } from './store'
import { TeamPanel } from './team'
import { Badge, Empty, FollowUpForm, LeadForm, Select } from './ui'

const state = (f:FollowUp) => f.done?'Completed':f.date<day()?'Overdue':f.date===day()?'Today':'Upcoming'
const byDate = (a:FollowUp,b:FollowUp) => a.date.localeCompare(b.date)

function Timeline({ items }:{ items:Activity[] }) {
  const { leads } = useStore()
  const sorted = [...items].sort((a,b) => b.at.localeCompare(a.at))
  if (!sorted.length) return <Empty text="No activity yet."/>
  return <ul className="divide-y divide-gray-100">{sorted.map(a => <li key={a.id} className="py-2"><div className="flex justify-between gap-3"><b>{a.type}</b><time className="text-xs text-gray-500">{new Date(a.at).toLocaleString('en-NG',{ dateStyle:'medium',timeStyle:'short' })}</time></div><Link className="font-semibold underline decoration-brand" to={`/leads/${a.leadId}`}>{leads.find(l => l.id===a.leadId)?.name}</Link>: {a.text}</li>)}</ul>
}

const COLORS = ['#F07835','#22252A','#F7B27F','#9CA3AF','#FBD9C2']
function BarCard({ title,data }:{ title:string; data:{ name:string; n:number }[] }) {
  return <section className="card min-w-0"><h2 className="font-bold mb-2">{title}</h2><ResponsiveContainer width="100%" height={220}><BarChart data={data}><XAxis dataKey="name" fontSize={11} interval={0}/><YAxis allowDecimals={false} width={28} fontSize={11}/><Tooltip/><Bar dataKey="n" name="Count" fill="#F07835" radius={[3,3,0,0]}/></BarChart></ResponsiveContainer></section>
}

export function Overview() {
  const { leads,followUps,activities } = useStore()
  const count = (...s:Status[]) => leads.filter(l => s.includes(l.status)).length
  const acts = (t:Activity['type']) => activities.filter(a => a.type===t).length
  const open = followUps.filter(f => !f.done).sort(byDate)
  const metrics:[string,number,string][] = [['Total Leads',leads.length,'/leads'],['New Leads',count('New'),'/leads?status=New'],['Active Opportunities',count('Interested','Meeting Scheduled','Proposal Sent'),'/pipeline'],['Follow-ups Due',open.filter(f => f.date<=day()).length,'/followups'],['Won Deals',count('Won'),'/leads?status=Won']]
  const outreach = [{ name:'Total outreach',n:acts('Email outreach')+acts('LinkedIn message') },{ name:'Email',n:acts('Email outreach') },{ name:'LinkedIn',n:acts('LinkedIn message') },{ name:'Responses',n:acts('Response received') },{ name:'Meetings',n:acts('Meeting scheduled') }]
  const bySource = SOURCES.map(s => ({ name:s,n:leads.filter(l => l.source===s).length })).filter(x => x.n>0)
  return <div className="space-y-4">
    <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">{metrics.map(([label,n,to]) => <Link key={label} to={to} className="card hover:border-brand"><p className="text-gray-600">{label}</p><p className="text-2xl font-bold">{n}</p></Link>)}</div>
    <div className="grid lg:grid-cols-2 gap-4 items-start">
      <div className="min-w-0 space-y-4">
        <BarCard title="Lead pipeline overview" data={STATUSES.map(s => ({ name:s.replace(' Scheduled','').replace(' Sent',''),n:count(s) }))}/>
        <section className="card min-w-0"><h2 className="font-bold mb-2">Leads by source</h2>{bySource.length?<ResponsiveContainer width="100%" height={250}><PieChart><Pie data={bySource} dataKey="n" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={2}>{bySource.map((_,i) => <Cell key={i} fill={COLORS[i%COLORS.length]}/>)}</Pie><Tooltip/><Legend formatter={(v:string) => <span className="text-ink">{v}</span>}/></PieChart></ResponsiveContainer>:<Empty text="No leads yet."/>}</section></div>
      <div className="min-w-0 space-y-4">
        <BarCard title="Outreach performance (sample data)" data={outreach}/>
        <section className="card"><h2 className="font-bold">Follow-ups needing attention</h2>{open.length?open.slice(0,7).map(f => <Link to="/followups" key={f.id} className="flex items-center gap-2 border-b border-gray-100 py-2"><span className="flex-1">{leads.find(l => l.id===f.leadId)?.name}</span><span>{f.date}</span><Badge text={state(f)}/><Badge text={f.priority}/></Link>):<Empty text="Nothing scheduled."/>}</section></div>
      <section className="card lg:col-span-2"><h2 className="font-bold">Recent activity</h2><Timeline items={[...activities].sort((a,b) => b.at.localeCompare(a.at)).slice(0,6)}/></section>
    </div></div>
}

export function Leads() {
  const { leads,deleteLead,nextDate } = useStore()
  const [params,setParams] = useSearchParams()
  const [form,setForm] = useState<Lead|'new'|null>(null)
  const [view,setView] = useState('All leads')
  const [sort,setSort] = useState<{ key:string; dir:number }>({ key:'assigned',dir:-1 })
  const get = (k:string) => params.get(k) ?? ''
  const put = (k:string,v:string) => { const p = new URLSearchParams(params); if (v) p.set(k,v); else p.delete(k); setParams(p,{ replace:true }) }
  const val = (l:Lead,k:string) => k==='next'?nextDate(l.id):String(l[k as keyof Lead])
  const views:[string,(l:Lead)=>boolean][] = [['All leads',() => true],['New',l => l.status==='New'],['Open',l => ['Contacted','Interested','Meeting Scheduled','Proposal Sent'].includes(l.status)],['Won',l => l.status==='Won'],['Lost',l => l.status==='Lost']]
  const rows = leads.filter(views.find(v => v[0]===view)![1]).filter(l => `${l.name} ${l.company} ${l.email}`.toLowerCase().includes(get('q').toLowerCase()) && (['status','source','priority'] as const).every(k => !get(k)||l[k]===get(k))).sort((a,b) => sort.dir*val(a,sort.key).localeCompare(val(b,sort.key)))
  const cols = [['name','Contact name'],['company','Company'],['email','Email'],['phone','Phone'],['source','Lead source'],['status','Status'],['priority','Priority'],['assigned','Assigned date'],['next','Next follow-up']]
  return <div className="space-y-3">
    <div className="flex items-center gap-1 border-b border-gray-300">{views.map(([name,fn]) => <button key={name} aria-pressed={view===name} onClick={() => setView(name)} className={`-mb-px cursor-pointer border-b-2 px-3 py-2 font-semibold ${view===name?'border-brand':'border-transparent text-gray-600 hover:text-ink'}`}>{name} <span className="rounded-full bg-gray-200 px-1.5 text-xs">{leads.filter(fn).length}</span></button>)}<Link to="/pipeline" className="btn ml-auto flex items-center gap-1 !py-1"><Columns3 size={14}/>Board view</Link></div>
    <div className="flex gap-2"><input className="input" placeholder="Search name, company or email" value={get('q')} onChange={e => put('q',e.target.value)}/>
      <Select label="All statuses" options={['',...STATUSES]} value={get('status')} onChange={v => put('status',v)}/><Select label="All sources" options={['',...SOURCES]} value={get('source')} onChange={v => put('source',v)}/><Select label="All priorities" options={['',...PRIORITIES]} value={get('priority')} onChange={v => put('priority',v)}/>
      <button className="btn primary whitespace-nowrap" onClick={() => setForm('new')}>Create lead</button></div>
    <div className="card overflow-x-auto !p-0"><table className="w-full text-xs [&_td]:!px-2 [&_th]:!px-2"><thead><tr>{cols.map(([k,label]) => <th key={k}><button className="font-bold cursor-pointer" onClick={() => setSort({ key:k,dir:sort.key===k?-sort.dir:1 })}>{label}{sort.key===k?(sort.dir>0?' ↑':' ↓'):''}</button></th>)}<th className="sticky right-0 bg-white">Actions</th></tr></thead>
      <tbody>{rows.map(l => <tr key={l.id}><td><Link className="font-bold underline decoration-brand" to={`/leads/${l.id}`}>{l.name}</Link></td><td>{l.company}</td><td>{l.email}</td><td>{l.phone}</td><td>{l.source}</td><td><Badge text={l.status}/></td><td><Badge text={l.priority}/></td><td>{l.assigned}</td><td>{nextDate(l.id)||'None'}</td><td className="sticky right-0 bg-white space-x-1"><Link className="btn inline-block align-middle !px-1.5" title="View" aria-label={`View ${l.name}`} to={`/leads/${l.id}`}><Eye size={14}/></Link><button className="btn align-middle !px-1.5" title="Edit" aria-label={`Edit ${l.name}`} onClick={() => setForm(l)}><Pencil size={14}/></button><DeleteButton compact onConfirm={() => deleteLead(l.id)}/></td></tr>)}</tbody></table>
      {!rows.length && <Empty text="No leads match. Clear the search or filters, or add a lead."/>}</div>
    {form && <LeadForm lead={form==='new'?undefined:form} onClose={() => setForm(null)}/>}
  </div>
}
function DeleteButton({ onConfirm,compact }:{ onConfirm:()=>void; compact?:boolean }) {
  const [sure,setSure] = useState(false)
  return <button title="Delete" aria-label={sure?'Confirm delete':'Delete'} className={`btn ${compact?'align-middle !px-1.5 ':''}${sure?'!bg-red-700 text-white':''}`} onBlur={() => setSure(false)} onClick={e => { e.currentTarget.focus(); if (sure) onConfirm(); else setSure(true) }}>{sure?(compact?'Confirm':'Confirm delete'):compact?<Trash2 size={14}/>:'Delete'}</button>
}

export function LeadDetail() {
  const { id } = useParams(), go = useNavigate()
  const { leads,activities,followUps,setStatus,log,deleteLead,complete,nextDate } = useStore()
  const [modal,setModal] = useState<'edit'|'follow'|null>(null)
  const [tab,setTab] = useState('Activity')
  const [note,setNote] = useState('')
  const l = leads.find(x => x.id===id)
  if (!l) return <Empty text="This lead no longer exists. Choose Leads in the sidebar."/>
  const tabs:[string,Activity['type']|null][] = [['Activity',null],['Notes','Note added'],['Emails','Email outreach'],['LinkedIn','LinkedIn message'],['Meetings','Meeting scheduled']]
  const want = tabs.find(t => t[0]===tab)![1]
  const add = (type:Activity['type']) => { log(l.id,type,note.trim()||`${type} recorded`); setNote('') }
  const prop = (k:string,v:ReactNode) => <div><dt className="text-xs text-gray-500">{k}</dt><dd className="font-semibold break-words">{v}</dd></div>
  const mine = followUps.filter(f => f.leadId===l.id).sort(byDate)
  return <div className="grid items-start gap-4 lg:grid-cols-[17rem_minmax(0,1fr)_18rem]">
    <section className="card space-y-4"><div className="text-center"><span className="mx-auto mb-2 grid size-14 place-items-center rounded-full bg-brand text-xl font-bold">{l.name.split(' ').map(w => w[0]).slice(0,2).join('')}</span><h2 className="text-lg font-bold">{l.name}</h2><p className="text-gray-600">{l.company}</p></div>
      <h3 className="font-bold">About this lead</h3><dl className="space-y-2">{prop('Email',l.email)}{prop('Phone',l.phone)}{prop('Lead source',l.source)}{prop('Priority',<Badge text={l.priority}/>)}{prop('Assigned date',l.assigned)}{prop('Next follow-up',nextDate(l.id)||'None')}</dl>
      <div className="flex gap-2"><button className="btn flex-1" onClick={() => setModal('edit')}>Edit</button><DeleteButton onConfirm={() => { deleteLead(l.id); go('/leads') }}/></div></section>
    <section className="card min-w-0"><div className="mb-3 flex gap-1 border-b border-gray-200">{tabs.map(([name]) => <button key={name} aria-pressed={tab===name} onClick={() => setTab(name)} className={`-mb-px cursor-pointer border-b-2 px-3 py-2 font-semibold ${tab===name?'border-brand':'border-transparent text-gray-600'}`}>{name}</button>)}</div>
      <textarea className="input" placeholder="Write a note, or add a summary to the activity you log" value={note} onChange={e => setNote(e.target.value)}/>
      <div className="my-2 flex flex-wrap gap-2">{(['Email outreach','LinkedIn message','Response received','Meeting scheduled'] as const).map(t => <button key={t} className="btn" onClick={() => add(t)}>Log {t.startsWith('LinkedIn')?t:t.toLowerCase()}</button>)}<button className="btn primary disabled:opacity-40" disabled={!note.trim()} onClick={() => add('Note added')}>Add note</button></div>
      <Timeline items={activities.filter(a => a.leadId===l.id && (!want || a.type===want))}/></section>
    <div className="space-y-4"><section className="card space-y-2"><h3 className="font-bold">Deal</h3><p className="text-xl font-bold">{naira(l.value)}</p><Select label="Stage" options={STATUSES} value={l.status} onChange={s => setStatus(l.id,s as Status)}/></section>
      <section className="card"><div className="mb-1 flex items-center justify-between"><h3 className="font-bold">Follow-ups</h3><button className="btn !py-1" onClick={() => setModal('follow')}>Schedule</button></div>
        {mine.map(f => <div key={f.id} className="flex items-center gap-2 border-t border-gray-100 py-2"><div className="flex-1"><p className="font-semibold">{f.date} by {f.method}</p><p className="text-xs text-gray-600">{f.notes}</p></div><Badge text={state(f)}/>{!f.done && <button className="btn !px-2 !py-1" onClick={() => complete(f)}>Done</button>}</div>)}
        {!mine.length && <Empty text="No follow-ups yet."/>}</section></div>
    {modal==='edit' && <LeadForm lead={l} onClose={() => setModal(null)}/>}{modal==='follow' && <FollowUpForm leadId={l.id} onClose={() => setModal(null)}/>}
  </div>
}

export function Pipeline() {
  const { leads,setStatus,nextDate } = useStore()
  return <div className="flex gap-2 overflow-x-auto pb-3">{STATUSES.map(s => { const col = leads.filter(l => l.status===s); return <section key={s} className="flex-1 min-w-40 rounded-lg bg-gray-200/70 p-2" onDragOver={e => e.preventDefault()} onDrop={e => setStatus(e.dataTransfer.getData('text'),s)}>
    <h2 className="font-bold">{s} ({col.length})</h2><p className="mb-2 text-xs text-gray-600">{naira(col.reduce((t,l) => t+l.value,0))}</p>
    <div className="space-y-2 min-h-24">{col.map(l => <article key={l.id} draggable onDragStart={e => e.dataTransfer.setData('text',l.id)} className="card !p-3 space-y-1 cursor-grab"><Link className="font-bold" to={`/leads/${l.id}`}>{l.name}</Link><p>{l.company}</p><p className="font-semibold">{naira(l.value)}</p><p className="text-xs break-words">{l.source} <Badge text={l.priority}/></p><p className="text-xs text-gray-600">Follow-up: {nextDate(l.id)||'none'}</p><Select label={`Move ${l.name}`} options={STATUSES} value={l.status} onChange={v => setStatus(l.id,v as Status)}/></article>)}{!col.length && <Empty text="Drop a lead here"/>}</div></section> })}</div>
}

export function FollowUps() {
  const { leads,followUps,complete } = useStore()
  const [form,setForm] = useState<FollowUp|'new'|null>(null)
  return <div className="space-y-4"><button className="btn primary" disabled={!leads.length} onClick={() => setForm('new')}>Schedule follow-up</button>
    {['Overdue','Today','Upcoming','Completed'].map(group => { const items = followUps.filter(f => state(f)===group).sort(byDate); return <section key={group} className={`card border-l-4 ${group==='Overdue'?'!border-l-red-600':group==='Today'?'!border-l-amber-500':group==='Completed'?'!border-l-green-600':'!border-l-brand'}`}><h2 className="font-bold">{group} ({items.length})</h2>
      {items.map(f => { const l = leads.find(x => x.id===f.leadId); return <div key={f.id} className="flex items-center gap-3 border-t border-gray-100 py-2"><div className="flex-1"><Link className="font-bold" to={`/leads/${f.leadId}`}>{l?.name}</Link>, {l?.company}<p className="text-gray-600">{f.date} by {f.method}. {f.notes}</p></div><Badge text={f.priority}/><Badge text={state(f)}/><button className="btn" onClick={() => setForm(f)}>Edit / notes</button>{!f.done && <button className="btn" onClick={() => complete(f)}>Mark completed</button>}</div> })}
      {!items.length && <Empty text={`No ${group.toLowerCase()} follow-ups.`}/>}</section> })}
    {form && <FollowUpForm item={form==='new'?undefined:form} onClose={() => setForm(null)}/>}</div>
}

export function Activities() { const { activities } = useStore(); return <section className="card"><Timeline items={activities}/></section> }

export function Settings() {
  const { reset } = useStore()
  const { user,signOut } = useAuth()
  const [sure,setSure] = useState(false)
  return <div className="max-w-3xl space-y-4">
    <section className="card flex flex-wrap items-center gap-3"><div className="flex-1"><h2 className="font-bold">Your account</h2><p>{user?.name}, {user?.email}</p><p className="text-gray-600">{user?.role}, signed in with {user?.provider==='google'?'Google (demo)':'password'}</p></div><button className="btn" onClick={signOut}>Sign out</button></section>
    <TeamPanel/>
    <section className="card space-y-3"><h2 className="font-bold">Demo data</h2><p>Data is saved only in this browser. Reminders are calculated inside the app. No emails or messages are sent.</p>
      <button className="btn" onClick={() => { if (sure) reset(); setSure(!sure) }}>{sure?'Confirm: replace all data with samples':'Reset demo data'}</button></section></div>
}