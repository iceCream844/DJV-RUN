export function parseStravaActivity(text) {
  const source = text.replace(/\s+/g, ' ').trim()
  const type = /\b(ride|cycling|bike|walk|hike|swim)\b/i.exec(source)?.[1]?.toUpperCase() || ( /\brun\b/i.test(source) ? 'RUN' : 'UNKNOWN')
  const dateMatch = source.match(/([A-Z][a-z]+\s+\d{1,2},\s+\d{4})(?:\s+at\s+([0-9]{1,2}:[0-9]{2}\s*[AP]M))?/i)
  const distanceMatch = source.match(/Distance\s*([0-9]+(?:\.[0-9]+)?)\s*km/i)
  const movingMatch = source.match(/Moving Time\s*(\d{1,3}:\d{2}(?::\d{2})?)/i)
  const speedMatch = source.match(/Avg Speed\s*([0-9]+(?:\.[0-9]+)?)\s*km\/h/i)
  const activityStartedAt = dateMatch ? new Date(`${dateMatch[1]} ${dateMatch[2] || '12:00 AM'}`) : null
  const distanceMeters = distanceMatch ? Math.round(Number(distanceMatch[1]) * 1000) : null
  const movingTimeSeconds = movingMatch ? durationToSeconds(movingMatch[1]) : null
  return {
    athleteName: source.match(/(?:^|\s)([A-Z][a-z]+(?:\s+[A-Z][a-z]+)+)\s+\w+\s+\d{1,2},/i)?.[1] || '',
    activityTitle: source.match(/\b(?:Morning|Afternoon|Evening|Lunch|Night)\s+(?:Run|Ride|Walk|Hike)\b/i)?.[0] || '',
    activityType: type,
    activityStartedAt: activityStartedAt && !Number.isNaN(activityStartedAt.valueOf()) ? activityStartedAt.toISOString() : null,
    distanceMeters,
    movingTimeSeconds,
    paceSecondsPerKm: type === 'RUN' && distanceMeters && movingTimeSeconds ? Math.round(movingTimeSeconds / (distanceMeters / 1000)) : null,
    averageSpeedKmh: speedMatch ? Number(speedMatch[1]) : null,
    isRunning: type === 'RUN',
    reviewRequired: type === 'UNKNOWN' || !activityStartedAt || !distanceMeters || !movingTimeSeconds,
    rawText: text,
  }
}

function durationToSeconds(value) {
  const parts = value.split(':').map(Number)
  return parts.length === 2 ? parts[0] * 60 + parts[1] : parts[0] * 3600 + parts[1] * 60 + parts[2]
}
