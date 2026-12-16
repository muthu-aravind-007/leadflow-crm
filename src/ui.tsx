import { useState, type FormEvent, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { METHODS, PRIORITIES, SOURCES, STATUSES, day, type FollowUp, type Lead } from './data'
import { useStore } from './store'

export const Badge = ({ text }:{ text:string }) => <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${text==='High'||text==='Overdue'?'bg-red-100 text-red-800':text==='Medium'||text==='Today'?'bg-amber-100 text-amber-800':text==='Won'||text==='Completed'?'bg-green-100 text-green-800':'bg-gray-100 text-gray-700'}`}>{text}</span>
export const Empty = ({ text }:{ text:string }) => <p className="py-6 text-center text-gray-500">{text}</p>
export const Select = ({ value,options,onChange,label }:{ value:string; options:readonly string[]; onChange:(v:string)=>void; label:string }) =>
  <select aria-label={label} className="input" value={value} onChange={e => onChange(e.target.value)}>{options.map(o => <option key={o} value={o}>{o||label}</option>)}</select>
export const Modal = ({ title,onClose,children }:{ title:string; onClose:()=>void; children:ReactNode }) =>
  <div className="fixed inset-0 z-20 grid place-items-center bg-black/40 p-4"><div role="dialog" aria-label={title} className="card w-full max-w-lg max-h-full overflow-auto"><div className="mb-3 flex justify-between"><h2 className="text-lg font-bold">{title}</h2><button aria-label="Close" className="cursor-pointer" onClick={onClose}><X size={18}/></button></div>{children}</div></div>
const Field = ({ label,children }:{ label:string; children:ReactNode }) => <label className="block font-semibold">{label}{children}</label>

export function LeadForm({ lead,onClose }:{ lead?:Lead; onClose:()=>void }) {
  const { saveLead } = useStore()
  const [v,set] = useState<Lead>(lead ?? { id:'',name:'',company:'',email:'',phone:'',source:'LinkedIn',status:'New',priority:'Medium',value:0,assigned:day() })
  const [error,setError] = useState('')
  const input = (k:'name'|'company'|'email'|'phone'|'assigned',label:string,type='text') => <Field label={label}><input className="input" type={type} value={v[k]} onChange={e => set({ ...v,[k]:e.target.value })}/></Field>
  const pick = (k:'source'|'status'|'priority',label:string,options:readonly string[]) => <Field label={label}><Select label={label} options={options} value={v[k]} onChange={x => set({ ...v,[k]:x })}/></Field>
  const submit = (e:FormEvent) => { e.preventDefault()
    if (!v.name.trim()||!v.company.trim()) return setError('Enter a contact name and company.')
    if (!/^\S+@\S+\.\S+$/.test(v.email)) return setError('Enter a valid email address.')
    if (v.phone.replace(/\D/g,'').length<7) return setError('Enter a phone number with at least 7 digits.')
    if (!(v.value>=0)||!v.assigned) return setError('Enter a deal value of 0 or more and an assigned date.')
    saveLead(v); onClose() }
  return <Modal title={lead?'Edit lead':'Add lead'} onClose={onClose}><form noValidate onSubmit={submit} className="grid grid-cols-2 gap-3">
    {input('name','Contact name')}{input('company','Company')}{input('email','Email','email')}{input('phone','Phone','tel')}
    {pick('source','Lead source',SOURCES)}{pick('status','Status',STATUSES)}{pick('priority','Priority',PRIORITIES)}
    <Field label="Deal value (₦)"><input className="input" type="number" min="0" value={v.value||''} onChange={e => set({ ...v,value:Number(e.target.value) })}/></Field>
    {input('assigned','Assigned date','date')}
    {error && <p role="alert" className="col-span-2 text-red-700">{error}</p>}
    <button className="btn primary col-span-2">Save lead</button></form></Modal>
}
export function FollowUpForm({ item,leadId,onClose }:{ item?:FollowUp; leadId?:string; onClose:()=>void }) {
  const { leads,saveFollowUp } = useStore()
  const [v,set] = useState<FollowUp>(item ?? { id:'',leadId:leadId ?? leads[0]?.id ?? '',date:day(1),method:'Email',priority:leads.find(l => l.id===leadId)?.priority ?? 'Medium',notes:'',done:false })
  return <Modal title={item?'Edit follow-up':'Schedule follow-up'} onClose={onClose}><form className="space-y-3" onSubmit={e => { e.preventDefault(); saveFollowUp(v); onClose() }}>
    <Field label="Lead"><select required className="input" value={v.leadId} onChange={e => set({ ...v,leadId:e.target.value })}>{leads.map(l => <option key={l.id} value={l.id}>{l.name}, {l.company}</option>)}</select></Field>
    <Field label="Date"><input required type="date" className="input" value={v.date} onChange={e => set({ ...v,date:e.target.value })}/></Field>
    <Field label="Contact method"><Select label="Method" options={METHODS} value={v.method} onChange={x => set({ ...v,method:x as FollowUp['method'] })}/></Field>
    <Field label="Priority"><Select label="Priority" options={PRIORITIES} value={v.priority} onChange={x => set({ ...v,priority:x as FollowUp['priority'] })}/></Field>
    <Field label="Notes"><textarea className="input" value={v.notes} onChange={e => set({ ...v,notes:e.target.value })}/></Field>
    <button className="btn primary w-full">Save follow-up</button></form></Modal>
}