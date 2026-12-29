export function classifyActivity(activity, events) {
  if (!activity.activityStartedAt) return { classification: 'NEEDS_REVIEW', event: null }
  const started = new Date(activity.activityStartedAt).getTime()
  const event = events.find((candidate) => {
    const eventStart = new Date(`${candidate.event_date}T${candidate.start_time}`).getTime()
    const before = (candidate.matching_window_before_minutes || 0) * 60000
    const after = (candidate.matching_window_after_minutes || 0) * 60000
    return started >= eventStart - before && started <= eventStart + after
  })
  return { classification: event ? 'CLUB' : 'PERSONAL', event: event || null }
}
