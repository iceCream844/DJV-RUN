import { useEffect, useState } from 'react'
import { isSupabaseConfigured, supabase } from './lib/supabase.js'

function App() {
  const [session, setSession] = useState(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!supabase) return undefined
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => setSession(nextSession))
    return () => listener.subscription.unsubscribe()
  }, [])

  async function signIn(event) {
    event.preventDefault(); setBusy(true); setMessage('')
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    setBusy(false); setMessage(error ? error.message : 'Signed in.')
  }

  async function signOut() { await supabase.auth.signOut(); setMessage('Signed out.') }

  if (!isSupabaseConfigured) return <Shell><SetupNotice /></Shell>
  if (!session) return <Shell><LoginForm {...{ email, password, setEmail, setPassword, signIn, busy, message }} /></Shell>
  return <Shell><Dashboard user={session.user} onSignOut={signOut} message={message} /></Shell>
}

function Shell({ children }) { return <main className="page"><div className="brand"><span className="brand-mark">DJV</span><span>Run Club</span></div>{children}<footer>Admin-operated running club management</footer></main> }
function SetupNotice() { return <section className="card"><p className="eyebrow">First setup</p><h1>Connect Supabase to start</h1><p>Copy <code>.env.example</code> to <code>.env.local</code> and add your Supabase project URL and publishable/anon key. Never add a service-role key here.</p><div className="status">The app is ready for Vercel environment variables.</div></section> }
function LoginForm({ email, password, setEmail, setPassword, signIn, busy, message }) { return <section className="card auth-card"><p className="eyebrow">Administrator access</p><h1>Welcome back</h1><p>Sign in with the administrator account configured in Supabase Auth.</p><form onSubmit={signIn}><label>Email<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required autoComplete="email" /></label><label>Password<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required autoComplete="current-password" /></label><button disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button></form>{message && <p className="message">{message}</p>}</section> }
function Dashboard({ user, onSignOut, message }) { return <section><div className="card hero"><div><p className="eyebrow">Admin dashboard</p><h1>Ready for your first run.</h1><p>Supabase authentication is connected. The next modules can now be added incrementally: members, events, activity uploads and analytics.</p></div><button className="secondary" onClick={onSignOut}>Sign out</button></div><div className="grid"><Metric label="Active members" /><Metric label="Club activities" /><Metric label="Next event" /></div><div className="card"><p className="eyebrow">Signed in as</p><p>{user.email}</p>{message && <p className="message">{message}</p>}</div></section> }
function Metric({ label }) { return <div className="metric"><span>{label}</span><strong>—</strong><small>Connect the first database records to populate this.</small></div> }
export default App
