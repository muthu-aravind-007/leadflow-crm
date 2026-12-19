import { createContext, useContext, useState, type ReactNode } from 'react'
import { CheckCircle2, XCircle } from 'lucide-react'

type Push = (message:string, kind?:'ok'|'error') => void
const Ctx = createContext<Push>(() => {})
export const useToast = () => useContext(Ctx)

export function ToastProvider({ children }:{ children:ReactNode }) {
  const [items,setItems] = useState<{ id:number; message:string; kind:'ok'|'error' }[]>([])
  const push:Push = (message,kind='ok') => {
    const id = Date.now()+Math.random()
    setItems(x => [...x,{ id,message,kind }])
    setTimeout(() => setItems(x => x.filter(t => t.id!==id)),3500)
  }
  return <Ctx.Provider value={push}>{children}
    <div role="status" aria-live="polite" className="fixed bottom-5 right-5 z-50 space-y-2">{items.map(t =>
      <div key={t.id} className="flex items-center gap-2 rounded-lg bg-ink px-4 py-3 font-semibold text-white shadow-lg">
        {t.kind==='ok' ? <CheckCircle2 size={18} className="text-green-400"/> : <XCircle size={18} className="text-red-400"/>}{t.message}</div>)}</div></Ctx.Provider>
}