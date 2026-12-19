import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { decodeInvite, isEmail, useAuth } from './auth'
import { Modal } from './ui'

type Acct = { name:string; email:string }
const GOOGLE_DEMO:Acct[] = [{ name:'Daniel Okoro',email:'daniel.okoro@gmail.com' },{ name:'Amaka Eze',email:'amaka.eze@gmail.com' }]
const Field = ({ label,children }:{ label:string; children:ReactNode }) => <label className="block font-semibold">{label}{children}</label>

const GLogo = () => <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.5-4.1 7-10.2 7-17.6z"/><path fill="#FBBC05" d="M10.5 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.2.8-4.7l-7.9-6.1C.9 16.4 0 20.1 0 24s.9 7.6 2.6 10.8l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/></svg>

function GoogleButton({ label,accounts,onPick }:{ label:string; accounts:Acct[]; onPick:(a:Acct)=>void }) {
  const [open,setOpen] = useState(false)
  return <><button type="button" className="btn flex w-full items-center justify-center gap-2" onClick={() => setOpen(true)}><GLogo/>{label}</button>
    {open && <Modal title="Choose an account" onClose={() => setOpen(false)}>
      <p className="mb-3 text-gray-600">Demo only: this imitates Google’s account chooser. No real Google account is used.</p>
      <div className="space-y-2">{accounts.map(a => <button key={a.email} className="btn flex w-full items-center gap-3 text-left" onClick={() => { setOpen(false); onPick(a) }}>
        <span className="grid size-8 place-items-center rounded-full bg-gray-200 font-bold">{a.name[0]}</span><span>{a.name}<br/><span className="font-normal text-gray-600">{a.email}</span></span></button>)}</div></Modal>}</>
}
const Or = () => <p className="text-center text-xs text-gray-500">or</p>

function AuthLayout({ title,sub,children }:{ title:string; sub:string; children:ReactNode }) {
  return <div className="grid min-h-screen place-items-center p-4"><div className="w-full max-w-sm">
    <div className="mb-5 text-center"><p className="text-2xl font-bold">LeadFlow <span className="text-brand">CRM</span></p><p className="text-gray-600">Simple CRM for smarter outreach.</p></div>
    <div className="card space-y-4 !p-6"><div><h1 className="text-lg font-bold">{title}</h1><p className="text-gray-600">{sub}</p></div>{children}</div></div></div>
}

export function Login() {
  const { signIn,googleSignIn } = useAuth()
  const [email,setEmail] = useState(''), [password,setPassword] = useState(''), [error,setError] = useState('')
  const submit = (e:FormEvent) => { e.preventDefault(); if (!isEmail(email)||!password) return setError('Enter your email address and password.'); setError(signIn(email,password)) }
  return <AuthLayout title="Sign in" sub="Welcome back. Sign in to your workspace.">
    <form noValidate onSubmit={submit} className="space-y-3">
      <Field label="Email"><input className="input" type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)}/></Field>
      <Field label="Password"><input className="input" type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)}/></Field>
      {error && <p role="alert" className="text-red-700">{error}</p>}
      <button className="btn primary w-full">Sign in</button></form>
    <Or/><GoogleButton label="Continue with Google" accounts={GOOGLE_DEMO} onPick={a => googleSignIn(a.name,a.email)}/>
    <div className="rounded-md bg-gray-50 p-3 text-xs text-gray-600">Demo account: daniel@demo.example / demo1234 <button type="button" className="ml-1 font-bold underline decoration-brand" onClick={() => { setEmail('daniel@demo.example'); setPassword('demo1234') }}>Fill in</button></div>
    <p className="text-center">New here? <Link className="font-bold underline decoration-brand" to="/signup">Create an account</Link></p></AuthLayout>
}

export function Signup() {
  const { signUp,googleSignIn } = useAuth()
  const [name,setName] = useState(''), [email,setEmail] = useState(''), [password,setPassword] = useState(''), [error,setError] = useState('')
  const submit = (e:FormEvent) => { e.preventDefault()
    if (!name.trim()) return setError('Enter your name.')
    if (!isEmail(email)) return setError('Enter a valid email address.')
    if (password.length<8) return setError('Use a password with at least 8 characters.')
    setError(signUp(name,email,password)) }
  return <AuthLayout title="Create your account" sub="Start managing leads in minutes.">
    <GoogleButton label="Sign up with Google" accounts={GOOGLE_DEMO} onPick={a => googleSignIn(a.name,a.email)}/><Or/>
    <form noValidate onSubmit={submit} className="space-y-3">
      <Field label="Full name"><input className="input" autoComplete="name" value={name} onChange={e => setName(e.target.value)}/></Field>
      <Field label="Email"><input className="input" type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)}/></Field>
      <Field label="Password (8+ characters)"><input className="input" type="password" autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)}/></Field>
      {error && <p role="alert" className="text-red-700">{error}</p>}
      <button className="btn primary w-full">Create account</button></form>
    <p className="text-center">Already have an account? <Link className="font-bold underline decoration-brand" to="/login">Sign in</Link></p></AuthLayout>
}

export function AcceptInvite() {
  const { token = '' } = useParams(), go = useNavigate()
  const { acceptInvite } = useAuth()
  const inv = decodeInvite(token)
  const [name,setName] = useState(''), [password,setPassword] = useState(''), [error,setError] = useState('')
  if (!inv) return <AuthLayout title="Invitation not valid" sub="This link is incomplete or has been changed."><Link className="btn primary block text-center" to="/login">Go to sign in</Link></AuthLayout>
  const done = (r:string) => { setError(r); if (!r) go('/') }
  const submit = (e:FormEvent) => { e.preventDefault()
    if (!name.trim()) return setError('Enter your name.')
    if (password.length<8) return setError('Use a password with at least 8 characters.')
    done(acceptInvite(token,name,password,false)) }
  const local = inv.email.split('@')[0]
  return <AuthLayout title="Join LeadFlow CRM" sub={`You were invited as ${inv.role} using ${inv.email}.`}>
    <form noValidate onSubmit={submit} className="space-y-3">
      <Field label="Full name"><input className="input" value={name} onChange={e => setName(e.target.value)}/></Field>
      <Field label="Choose a password (8+ characters)"><input className="input" type="password" autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)}/></Field>
      {error && <p role="alert" className="text-red-700">{error}</p>}
      <button className="btn primary w-full">Accept invitation</button></form>
    <Or/><GoogleButton label="Continue with Google" accounts={[{ name:local[0].toUpperCase()+local.slice(1),email:inv.email }]} onPick={a => done(acceptInvite(token,a.name,'',true))}/></AuthLayout>
}