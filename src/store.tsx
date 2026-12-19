import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { useToast } from './toast'
import { seed, type ActivityType, type Data, type FollowUp, type Lead, type Status } from './data'

const KEY = 'leadflow-v3'
const load = (): Data => { try { const d = JSON.parse(localStorage.getItem(KEY) ?? ''); if (d?.leads) return d } catch { /* first visit */ } return seed() }
const uid = () => crypto.randomUUID?.() ?? Math.random().toString(36).slice(2)
const entry = (leadId:string,type:ActivityType,text:string) => ({ id:uid(), leadId, type, text, at:new Date().toISOString() })

function useData() {
  const [data,setData] = useState(load)
  const toast = useToast()
  const [scheduleFor,setScheduleFor] = useState<string|null>(null)
  useEffect(() => { try { localStorage.setItem(KEY,JSON.stringify(data)) } catch { /* storage full or blocked */ } },[data])
  const logRaw = (leadId:string,type:ActivityType,text:string) => setData(d => ({ ...d, activities:[...d.activities,entry(leadId,type,text)] }))
  const saveLead = (lead:Lead) => {
    const old = data.leads.find(l => l.id===lead.id), id = lead.id || uid()
    setData(d => ({ ...d,
      leads: old ? d.leads.map(l => l.id===id?lead:l) : [{ ...lead,id },...d.leads],
      activities: !old ? [...d.activities,entry(id,'Lead created',`${lead.name} added from ${lead.source}`)]
        : old.status!==lead.status ? [...d.activities,entry(id,'Stage changed',`${old.status} → ${lead.status}`)] : d.activities }))
    toast(!old ? 'Lead added' : old.status!==lead.status ? `Stage updated to ${lead.status}` : 'Lead updated')
    if (old?.status!==lead.status && (lead.status==='Contacted'||lead.status==='Interested')) setScheduleFor(id)
  }
  const setStatus = (id:string,status:Status) => { const l = data.leads.find(x => x.id===id); if (l && l.status!==status) saveLead({ ...l,status }) }
  const delLead = (id:string) => setData(d => ({ leads:d.leads.filter(l => l.id!==id), followUps:d.followUps.filter(f => f.leadId!==id), activities:d.activities.filter(a => a.leadId!==id) }))
  const saveFU = (f:FollowUp) => setData(d => ({ ...d, followUps: f.id ? d.followUps.map(x => x.id===f.id?f:x) : [...d.followUps,{ ...f,id:uid() }] }))
  const completeFU = (f:FollowUp) => setData(d => ({ ...d, followUps:d.followUps.map(x => x.id===f.id?{ ...x,done:true }:x), activities:[...d.activities,entry(f.leadId,'Follow-up completed',`${f.method}: ${f.notes||'completed'}`)] }))
  const nextDate = (leadId:string) => data.followUps.filter(f => f.leadId===leadId && !f.done).map(f => f.date).sort()[0] ?? ''
  const resetData = () => setData(seed())
  const log = (leadId:string,type:ActivityType,text:string) => { logRaw(leadId,type,text); toast('Activity added') }
  const deleteLead = (id:string) => { delLead(id); toast('Lead deleted') }
  const saveFollowUp = (f:FollowUp) => { saveFU(f); toast(f.id ? 'Follow-up updated' : 'Follow-up scheduled') }
  const complete = (f:FollowUp) => { completeFU(f); toast('Follow-up marked as completed') }
  const reset = () => { resetData(); toast('Demo data reset') }
  return { ...data, saveLead, setStatus, deleteLead, saveFollowUp, complete, log, nextDate, reset, scheduleFor, setScheduleFor }
}
const Ctx = createContext<ReturnType<typeof useData>|null>(null)
export const StoreProvider = ({ children }:{ children:ReactNode }) => <Ctx.Provider value={useData()}>{children}</Ctx.Provider>
export const useStore = () => useContext(Ctx)!