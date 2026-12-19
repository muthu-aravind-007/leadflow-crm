import { useState, type FormEvent } from 'react'
import { Copy, Trash2 } from 'lucide-react'
import { isEmail, useAuth, type Role } from './auth'
import { useToast } from './toast'
import { Badge, Select } from './ui'

const linkOf = (token:string) => `${window.location.origin}/invite/${token}`

export function TeamPanel() {
  const { user,users,invites,invite,revoke,removeUser } = useAuth()
  const toast = useToast()
  const [email,setEmail] = useState(''), [role,setRole] = useState<Role>('Member'), [error,setError] = useState(''), [link,setLink] = useState('')
  const admin = user?.role==='Admin'
  const pending = invites.filter(i => !i.accepted)
  const copy = async (token:string) => { try { await navigator.clipboard.writeText(linkOf(token)); toast('Invitation link copied') } catch { toast('Copy was blocked. Select the link and copy it.','error') } }
  const submit = (e:FormEvent) => { e.preventDefault()
    if (!isEmail(email)) return setError('Enter a valid email address.')
    const r = invite(email,role)
    if (r.error) return setError(r.error)
    setError(''); setEmail(''); setLink(linkOf(r.token!)) }
  return <section className="card space-y-4"><div><h2 className="font-bold">Team members</h2><p className="text-gray-600">Invite colleagues with a link. In this prototype no email is sent: copy the link and share it yourself.</p></div>
    {admin && <form noValidate onSubmit={submit} className="flex flex-wrap items-start gap-2">
      <div className="min-w-60 flex-1"><input className="input" type="email" aria-label="Invitee email" placeholder="colleague@company.com" value={email} onChange={e => setEmail(e.target.value)}/></div>
      <div className="w-36"><Select label="Role" options={['Member','Admin']} value={role} onChange={v => setRole(v as Role)}/></div>
      <button className="btn primary">Create invitation link</button>
      {error && <p role="alert" className="w-full text-red-700">{error}</p>}</form>}
    {link && <div className="flex gap-2"><input readOnly aria-label="Invitation link" className="input" value={link} onFocus={e => e.currentTarget.select()}/><button className="btn flex items-center gap-1" onClick={() => copy(link.split('/invite/')[1])}><Copy size={14}/>Copy</button></div>}
    <div className="overflow-x-auto"><table className="w-full"><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Sign-in</th>{admin && <th>Actions</th>}</tr></thead>
      <tbody>{users.map(u => <tr key={u.id}><td className="font-semibold">{u.name}{u.id===user?.id && ' (you)'}</td><td>{u.email}</td><td><Badge text={u.role}/></td><td>{u.provider==='google'?'Google':'Password'}</td>
        {admin && <td>{u.id!==user?.id && <button className="btn !px-1.5" aria-label={`Remove ${u.name}`} onClick={() => removeUser(u.id)}><Trash2 size={14}/></button>}</td>}</tr>)}</tbody></table></div>
    {pending.length>0 && <div><h3 className="mb-1 font-bold">Pending invitations ({pending.length})</h3>
      {pending.map(i => <div key={i.token} className="flex items-center gap-3 border-t border-gray-100 py-2"><span className="flex-1">{i.email}</span><Badge text={i.role}/>
        {admin && <><button className="btn" onClick={() => copy(i.token)}>Copy link</button><button className="btn" onClick={() => revoke(i.token)}>Revoke</button></>}</div>)}</div>}
  </section>
}