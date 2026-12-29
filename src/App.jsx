import { useEffect, useState } from 'react'
import { isSupabaseConfigured, supabase } from './lib/supabase.js'

function App() {
  const isAdminRoute = window.location.pathname.startsWith('/admin')
  const [session, setSession] = useState(null)
  useEffect(() => {
    if (!supabase) return undefined
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => setSession(nextSession))
    return () => listener.subscription.unsubscribe()
  }, [])
  if (!isSupabaseConfigured) return <Shell><SetupNotice /></Shell>
  return isAdminRoute ? <AdminApp session={session} /> : <MemberApp />
}

function AdminApp({ session }) {
  const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [message, setMessage] = useState(''); const [busy, setBusy] = useState(false)
  async function signIn(event) { event.preventDefault(); setBusy(true); setMessage(''); const { error } = await supabase.auth.signInWithPassword({ email, password }); setBusy(false); setMessage(error ? error.message : 'Signed in.') }
  async function signOut() { await supabase.auth.signOut() }
  if (!session) return <Shell><section className="card auth-card"><p className="eyebrow">Administrator access</p><h1>Welcome back</h1><p>Sign in with the administrator account configured in Supabase Auth.</p><form onSubmit={signIn}><label>Email<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label><label>Password<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label><button disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button></form>{message && <p className="message">{message}</p>}</section></Shell>
  return <Shell><section className="card hero"><div><p className="eyebrow">Admin dashboard</p><h1>Ready for your first run.</h1><p>Members, events, activity uploads and analytics will appear here.</p></div><button className="secondary" onClick={signOut}>Sign out</button></section><div className="grid"><Metric label="Active members" /><Metric label="Club activities" /><Metric label="Next event" /></div><div className="card"><p className="eyebrow">Signed in as</p><p>{session.user.email}</p></div></Shell>
}

function MemberApp() {
  const [email, setEmail] = useState(''); const [entered, setEntered] = useState(false)
  if (!entered) return <main className="member-page"><div className="member-shell"><MemberHeader /><section className="member-card member-access"><p className="member-kicker">DJV RUN CLUB</p><h1>Welcome, runner.</h1><p>Enter your email to open your family member dashboard.</p><form onSubmit={(event) => { event.preventDefault(); setEntered(true) }}><label htmlFor="member-email">Email address</label><input id="member-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required /><button>Open my dashboard</button></form><p className="member-admin-link">Administrator? <a href="/admin">Open admin sign in</a></p></section><MemberFooter /></div></main>
  return <MemberDashboard email={email} onBack={() => setEntered(false)} />
}

function MemberDashboard({ email, onBack }) { return <main className="member-page"><div className="member-shell"><MemberHeader /><div className="member-greeting"><div><p className="member-kicker">YOUR RUNNING OVERVIEW</p><h1>Good evening, {email.split('@')[0]}</h1></div><span className="member-badge">Member</span></div><div className="member-stat-grid"><MemberStat label="Average pace" value="—" detail="min/km" /><MemberStat label="This month" value="—" detail="Participations" /><MemberStat label="Total runs" value="—" detail="Since joining" /><MemberStat label="Total distance" value="—" detail="Kilometres" /></div><section className="member-card next-run"><div className="section-heading"><h2>Next DJV Run</h2><span className="member-badge">Upcoming</span></div><h2 className="event-title">No upcoming run yet</h2><p className="muted">Your next club event will appear here once it is published.</p><button className="register-button" disabled>◎ Register for next run</button></section><section className="member-card"><div className="section-heading"><h2>DJV Leaderboard</h2></div><p className="muted">Leaderboard results will appear after running activity is recorded.</p><div className="empty-leaderboard">No activity records yet.</div></section><button className="member-signout" onClick={onBack}>Use another email</button><MemberFooter /></div></main> }
function MemberHeader() { return <header className="member-header"><div className="member-logo">DJV</div><span>Run Club</span></header> }
function MemberFooter() { return <p className="member-footer">Your club progress, in one place.</p> }
function MemberStat({ label, value, detail }) { return <div className="member-stat"><span>{label}</span><strong>{value}</strong><small>{detail}</small></div> }
function Shell({ children }) { return <main className="page admin-page"><div className="brand"><span className="brand-mark">DJV</span><span>Run Club</span></div>{children}<footer>Admin-operated running club management · <a href="/">Member page</a></footer></main> }
function Metric({ label }) { return <div className="metric"><span>{label}</span><strong>—</strong><small>Connect the first database records to populate this.</small></div> }
function SetupNotice() { return <section className="card"><p className="eyebrow">First setup</p><h1>Connect Supabase to start</h1><p>Copy <code>.env.example</code> to <code>.env.local</code> and add your Supabase project URL and publishable/anon key.</p><div className="status">The app is ready for Vercel environment variables.</div></section> }
export default App
