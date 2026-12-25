const rules = {
  analyze: { daily: 30, windowMs: 10 * 60_000, windowMax: 5 },
}
const globalRule = { daily: 2_000, windowMs: 60_000, windowMax: 60 }

const buckets = new Map()
const globalBucket = { day: dayKey(Date.now()), daily: 0, windowStart: Date.now(), window: 0 }

function clientKey(request) {
  const forwarded = request.headers['x-forwarded-for']?.split(',')[0]?.trim()
  return forwarded || request.socket.remoteAddress || 'unknown'
}

function dayKey(now) {
  return new Date(now).toISOString().slice(0, 10)
}

function getBucket(key, now) {
  const currentDay = dayKey(now)
  const existing = buckets.get(key)
  if (!existing || existing.day !== currentDay) {
    const fresh = { day: currentDay, daily: 0, windowStart: now, window: 0 }
    buckets.set(key, fresh)
    return fresh
  }
  if (now - existing.windowStart >= rules.analyze.windowMs) {
    existing.windowStart = now
    existing.window = 0
  }
  return existing
}

function cleanup(now) {
  if (buckets.size < 1_000) return
  for (const [key, bucket] of buckets) {
    if (now - bucket.windowStart > 24 * 60 * 60_000) buckets.delete(key)
  }
}

export function checkAnalysisLimit(request) {
  const now = Date.now()
  cleanup(now)
  const rule = rules.analyze
  const bucket = getBucket(`analyze:${clientKey(request)}`, now)
  if (globalBucket.day !== dayKey(now)) {
    globalBucket.day = dayKey(now)
    globalBucket.daily = 0
  }
  if (now - globalBucket.windowStart >= globalRule.windowMs) {
    globalBucket.windowStart = now
    globalBucket.window = 0
  }
  const dailyExceeded = bucket.daily >= rule.daily
  const windowExceeded = bucket.window >= rule.windowMax
  const globalDailyExceeded = globalBucket.daily >= globalRule.daily
  const globalWindowExceeded = globalBucket.window >= globalRule.windowMax
  if (dailyExceeded || windowExceeded || globalDailyExceeded || globalWindowExceeded) {
    const retryAfter = dailyExceeded
      ? Math.max(60, 24 * 60 * 60 - Math.floor((now - new Date(`${bucket.day}T00:00:00.000Z`).getTime()) / 1_000))
      : globalDailyExceeded
        ? Math.max(60, 24 * 60 * 60 - Math.floor((now - new Date(`${globalBucket.day}T00:00:00.000Z`).getTime()) / 1_000))
        : Math.max(1, Math.ceil(((globalWindowExceeded ? globalRule.windowMs : rule.windowMs) - (now - (globalWindowExceeded ? globalBucket.windowStart : bucket.windowStart))) / 1_000))
    return { allowed: false, retryAfter, limit: rule.daily, remaining: 0 }
  }
  bucket.daily += 1
  bucket.window += 1
  globalBucket.daily += 1
  globalBucket.window += 1
  return { allowed: true, retryAfter: 0, limit: rule.daily, remaining: Math.max(0, rule.daily - bucket.daily) }
}
