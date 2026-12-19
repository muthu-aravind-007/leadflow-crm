import { useState } from 'react'
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { ActivityType } from './data'
import { useStore } from './store'

type Period = 'Daily'|'Weekly'|'Monthly'
const PERIODS:Period[] = ['Daily','Weekly','Monthly']
const METRICS:[string,ActivityType][] = [['Leads added','Lead created'],['Emails sent','Email outreach'],['LinkedIn messages','LinkedIn message'],['Responses','Response received'],['Meetings booked','Meeting scheduled'],['Follow-ups done','Follow-up completed']]
const PREVIOUS = { Daily:'yesterday',Weekly:'last week',Monthly:'last month' }
const BUCKETS = { Daily:7,Weekly:8,Monthly:6 }

// start of the day, Monday-based week or calendar month, `back` periods ago
function startOf(p:Period,back:number) {
  const d = new Date(); d.setHours(0,0,0,0)
  if (p==='Daily') d.setDate(d.getDate()-back)
  else if (p==='Weekly') d.setDate(d.getDate()-((d.getDay()+6)%7)-7*back)
  else { d.setDate(1); d.setMonth(d.getMonth()-back) }
  return d
}
function endOf(p:Period,s:Date) { const e = new Date(s); if (p==='Daily') e.setDate(e.getDate()+1); else if (p==='Weekly') e.setDate(e.getDate()+7); else e.setMonth(e.getMonth()+1); return e }
const short = (d:Date) => d.toLocaleDateString('en-GB',{ day:'numeric',month:'short' })
const label = (p:Period,s:Date) => p==='Monthly' ? s.toLocaleDateString('en-GB',{ month:'short',year:'2-digit' }) : short(s)
const range = (p:Period,s:Date) => { const last = new Date(endOf(p,s)); last.setDate(last.getDate()-1); return p==='Daily' ? s.toLocaleDateString('en-GB',{ weekday:'long',day:'numeric',month:'short' }) : `${short(s)} to ${short(last)}` }

function Delta({ cur,prev }:{ cur:number; prev:number }) {
  if (!prev && !cur) return <span className="text-gray-500">No change</span>
  if (!prev) return <span className="font-semibold text-green-700">New activity</span>
  const pct = Math.round((cur-prev)/prev*100), Icon = pct>0?ArrowUpRight:pct<0?ArrowDownRight:Minus
  return <span className={`inline-flex items-center gap-0.5 font-semibold ${pct>0?'text-green-700':pct<0?'text-red-700':'text-gray-500'}`}><Icon size={14}/>{pct>0?'+':pct<0?'-':''}{Math.abs(pct)}%</span>
}

export function Reports() {
  const { activities } = useStore()
  const [p,setP] = useState<Period>('Weekly')
  const stamps = activities.map(a => ({ t:new Date(a.at).getTime(),type:a.type }))
  const elapsed = Date.now()-startOf(p,0).getTime()
  // the previous period is cut at the same elapsed time, so the comparison is fair
  const count = (type:ActivityType|null,back:number,aligned=false) => { const s = startOf(p,back), e = aligned && back===1 ? new Date(s.getTime()+elapsed) : endOf(p,s); return stamps.filter(a => a.t>=s.getTime() && a.t<e.getTime() && (!type || a.type===type)).length }
  const rows = [['Total activities',null] as [string,ActivityType|null],...METRICS].map(([name,type]) => ({ name,cur:count(type,0,true),prev:count(type,1,true) }))
  const trend = Array.from({ length:BUCKETS[p] },(_,i) => { const back = BUCKETS[p]-1-i; return { name:label(p,startOf(p,back)),Total:count(null,back),Emails:count('Email outreach',back),LinkedIn:count('LinkedIn message',back),Responses:count('Response received',back) } })
  const s0 = startOf(p,0), s1 = startOf(p,1)
  return <div className="space-y-4">
    <section className="card flex flex-wrap items-center gap-4"><div role="group" aria-label="Frequency" className="flex overflow-hidden rounded-md border border-gray-300">
      {PERIODS.map(x => <button key={x} aria-pressed={p===x} onClick={() => setP(x)} className={`cursor-pointer px-4 py-1.5 font-semibold ${p===x?'bg-ink text-white':'bg-white hover:bg-gray-50'}`}>{x}</button>)}</div>
      <p className="flex-1"><b>{range(p,s0)}</b> compared with <b>{range(p,s1)}</b><br/><span className="text-gray-600">Compared over the same elapsed time in each period. Based on sample activity.</span></p></section>
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{rows.map(r => <div key={r.name} className="card"><p className="text-gray-600">{r.name}</p><p className="text-2xl font-bold">{r.cur}</p><p className="text-xs"><Delta cur={r.cur} prev={r.prev}/> <span className="text-gray-500">vs {PREVIOUS[p]} ({r.prev})</span></p></div>)}</div>
    <div className="grid gap-4 lg:grid-cols-2">
      <section className="card min-w-0"><h2 className="mb-2 font-bold">Current vs previous {p==='Daily'?'day':p==='Weekly'?'week':'month'}</h2><ResponsiveContainer width="100%" height={260}><BarChart data={rows.slice(1).map(r => ({ name:r.name.replace(' messages','').replace(' booked','').replace(' done',''),Current:r.cur,Previous:r.prev }))}><CartesianGrid vertical={false} stroke="#eee"/><XAxis dataKey="name" fontSize={11} interval={0}/><YAxis allowDecimals={false} width={28} fontSize={11}/><Tooltip/><Legend/><Bar dataKey="Current" fill="#F07835" radius={[3,3,0,0]}/><Bar dataKey="Previous" fill="#9CA3AF" radius={[3,3,0,0]}/></BarChart></ResponsiveContainer></section>
      <section className="card min-w-0"><h2 className="mb-2 font-bold">{p} trend</h2><ResponsiveContainer width="100%" height={260}><LineChart data={trend}><CartesianGrid vertical={false} stroke="#eee"/><XAxis dataKey="name" fontSize={11}/><YAxis allowDecimals={false} width={28} fontSize={11}/><Tooltip/><Legend/><Line dataKey="Total" stroke="#F07835" strokeWidth={2.5} dot={{ r:3 }}/><Line dataKey="Emails" stroke="#22252A" dot={false}/><Line dataKey="LinkedIn" stroke="#9CA3AF" dot={false}/><Line dataKey="Responses" stroke="#16a34a" dot={false}/></LineChart></ResponsiveContainer></section></div>
    <section className="card overflow-x-auto !p-0"><table className="w-full"><thead><tr><th>Activity</th><th>This {p==='Daily'?'day':p==='Weekly'?'week':'month'}</th><th>Previous</th><th>Change</th></tr></thead>
      <tbody>{rows.map(r => <tr key={r.name}><td className="font-semibold">{r.name}</td><td>{r.cur}</td><td>{r.prev}</td><td><Delta cur={r.cur} prev={r.prev}/></td></tr>)}</tbody></table></section>
  </div>
}