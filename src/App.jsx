import { useEffect, useState } from 'react'
import { isSupabaseConfigured, supabase } from './lib/supabase.js'
import { recogniseImage } from './lib/ocr.js'
import { parseStravaActivity } from './lib/stravaParser.js'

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
  return isAdminRoute ? <AdminApp session={session} /> : <MemberApp session={session} />
}

function AdminApp({ session }) {
  const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [message, setMessage] = useState(''); const [busy, setBusy] = useState(false)
  const [refreshToken, setRefreshToken] = useState(0); const [dashboard, setDashboard] = useState({ members: null, activities: null, nextEvent: null, error: '' })
  useEffect(() => {
    if (!session) return undefined
    let cancelled = false
    Promise.all([
      supabase.from('members').select('id', { count: 'exact', head: true }).eq('status', 'ACTIVE'),
      supabase.from('running_activities').select('id', { count: 'exact', head: true }),
      supabase.from('events').select('name,venue,event_date,start_time').eq('status', 'UPCOMING').order('event_date', { ascending: true }).order('start_time', { ascending: true }).limit(1).maybeSingle(),
    ]).then(([members, activities, nextEvent]) => {
      if (cancelled) return
      const error = members.error || activities.error || nextEvent.error
      setDashboard({ members: members.count, activities: activities.count, nextEvent: nextEvent.data, error: error?.message || '' })
    })
    return () => { cancelled = true }
  }, [session, refreshToken])
  async function signIn(event) { event.preventDefault(); setBusy(true); setMessage(''); const { error } = await supabase.auth.signInWithPassword({ email, password }); setBusy(false); setMessage(error ? error.message : 'Signed in.') }
  async function signOut() { await supabase.auth.signOut() }
  if (!session) return <Shell><section className="card auth-card"><p className="eyebrow">Administrator access</p><h1>Welcome back</h1><p>Sign in with the administrator account configured in Supabase Auth.</p><form onSubmit={signIn}><label>Email<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label><label>Password<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label><button disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button></form>{message && <p className="message">{message}</p>}</section></Shell>
  return <Shell><section className="card hero"><div><p className="eyebrow">Admin dashboard</p><h1>Run the club beautifully.</h1><p>Keep your members, events and running records organised in one calm workspace.</p></div><button className="secondary" onClick={signOut}>Sign out</button></section><div className="admin-content"><div className="grid"><Metric label="Active members" value={dashboard.members ?? '…'} detail="Current active members" /><Metric label="Club activities" value={dashboard.activities ?? '…'} detail="Saved running records" /><Metric label="Next event" value={dashboard.nextEvent ? dashboard.nextEvent.name : 'None'} detail={dashboard.nextEvent ? `${dashboard.nextEvent.event_date} · ${dashboard.nextEvent.venue}` : 'No upcoming event'} /></div>{dashboard.error && <p className="message">Dashboard data error: {dashboard.error}</p>}<div className="admin-forms"><ManualMemberForm session={session} onCreated={() => setRefreshToken((value) => value + 1)} /><EventForm session={session} onCreated={() => setRefreshToken((value) => value + 1)} /></div><EventParticipants refreshToken={refreshToken} onChanged={() => setRefreshToken((value) => value + 1)} /></div></Shell>
}

function ManualMemberForm({ session, onCreated }) {
  const [name, setName] = useState(''); const [email, setEmail] = useState(''); const [stravaName, setStravaName] = useState(''); const [message, setMessage] = useState(''); const [busy, setBusy] = useState(false)
  async function createMember(event) {
    event.preventDefault(); setBusy(true); setMessage('')
    const result = await supabase.from('members').insert({ full_name: name.trim(), email: email.trim().toLowerCase(), strava_athlete_name: stravaName.trim() || name.trim() }).select('id').single()
    if (result.error) setMessage(result.error.message)
    else { setMessage('Member created successfully.'); setName(''); setEmail(''); setStravaName(''); onCreated() }
    setBusy(false)
  }
  return <section className="card import-card"><p className="eyebrow">New member</p><h2>Create member manually</h2><p>Enter the member details directly. No registration PDF is required.</p><form onSubmit={createMember}><label>Full name<input value={name} onChange={(event) => setName(event.target.value)} required /></label><label>Email address<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label><label>Strava name <span className="small-note">optional</span><input value={stravaName} onChange={(event) => setStravaName(event.target.value)} placeholder="If different from full name" /></label><button disabled={busy}>{busy ? 'Creating…' : 'Create member'}</button></form>{message && <p className="message">{message}</p>}<p className="small-note">Signed in as {session.user.email}. Activity records are submitted by members; use Supabase tools for direct corrections.</p></section>
}

function EventForm({ session, onCreated }) {
  const [form, setForm] = useState({ name: '', venue: '', event_date: '', start_time: '', end_time: '', expected_distance_meters: '' }); const [message, setMessage] = useState(''); const [busy, setBusy] = useState(false)
  function update(field, value) { setForm((current) => ({ ...current, [field]: value })) }
  async function createEvent(event) {
    event.preventDefault(); setBusy(true); setMessage('')
    const result = await supabase.from('events').insert({ name: form.name.trim(), venue: form.venue.trim(), event_date: form.event_date, start_time: form.start_time, end_time: form.end_time || null, expected_distance_meters: form.expected_distance_meters ? Math.round(Number(form.expected_distance_meters) * 1000) : null, status: 'UPCOMING' }).select('id').single()
    if (result.error) setMessage(result.error.message)
    else { setMessage('Run-club event created successfully.'); setForm({ name: '', venue: '', event_date: '', start_time: '', end_time: '', expected_distance_meters: '' }); onCreated() }
    setBusy(false)
  }
  return <section className="card import-card"><p className="eyebrow">Run event</p><h2>Hold a new run-club event</h2><p>Add the next venue and schedule so members can see it on their dashboard.</p><form onSubmit={createEvent}><label>Event name<input value={form.name} onChange={(event) => update('name', event.target.value)} placeholder="Saturday Morning Run" required /></label><label>Venue<input value={form.venue} onChange={(event) => update('venue', event.target.value)} placeholder="DJV Park" required /></label><div className="form-row"><label>Date<input type="date" value={form.event_date} onChange={(event) => update('event_date', event.target.value)} required /></label><label>Start time<input type="time" value={form.start_time} onChange={(event) => update('start_time', event.target.value)} required /></label></div><div className="form-row"><label>End time <span className="small-note">optional</span><input type="time" value={form.end_time} onChange={(event) => update('end_time', event.target.value)} /></label><label>Distance (km) <span className="small-note">optional</span><input type="number" min="0" step="0.1" value={form.expected_distance_meters} onChange={(event) => update('expected_distance_meters', event.target.value)} /></label></div><button disabled={busy}>{busy ? 'Creating…' : 'Create run event'}</button></form>{message && <p className="message">{message}</p>}<p className="small-note">Signed in as {session.user.email}. Event times use the club database timezone.</p></section>
}

function EventParticipants({ refreshToken, onChanged }) {
  const [event, setEvent] = useState(null); const [participants, setParticipants] = useState([]); const [message, setMessage] = useState(''); const [loading, setLoading] = useState(true); const [cancelBusy, setCancelBusy] = useState(false)
  useEffect(() => {
    let cancelled = false
    async function loadParticipants() {
      setLoading(true); setMessage('')
      const eventResult = await supabase.from('events').select('id,name,event_date,venue').eq('status', 'UPCOMING').order('event_date', { ascending: true }).order('start_time', { ascending: true }).limit(1).maybeSingle()
      if (eventResult.error) { if (!cancelled) setMessage(eventResult.error.message); setLoading(false); return }
      if (!eventResult.data) { if (!cancelled) { setEvent(null); setParticipants([]); setLoading(false) }; return }
      const registrationResult = await supabase.from('event_registrations').select('id,member_id,status,created_at').eq('event_id', eventResult.data.id).eq('status', 'REGISTERED').order('created_at', { ascending: true })
      if (registrationResult.error) { if (!cancelled) setMessage(registrationResult.error.message); setLoading(false); return }
      const memberIds = registrationResult.data.map((registration) => registration.member_id)
      const memberResult = memberIds.length ? await supabase.from('members').select('id,full_name,email').in('id', memberIds) : { data: [], error: null }
      if (memberResult.error) { if (!cancelled) setMessage(memberResult.error.message); setLoading(false); return }
      const membersById = new Map(memberResult.data.map((member) => [member.id, member]))
      if (!cancelled) { setEvent(eventResult.data); setParticipants(registrationResult.data.map((registration) => ({ ...registration, member: membersById.get(registration.member_id) })).filter((registration) => registration.member)); setLoading(false) }
    }
    loadParticipants()
    return () => { cancelled = true }
  }, [refreshToken])
  async function cancelEvent() {
    if (!event || !window.confirm(`Cancel ${event.name}? Members will no longer see it as the next run.`)) return
    setCancelBusy(true); setMessage('')
    const result = await supabase.from('events').update({ status: 'CANCELLED' }).eq('id', event.id).select('id').single()
    if (result.error) setMessage(result.error.message)
    else { setMessage('Event cancelled.'); setEvent(null); setParticipants([]); onChanged() }
    setCancelBusy(false)
  }
  return <section className="card import-card attendance-card"><div className="section-heading"><div><p className="eyebrow">Attendance</p><h2>Participants for the next run</h2></div>{event && <button className="danger-button" onClick={cancelEvent} disabled={cancelBusy}>{cancelBusy ? 'Cancelling…' : 'Cancel event'}</button>}</div>{loading ? <p className="small-note">Loading participants…</p> : event ? <><p className="small-note">{event.name} · {event.event_date} · {event.venue}</p>{participants.length ? <ul className="participant-list">{participants.map((registration) => <li key={registration.id}><strong>{registration.member.full_name}</strong><span>{registration.member.email}</span></li>)}</ul> : <p className="small-note">No members have registered yet.</p>}</> : <p className="small-note">Create an upcoming event to see its participants here.</p>}{message && <p className="message">{message}</p>}</section>
}

function MemberApp({ session }) {
  const [email, setEmail] = useState(''); const [entered, setEntered] = useState(false); const [memberName, setMemberName] = useState(''); const [message, setMessage] = useState(''); const [busy, setBusy] = useState(false)
  async function openDashboard(event) {
    event.preventDefault(); setBusy(true); setMessage('')
    const normalizedEmail = email.trim().toLowerCase()
    try {
      const current = await supabase.auth.getSession()
      let activeSession = current.data.session
      if (!activeSession) { const signedIn = await supabase.auth.signInAnonymously(); if (signedIn.error) throw signedIn.error; activeSession = signedIn.data.session }
      if (!activeSession) throw new Error('Could not start a secure member session.')
      const result = await supabase.rpc('get_member_profile_by_email', { p_email: normalizedEmail })
      if (result.error) throw result.error
      const profile = Array.isArray(result.data) ? result.data[0] : result.data
      if (!profile?.full_name) throw new Error('This email is not registered as an active DJV Run Club member.')
      setEmail(normalizedEmail); setMemberName(profile.full_name.trim()); setEntered(true)
    } catch (error) { setMessage(error.message) } finally { setBusy(false) }
  }
  if (!entered) return <main className="member-page"><div className="member-shell"><MemberHeader /><section className="member-card member-access"><p className="member-kicker">DJV RUN CLUB</p><h1>Welcome, runner.</h1><p>Enter the email that the club administrator registered for you.</p><form onSubmit={openDashboard}><label htmlFor="member-email">Email address</label><input id="member-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required /><button disabled={busy}>{busy ? 'Checking…' : 'Open my dashboard'}</button></form>{message && <p className="message">{message}</p>}<p className="member-admin-link">Administrator? <a href="/admin">Open admin sign in</a></p></section><MemberFooter /></div></main>
  return <MemberDashboard email={email} initialName={memberName} session={session} onBack={() => { setEntered(false); setMemberName(''); setMessage('') }} />
}

function MemberDashboard({ email, initialName, session, onBack }) {
  const [memberName, setMemberName] = useState(initialName || '')
  useEffect(() => {
    let cancelled = false
    async function loadMemberName() {
      const current = await supabase.auth.getSession()
      let activeSession = current.data.session
      if (!activeSession) { const signedIn = await supabase.auth.signInAnonymously(); if (signedIn.error) return; activeSession = signedIn.data.session }
      if (!activeSession) return
      for (let attempt = 0; attempt < 2; attempt += 1) {
        const result = await supabase.rpc('get_member_profile_by_email', { p_email: email.trim().toLowerCase() })
        const profile = Array.isArray(result.data) ? result.data[0] : result.data
        if (!cancelled && !result.error && profile?.full_name) { setMemberName(profile.full_name.trim()); return }
        if (attempt === 0) await new Promise((resolve) => window.setTimeout(resolve, 250))
      }
    }
    loadMemberName()
    return () => { cancelled = true }
  }, [email, session])
  const displayName = memberName || 'Runner'
  return <main className="member-page"><div className="member-shell"><MemberHeader /><NextEventCard email={email} session={session} /><div className="member-greeting"><div><p className="member-kicker">YOUR RUNNING OVERVIEW</p><h1>Good evening, {displayName}</h1></div><span className="member-badge">Member</span></div><div className="member-stat-grid"><MemberStat label="Average pace" value="—" detail="min/km" /><MemberStat label="This month" value="—" detail="Participations" /><MemberStat label="Total runs" value="—" detail="Since joining" /><MemberStat label="Total distance" value="—" detail="Kilometres" /></div><MemberActivityUpload email={email} session={session} /><section className="member-card"><div className="section-heading"><h2>DJV Leaderboard</h2></div><p className="muted">Leaderboard results will appear after running activity is recorded.</p><div className="empty-leaderboard">No activity records yet.</div></section><button className="member-signout" onClick={onBack}>Use another email</button><MemberFooter /></div></main>
}

function NextEventCard({ email, session }) {
  const [event, setEvent] = useState(null); const [participants, setParticipants] = useState([]); const [message, setMessage] = useState(''); const [busy, setBusy] = useState(false)
  useEffect(() => {
    let cancelled = false
    async function loadEvent() {
      const eventResult = await supabase.from('events').select('id,name,venue,event_date,start_time').eq('status', 'UPCOMING').order('event_date', { ascending: true }).order('start_time', { ascending: true }).limit(1).maybeSingle()
      if (cancelled || eventResult.error) return
      setEvent(eventResult.data)
      if (!eventResult.data) return
      const current = await supabase.auth.getSession()
      if (!current.data.session && !session) { const signedIn = await supabase.auth.signInAnonymously(); if (signedIn.error) return }
      const participantResult = await supabase.rpc('get_event_participant_names', { p_event_id: eventResult.data.id })
      if (!cancelled && !participantResult.error) setParticipants(participantResult.data || [])
    }
    loadEvent()
    return () => { cancelled = true }
  }, [session])
  async function register() {
    if (!event) return
    setBusy(true); setMessage('')
    try { const current = await supabase.auth.getSession(); if (!current.data.session) { const signedIn = await supabase.auth.signInAnonymously(); if (signedIn.error) throw signedIn.error }; const result = await supabase.rpc('register_member_for_event', { p_email: email, p_event_id: event.id }); if (result.error) throw result.error; setMessage('You are registered for this run.') }
    catch (error) { setMessage(error.message) } finally { setBusy(false) }
  }
  return <section className="member-card next-run"><div className="section-heading"><h2>Next DJV Run</h2><span className="member-badge">Upcoming</span></div><h2 className="event-title">{event?.name || 'No upcoming run yet'}</h2>{event ? <p className="muted">{event.event_date} · {event.start_time?.slice(0, 5)} · {event.venue}</p> : <p className="muted">Your next club event will appear here once it is published.</p>}{event && <div className="event-participants"><div className="event-participants-heading"><strong>Who’s joining</strong><span>{participants.length} {participants.length === 1 ? 'runner' : 'runners'}</span></div>{participants.length ? <div className="participant-chips">{participants.map((participant) => <span key={participant.full_name}>{participant.full_name}</span>)}</div> : <p className="muted">No one has registered yet. Be the first to join.</p>}</div>}<button className="register-button" onClick={register} disabled={!event || busy}>{busy ? 'Registering…' : '◎ Register for next run'}</button>{message && <p className="upload-message">{message}</p>}</section>
}

function MemberActivityUpload({ email, session }) {
  const [busy, setBusy] = useState(false); const [message, setMessage] = useState(''); const [progress, setProgress] = useState('')
  async function submit(event) {
    const file = event.target.files?.[0]; if (!file) return
    setBusy(true); setMessage('Reading your Strava screenshot…')
    try {
      if (!session) { const signedIn = await supabase.auth.signInAnonymously(); if (signedIn.error) throw signedIn.error }
      const text = await recogniseImage(file, (info) => setProgress(info.status || 'Scanning…')); const parsed = parseStravaActivity(text)
      if (!parsed.isRunning) throw new Error('This screenshot is not a Run, so it was not recorded.')
      if (!parsed.activityStartedAt || !parsed.distanceMeters || !parsed.movingTimeSeconds) throw new Error('The screenshot is missing a date, distance, or moving time.')
      const path = `${crypto.randomUUID()}-${file.name}`; const upload = await supabase.storage.from('activity-screenshots').upload(path, file, { contentType: file.type, upsert: false })
      if (upload.error) throw upload.error
      const result = await supabase.rpc('submit_member_activity', { p_email: email, p_source_activity_type: 'RUN', p_activity_title: parsed.activityTitle, p_activity_started_at: parsed.activityStartedAt, p_distance_meters: parsed.distanceMeters, p_moving_time_seconds: parsed.movingTimeSeconds, p_pace_seconds_per_km: parsed.paceSecondsPerKm, p_screenshot_storage_path: path, p_original_filename: file.name, p_mime_type: file.type, p_file_size_bytes: file.size })
      if (result.error) throw result.error
      setMessage(`Run uploaded successfully${result.data?.classification ? ` · ${result.data.classification.toLowerCase()}` : ''}.`); setProgress('')
    } catch (error) { setMessage(error.message); setProgress('') } finally { setBusy(false) }
  }
  return <section className="member-card activity-upload"><div className="section-heading"><div><p className="member-kicker">YOUR RUNNING RECORD</p><h2>Upload Strava screenshot</h2></div><span className="member-badge">Private</span></div><p className="muted">Upload your Run screenshot here. It is checked automatically and added to your record.</p><label className="member-upload-button">{busy ? (progress || 'Processing…') : 'Choose Strava screenshot'}<input type="file" accept="image/*" onChange={submit} disabled={busy} /></label>{message && <p className="upload-message">{message}</p>}</section>
}

function MemberHeader() { return <header className="member-header"><div className="member-logo">DJV</div><span>Run Club</span></header> }
function MemberFooter() { return <p className="member-footer">Your club progress, in one place.</p> }
function MemberStat({ label, value, detail }) { return <div className="member-stat"><span>{label}</span><strong>{value}</strong><small>{detail}</small></div> }
function Shell({ children }) { return <main className="page admin-page"><div className="brand"><span className="brand-mark">DJV</span><span>Run Club</span></div>{children}<footer>Admin-operated running club management · <a href="/">Member page</a></footer></main> }
function Metric({ label, value, detail }) { return <div className="metric"><span>{label}</span><strong>{value}</strong><small>{detail}</small></div> }
function SetupNotice() { return <section className="card"><p className="eyebrow">First setup</p><h1>Connect Supabase to start</h1><p>Copy <code>.env.example</code> to <code>.env.local</code> and add your Supabase project URL and publishable/anon key.</p><div className="status">The app is ready for Vercel environment variables.</div></section> }
export default App
