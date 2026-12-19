import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { useToast } from './toast'

export type Role = 'Admin'|'Member'
export interface User { id:string; name:string; email:string; password:string; role:Role; provider:'password'|'google' }
export interface Invite { token:string; email:string; role:Role; at:string; accepted:boolean }
interface AuthData { users:User[]; invites:Invite[]; session:string|null }

const KEY = 'leadflow-auth-v1'
// Prototype only: accounts and passwords live in this browser's LocalStorage. Not secure.
const demoUser:User = { id:'u0', name:'Daniel', email:'daniel@demo.example', password:'demo1234', role:'Admin', provider:'password' }
const load = ():AuthData => { try { const d = JSON.parse(localStorage.getItem(KEY) ?? ''); if (d?.users) return d } catch { /* first visit */ } return { users:[demoUser], invites:[], session:null } }
const uid = () => crypto.randomUUID?.() ?? Math.random().toString(36).slice(2)
const norm = (s:string) => s.trim().toLowerCase()
export const isEmail = (s:string) => /^[\w.+-]+@[\w-]+\.[\w.-]+$/.test(s.trim())
const enc = (o:object) => btoa(JSON.stringify(o)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')
export const decodeInvite = (token:string):{ email:string; role:Role }|null => {
  try { const o = JSON.parse(atob(token.replace(/-/g,'+').replace(/_/g,'/'))); return typeof o?.email==='string' && (o.role==='Admin'||o.role==='Member') ? { email:o.email,role:o.role } : null } catch { return null }
}

function useAuthData() {
  const toast = useToast()
  const [d,setD] = useState(load)
  useEffect(() => { try { localStorage.setItem(KEY,JSON.stringify(d)) } catch { /* storage blocked */ } },[d])
  const user = d.users.find(u => u.id===d.session) ?? null
  const start = (u:User) => setD(x => ({ ...x, users:x.users.some(y => y.id===u.id)?x.users:[...x.users,u], session:u.id }))
  const signIn = (email:string,password:string) => {
    const u = d.users.find(x => x.email===norm(email) && x.provider==='password' && x.password===password)
    if (!u) return 'Incorrect email or password.'
    start(u); return ''
  }
  const signUp = (name:string,email:string,password:string) => {
    if (d.users.some(x => x.email===norm(email))) return 'An account with this email already exists. Sign in instead.'
    start({ id:uid(),name:name.trim(),email:norm(email),password,role:'Admin',provider:'password' }); return ''
  }
  const googleSignIn = (name:string,email:string) => start(d.users.find(x => x.email===norm(email)) ?? { id:uid(),name,email:norm(email),password:'',role:'Admin',provider:'google' })
  const signOut = () => { setD(x => ({ ...x,session:null })); toast('You have been signed out') }
  const invite = (email:string,role:Role):{ error?:string; token?:string } => {
    const e = norm(email)
    if (d.users.some(x => x.email===e)) return { error:'This person is already on the team.' }
    if (d.invites.some(i => i.email===e && !i.accepted)) return { error:'An invitation for this email is already pending.' }
    const token = enc({ email:e,role,n:uid() })
    setD(x => ({ ...x, invites:[...x.invites,{ token,email:e,role,at:new Date().toISOString(),accepted:false }] }))
    toast('Invitation link created'); return { token }
  }
  const revoke = (token:string) => { setD(x => ({ ...x,invites:x.invites.filter(i => i.token!==token) })); toast('Invitation revoked') }
  const removeUser = (id:string) => { setD(x => ({ ...x,users:x.users.filter(u => u.id!==id) })); toast('Team member removed') }
  const acceptInvite = (token:string,name:string,password:string,viaGoogle:boolean) => {
    const inv = decodeInvite(token)
    if (!inv) return 'This invitation link is not valid.'
    if (d.users.some(x => x.email===inv.email)) return 'An account with this email already exists. Please sign in.'
    const u:User = { id:uid(),name:name.trim(),email:inv.email,password:viaGoogle?'':password,role:inv.role,provider:viaGoogle?'google':'password' }
    setD(x => ({ ...x, users:[...x.users,u], invites:x.invites.map(v => v.token===token?{ ...v,accepted:true }:v), session:u.id }))
    return ''
  }
  return { user, users:d.users, invites:d.invites, signIn, signUp, googleSignIn, signOut, invite, revoke, removeUser, acceptInvite }
}
const Ctx = createContext<ReturnType<typeof useAuthData>|null>(null)
export const AuthProvider = ({ children }:{ children:ReactNode }) => <Ctx.Provider value={useAuthData()}>{children}</Ctx.Provider>
export const useAuth = () => useContext(Ctx)!