import { useEffect, useState } from 'react'
import { isSupabaseConfigured, supabase } from './lib/supabase.js'
import { extractRegistrationPdf } from './lib/pdfExtraction.js'
import { recogniseImage, recognisePdf } from './lib/ocr.js'
import { parseRegistration } from './lib/registrationParser.js'
import { parseStravaActivity } from './lib/stravaParser.js'
import { classifyActivity } from './lib/eventMatcher.js'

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
  async function signIn(event) { event.preventDefault(); setBusy(true); setMessage(''); const { error } = await supabase.auth.signInWithPassword({ email, password }); setBusy(false); setMessage(error ? error.message : 'Signed in.') }
  async function signOut() { await supabase.auth.signOut() }
  if (!session) return <Shell><section className="card auth-card"><p className="eyebrow">Administrator access</p><h1>Welcome back</h1><p>Sign in with the administrator account configured in Supabase Auth.</p><form onSubmit={signIn}><label>Email<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label><label>Password<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label><button disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button></form>{message && <p className="message">{message}</p>}</section></Shell>
  return <Shell><section className="card hero"><div><p className="eyebrow">Admin dashboard</p><h1>DJV Run Club records</h1><p>Approve new members and maintain club data. Members upload their own Strava screenshots from the member page.</p></div><button className="secondary" onClick={signOut}>Sign out</button></section><div className="grid"><Metric label="Active members" /><Metric label="Club activities" /><Metric label="Next event" /></div><ImportCenter session={session} /></Shell>
}

function ImportCenter({ session }) {
  const [registration, setRegistration] = useState(null); const [activity, setActivity] = useState(null); const [members, setMembers] = useState([]); const [events, setEvents] = useState([]); const [memberId, setMemberId] = useState(''); const [status, setStatus] = useState(''); const [busy, setBusy] = useState(false); const [progress, setProgress] = useState('')
  useEffect(() => { Promise.all([supabase.from('members').select('id,full_name').eq('status', 'ACTIVE').order('full_name'), supabase.from('events').select('*').eq('status', 'UPCOMING').order('event_date')]).then(([memberResult, eventResult]) => { setMembers(memberResult.data || []); setEvents(eventResult.data || []) }) }, [])
  async function handleRegistration(event) {
    const file = event.target.files?.[0]; if (!file) return
    setBusy(true); setStatus('Reading registration form…')
    try {
      const extracted = await extractRegistrationPdf(file)
      let text = extracted.text
      if (extracted.type === 'scanned') { setProgress('Scanning pages…'); text = await recognisePdf(file, (message) => setProgress(message.status || 'Scanning…')) }
      setRegistration({ file, extracted, parsed: parseRegistration(text, extracted.formFields) }); setStatus('Review the extracted member details before saving.'); setProgress('')
    } catch (error) { setStatus(`Could not read that PDF: ${error.message}`) } finally { setBusy(false) }
  }
  async function handleActivity(event) {
    const file = event.target.files?.[0]; if (!file) return
    setBusy(true); setStatus('Reading Strava screenshot…')
    try { const text = await recogniseImage(file, (message) => setProgress(message.status || 'Scanning…')); setActivity({ file, parsed: parseStravaActivity(text) }); setStatus('Review the extracted activity details.'); setProgress('') }
    catch (error) { setStatus(`Could not read that image: ${error.message}`) } finally { setBusy(false) }
  }
  async function saveRegistration(reviewed = registration?.parsed) {
    if (!reviewed?.full_name || !reviewed?.email) return setStatus('Name and email are required before saving.')
    setBusy(true); setStatus('Saving member…')
    const { file } = registration; const parsed = reviewed; const path = `${crypto.randomUUID()}-${file.name}`
    const upload = await supabase.storage.from('registration-documents').upload(path, file, { contentType: file.type, upsert: false })
    if (upload.error) { setStatus(upload.error.message); setBusy(false); return }
    const member = await supabase.from('members').insert({ full_name: parsed.full_name, email: parsed.email, strava_athlete_name: parsed.full_name }).select('id').single()
    if (member.error) { setStatus(member.error.message); setBusy(false); return }
    const document = await supabase.from('uploaded_documents').insert({ member_id: member.data.id, document_type: 'REGISTRATION_PDF', storage_path: path, original_filename: file.name, mime_type: file.type || 'application/pdf', file_size_bytes: file.size, processing_status: 'COMPLETED' })
    setStatus(document.error ? document.error.message : 'Member and registration form saved.'); setBusy(false)
  }
  async function saveActivity() {
    if (!activity?.parsed.isRunning || !memberId) return setStatus('Select a member and upload a running screenshot before saving.')
    setBusy(true); const path = `${crypto.randomUUID()}-${activity.file.name}`; const upload = await supabase.storage.from('activity-screenshots').upload(path, activity.file, { contentType: activity.file.type, upsert: false })
    if (upload.error) { setStatus(upload.error.message); setBusy(false); return }
    const match = classifyActivity(activity.parsed, events); const row = { member_id: memberId, event_id: match.event?.id || null, classification: match.classification, source_activity_type: 'RUN', activity_title: activity.parsed.activityTitle || null, activity_started_at: activity.parsed.activityStartedAt, distance_meters: activity.parsed.distanceMeters, moving_time_seconds: activity.parsed.movingTimeSeconds, pace_seconds_per_km: activity.parsed.paceSecondsPerKm, screenshot_storage_path: path, ocr_status: 'COMPLETED' }
    const saved = await supabase.from('running_activities').insert(row); const document = await supabase.from('uploaded_documents').insert({ member_id: memberId, document_type: 'STRAVA_SCREENSHOT', storage_path: path, original_filename: activity.file.name, mime_type: activity.file.type, file_size_bytes: activity.file.size, processing_status: 'COMPLETED' })
    setStatus(saved.error?.message || document.error?.message || `Activity saved as ${match.classification.toLowerCase()}.`); setBusy(false)
  }
  return <section className="import-center"><div className="card import-card"><p className="eyebrow">New member</p><h2>Import a registration PDF</h2><p>Digital PDFs are read directly. Scanned forms use browser OCR. Nothing is saved until you approve it.</p><label className="upload-button">Choose registration PDF<input type="file" accept="application/pdf" onChange={handleRegistration} disabled={busy} /></label>{registration && <ReviewFields parsed={registration.parsed} type={registration.extracted.type} onSave={saveRegistration} busy={busy} />}</div>{(status || progress) && <p className="message">{progress || status}</p>}<p className="small-note">Signed in as {session.user.email}. Members upload activity screenshots from the normal member page; use Supabase data tools for direct corrections.</p></section>
}

function ReviewFields({ parsed, type, onSave, busy }) { const [fields, setFields] = useState(parsed); const update = (key, value) => setFields((current) => ({ ...current, [key]: value, reviewRequired: !current.full_name || !current.email })); return <div className="review"><span className="status">{type === 'digital' ? 'Digital PDF' : 'Scanned PDF'}</span><label>Full name<input value={fields.full_name} onChange={(event) => update('full_name', event.target.value)} /></label><label>Email<input value={fields.email} onChange={(event) => update('email', event.target.value)} /></label><label>Phone<input value={fields.phone} onChange={(event) => update('phone', event.target.value)} /></label>{fields.reviewRequired && <p className="warning">Please confirm the extracted fields. Name and email are required.</p>}<button onClick={() => onSave(fields)} disabled={busy || fields.reviewRequired}>Approve and save member</button></div> }
function ActivityReview({ parsed, members, memberId, setMemberId, onSave, busy }) { return <div className="review"><span className={`status ${parsed.isRunning ? '' : 'warning'}`}>{parsed.isRunning ? 'Running activity' : `${parsed.activityType || 'Unknown'} activity`}</span><p><strong>{parsed.activityTitle || 'Untitled activity'}</strong></p><p>Date: {parsed.activityStartedAt ? new Date(parsed.activityStartedAt).toLocaleString() : 'Not found'}</p><p>Distance: {parsed.distanceMeters ? `${(parsed.distanceMeters / 1000).toFixed(2)} km` : 'Not found'} · Moving time: {parsed.movingTimeSeconds ? `${Math.floor(parsed.movingTimeSeconds / 60)} min` : 'Not found'}</p>{!parsed.isRunning && <p className="warning">This screenshot is a Ride, not a Run, so it is excluded from running statistics.</p>}{parsed.isRunning && <><label>Member<select value={memberId} onChange={(event) => setMemberId(event.target.value)}><option value="">Choose member…</option>{members.map((member) => <option key={member.id} value={member.id}>{member.full_name}</option>)}</select></label><button onClick={onSave} disabled={busy || !memberId}>Save running activity</button></> }</div> }

function MemberApp({ session }) {
  const [email, setEmail] = useState(''); const [entered, setEntered] = useState(false)
  if (!entered) return <main className="member-page"><div className="member-shell"><MemberHeader /><section className="member-card member-access"><p className="member-kicker">DJV RUN CLUB</p><h1>Welcome, runner.</h1><p>Enter your email to open your family member dashboard.</p><form onSubmit={(event) => { event.preventDefault(); setEntered(true) }}><label htmlFor="member-email">Email address</label><input id="member-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required /><button>Open my dashboard</button></form><p className="member-admin-link">Administrator? <a href="/admin">Open admin sign in</a></p></section><MemberFooter /></div></main>
  return <MemberDashboard email={email} session={session} onBack={() => setEntered(false)} />
}

function MemberDashboard({ email, session, onBack }) { return <main className="member-page"><div className="member-shell"><MemberHeader /><div className="member-greeting"><div><p className="member-kicker">YOUR RUNNING OVERVIEW</p><h1>Good evening, {email.split('@')[0]}</h1></div><span className="member-badge">Member</span></div><div className="member-stat-grid"><MemberStat label="Average pace" value="—" detail="min/km" /><MemberStat label="This month" value="—" detail="Participations" /><MemberStat label="Total runs" value="—" detail="Since joining" /><MemberStat label="Total distance" value="—" detail="Kilometres" /></div><MemberActivityUpload email={email} session={session} /><section className="member-card next-run"><div className="section-heading"><h2>Next DJV Run</h2><span className="member-badge">Upcoming</span></div><h2 className="event-title">No upcoming run yet</h2><p className="muted">Your next club event will appear here once it is published.</p><button className="register-button" disabled>◎ Register for next run</button></section><section className="member-card"><div className="section-heading"><h2>DJV Leaderboard</h2></div><p className="muted">Leaderboard results will appear after running activity is recorded.</p><div className="empty-leaderboard">No activity records yet.</div></section><button className="member-signout" onClick={onBack}>Use another email</button><MemberFooter /></div></main> }
function MemberActivityUpload({ email, session }) {
  const [busy, setBusy] = useState(false); const [message, setMessage] = useState(''); const [progress, setProgress] = useState('')
  async function submit(event) {
    const file = event.target.files?.[0]; if (!file) return
    setBusy(true); setMessage('Reading your Strava screenshot…')
    try {
      let currentSession = session
      if (!currentSession) { const signedIn = await supabase.auth.signInAnonymously(); if (signedIn.error) throw signedIn.error; currentSession = signedIn.data.session }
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
function Metric({ label }) { return <div className="metric"><span>{label}</span><strong>—</strong><small>Connect the first database records to populate this.</small></div> }
function SetupNotice() { return <section className="card"><p className="eyebrow">First setup</p><h1>Connect Supabase to start</h1><p>Copy <code>.env.example</code> to <code>.env.local</code> and add your Supabase project URL and publishable/anon key.</p><div className="status">The app is ready for Vercel environment variables.</div></section> }
export default App
