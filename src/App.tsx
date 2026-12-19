import { useState } from 'react'
import { Navigate, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { Activity, Bell, CalendarCheck, Columns3, LayoutDashboard, LogOut, Plus, Settings as Cog, TrendingUp, Users } from 'lucide-react'
import { day } from './data'
import { useAuth } from './auth'
import { useStore } from './store'
import { FollowUpForm, LeadForm } from './ui'
import { Reports } from './reports'
import { AcceptInvite, Login, Signup } from './authPages'
import { Activities, FollowUps, LeadDetail, Leads, Overview, Pipeline, Settings } from './pages'

const nav = [['/','Overview',LayoutDashboard],['/leads','Leads',Users],['/pipeline','Sales Pipeline',Columns3],['/followups','Follow-ups',CalendarCheck],['/reports','Reports',TrendingUp],['/activities','Activities',Activity],['/settings','Settings',Cog]] as const
const Avatar = ({ name }:{ name:string }) => <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand font-bold text-ink">{name[0]?.toUpperCase()}</span>

function Shell() {
  const { pathname } = useLocation(), go = useNavigate()
  const { user,signOut } = useAuth()
  const { followUps,leads,scheduleFor,setScheduleFor } = useStore()
  const [q,setQ] = useState('')
  const [bell,setBell] = useState(false)
  const [menu,setMenu] = useState(false)
  const [create,setCreate] = useState<'lead'|'follow'|null>(null)
  const due = followUps.filter(f => !f.done && f.date<=day(2)).sort((a,b) => a.date.localeCompare(b.date))
  const title = nav.find(n => n[0]!=='/' && pathname.startsWith(n[0]))?.[1] ?? 'Overview'
  return <div className="flex min-h-screen">
    <aside className="sticky top-0 flex h-screen w-16 md:w-56 shrink-0 flex-col bg-ink p-3 text-gray-300">
      <div className="hidden md:block mb-5"><p className="text-lg font-bold text-white">LeadFlow CRM</p><p className="text-xs">Simple CRM for smarter outreach.</p></div>
      <nav className="space-y-1">{nav.map(([to,label,Icon]) => <NavLink key={to} to={to} end={to==='/'} title={label} className={({ isActive }) => `flex gap-3 rounded-md px-3 py-2 ${isActive?'bg-white/10 text-white':'hover:bg-white/5'}`}><Icon size={18} className="shrink-0"/><span className="hidden md:inline">{label}</span></NavLink>)}</nav>
      <NavLink to="/settings" className="mt-auto flex items-center gap-2"><Avatar name={user?.name ?? '?'}/><span className="hidden md:block truncate">{user?.name}<br/><span className="text-xs">{user?.role}</span></span></NavLink></aside>
    <div className="flex-1 min-w-0">
      <header className="relative flex items-center gap-4 border-b border-gray-200 bg-white px-5 py-3"><h1 className="flex-1 text-lg font-bold">{title}</h1>
        <form onSubmit={e => { e.preventDefault(); go(`/leads?q=${encodeURIComponent(q)}`); setQ('') }}><input className="input !w-64" aria-label="Search all leads" placeholder="Search leads, then press Enter" value={q} onChange={e => setQ(e.target.value)}/></form>
        <button aria-label={`${due.length} reminders`} className="relative cursor-pointer" onClick={() => setBell(!bell)}><Bell size={20}/>{due.length>0 && <span className="absolute -top-2 -right-2 rounded-full bg-red-700 px-1 text-xs text-white">{due.length}</span>}</button>
        <div className="relative"><button className="btn primary flex items-center gap-1" aria-haspopup="menu" onClick={() => setMenu(!menu)}><Plus size={16}/>Create</button>{menu && <div role="menu" className="card absolute right-0 top-11 z-10 w-40 !p-1">{([['lead','Lead'],['follow','Follow-up']] as const).map(([k,t]) => <button key={k} role="menuitem" className="block w-full cursor-pointer rounded px-3 py-2 text-left font-semibold hover:bg-gray-100" onClick={() => { setCreate(k); setMenu(false) }}>{t}</button>)}</div>}</div>
        <Avatar name={user?.name ?? '?'}/><button aria-label="Sign out" title="Sign out" className="cursor-pointer" onClick={signOut}><LogOut size={18}/></button>
        {bell && <div className="card absolute right-4 top-14 z-10 w-72 max-h-80 overflow-auto"><b>Reminders (next 2 days and overdue)</b>{due.map(f => <NavLink key={f.id} to="/followups" onClick={() => setBell(false)} className="block border-t border-gray-100 py-2">{leads.find(l => l.id===f.leadId)?.name}: {f.date<day()?'overdue since':'due'} {f.date}</NavLink>)}{!due.length && <p>You’re all caught up.</p>}</div>}</header>
      <main className="p-5" onClick={() => setBell(false)}><Routes><Route path="/leads" element={<Leads/>}/><Route path="/leads/:id" element={<LeadDetail/>}/><Route path="/pipeline" element={<Pipeline/>}/><Route path="/followups" element={<FollowUps/>}/><Route path="/reports" element={<Reports/>}/><Route path="/activities" element={<Activities/>}/><Route path="/settings" element={<Settings/>}/><Route path="*" element={<Overview/>}/></Routes></main></div>
    {create==='lead' && <LeadForm onClose={() => setCreate(null)}/>}{create==='follow' && leads.length>0 && <FollowUpForm onClose={() => setCreate(null)}/>}
    {scheduleFor && <FollowUpForm leadId={scheduleFor} onClose={() => setScheduleFor(null)}/>}
  </div>
}

export default function App() {
  const { user } = useAuth()
  return <Routes>
    <Route path="/login" element={user ? <Navigate to="/" replace/> : <Login/>}/>
    <Route path="/signup" element={user ? <Navigate to="/" replace/> : <Signup/>}/>
    <Route path="/invite/:token" element={<AcceptInvite/>}/>
    <Route path="*" element={user ? <Shell/> : <Navigate to="/login" replace/>}/>
  </Routes>
}