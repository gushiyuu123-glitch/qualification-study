import { getRecord, isReviewDue } from './studyStore.js'

const DAY = 86400000
const slots = { review: 13, unseen: 8, stale: 6, practice: 3 }
export const cycleSize = Object.values(slots).reduce((total, n) => total + n, 0)

export function dailyInterval(record) {
  if (!record.attempts || !record.lastAnsweredAt) return null
  if (record.lastResult === 'wrong') return 1
  return [1, 1, 3, 7, 14][Math.min(4, record.streak ?? 0)]
}

function ageDays(record, now) {
  const last = Date.parse(record.lastAnsweredAt)
  return Number.isFinite(last) ? Math.max(0, (now.getTime() - last) / DAY) : 0
}

// Scope concepts to their domain and subConcepts to their parent concept.
function topics(question) {
  const { domain, concept, subConcept } = question.marketing ?? {}
  const area = domain || question.categoryId
  const keys = [area]
  if (concept) {
    keys.push(`${area}/${concept}`)
    if (subConcept) keys.push(`${area}/${concept}/${subConcept}`)
  }
  return keys
}

function difficultySignal(record, age) {
  const wrongRate = record.attempts ? (record.wrong ?? 0) / record.attempts : 0
  const recentMiss = record.lastResult === 'wrong' ? 5 / (1 + age / 7) : 0
  const reasons = Object.values(record.reasons ?? {}).reduce((n, count) => n + Number(count ?? 0), 0)
  return (6 * wrongRate + recentMiss + Math.min(2, reasons)) / (1 + (record.streak ?? 0))
    + (record.flagged ? 4 : 0)
}

export function topicWeakness(questions, data, now) {
  const groups = new Map()
  for (const question of questions) {
    if (question.qualificationId !== 'marketing') continue
    const record = getRecord(data, question.id)
    if (!record.attempts && !record.flagged) continue
    const signal = difficultySignal(record, ageDays(record, now))
    for (const key of topics(question)) {
      const group = groups.get(key) ?? { total: 0, count: 0 }
      group.total += signal
      group.count++
      groups.set(key, group)
    }
  }
  // One neutral observation keeps a single miss from dominating a small topic.
  return new Map([...groups].map(([key, g]) => [key, g.total / (g.count + 1)]))
}

export function dailyPriority(question, data, now, weakness = new Map()) {
  const record = getRecord(data, question.id)
  const age = ageDays(record, now)
  const unseen = !record.attempts
  const missed = record.lastResult === 'wrong'
  const due = isReviewDue(record, now, dailyInterval(record))
  const signal = difficultySignal(record, age)
  const related = topics(question).reduce((sum, key, i) =>
    sum + (weakness.get(key) ?? 0) * [0.25, 0.6, 1][i], 0)

  let bucket = 'practice'
  if (unseen) bucket = 'unseen'
  else if (missed || record.flagged || signal >= 2) bucket = 'review'
  else if (age >= 14) bucket = 'stale'
  else if (due) bucket = 'review'

  let base = due ? 9 : 2
  if (unseen) base = 18
  else if (missed) base = due ? 30 : 6
  const retention = missed || unseen || due ? 1 : 1 / (1 + (record.streak ?? 0))
  const weight = (base + signal + related + Math.min(6, age / 5)) * retention
  // Let a different question on the same topic come first after an error.
  const cooling = !unseen && age < (missed ? 1 / 24 : 1)
  return { bucket, weight, cooling, age }
}

function interleave(pool) {
  const ordered = []
  const left = new Map()
  for (const q of pool) left.set(q.categoryId, (left.get(q.categoryId) ?? 0) + 1)
  while (pool.length) {
    const last = ordered.at(-1)
    // Break ties by draw order until a theme would occupy half the remaining slots.
    const rank = (q) => (left.get(q.categoryId) * 2 >= pool.length ? 10 : 0)
      - (last?.categoryId === q.categoryId ? 100 : 0)
      - (q.marketing?.concept && last?.marketing?.concept === q.marketing.concept ? 50 : 0)
    const next = pool.reduce((best, q) => rank(q) > rank(best) ? q : best)
    pool.splice(pool.indexOf(next), 1)
    left.set(next.categoryId, left.get(next.categoryId) - 1)
    ordered.push(next)
  }
  return ordered
}

export function isDailyCycleQuestion(question) {
  return question.qualificationId === 'marketing' && question.choices.length === 4
}

// Return canonical questions. The existing quiz engine prepares display choices.
export function createDailyCycleSession(questions, data, now, random = Math.random, previous = []) {
  const bank = [...new Map(questions.filter((q) => q.qualificationId === 'marketing')
    .map((q) => [q.id, q])).values()]
  const weakness = topicWeakness(bank, data, now)
  const lastIds = new Set(previous.map((q) => q.id))
  const ranked = bank.filter(isDailyCycleQuestion).map((question) => {
    const { bucket, weight, cooling, age } = dailyPriority(question, data, now, weakness)
    // Exponential races give weighted sampling without replacement.
    const key = -Math.log(Math.max(Number.EPSILON, random())) / weight
    return { question, bucket, key, cooling, age, previous: lastIds.has(question.id) }
  }).sort((a, b) => a.previous - b.previous || a.cooling - b.cooling
    || (a.cooling && b.age - a.age) || a.key - b.key)

  const remaining = { ...slots }
  const chosen = []
  const extra = []
  for (const item of ranked) {
    if (!item.cooling && !item.previous && remaining[item.bucket] > 0) {
      chosen.push(item)
      remaining[item.bucket]--
    } else {
      extra.push(item)
    }
  }
  chosen.push(...extra.slice(0, cycleSize - chosen.length))
  return interleave(chosen.sort((a, b) => a.key - b.key).map((item) => item.question))
}

// Plan at most one related exercise per miss, without moving answered items.
// Keep already scheduled follow-ups and due reviews in place.
export function planFollowUp(session, index, questions, data, now, random = Math.random) {
  const missed = session[index]
  const { concept, subConcept } = missed.marketing ?? {}
  const start = Math.max(index + 5, Math.floor(session.length / 2))
  if (!concept || start >= session.length) return null
  const related = (q) => q.categoryId === missed.categoryId && q.marketing?.concept === concept
  const exact = (q) => related(q) && subConcept && q.marketing.subConcept === subConcept
  const later = session.slice(start)
  if (later.some(exact)) return null

  const used = new Set(session.map((q) => q.id))
  const alternatives = questions.filter((q) => isDailyCycleQuestion(q) && related(q) && !used.has(q.id)
    && !dailyPriority(q, data, now).cooling)
  const matches = alternatives.filter(exact)
  if (!matches.length && later.some(related)) return null
  const pool = matches.length ? matches : alternatives
  if (!pool.length) return null

  const slot = session.findIndex((q, i) => i >= start && !q.dailyFollowUp
    && session[i - 1].categoryId !== missed.categoryId
    && session[i + 1]?.categoryId !== missed.categoryId
    && dailyPriority(q, data, now).bucket !== 'review')
  if (slot === -1) return null
  return { slot, question: pool[Math.floor(random() * pool.length)] }
}

export function cycleMistakes(session, results) {
  const domains = new Map()
  const concepts = new Map()
  const add = (group, key) => group.set(key, (group.get(key) ?? 0) + 1)
  results.forEach((correct, i) => {
    if (correct) return
    const q = session[i]
    add(domains, q.marketing?.domain || q.categoryLabel)
    if (q.marketing?.concept) add(concepts, q.marketing.concept)
  })
  const top = (group) => [...group].sort((a, b) => b[1] - a[1]).slice(0, 3)
  return { domains: top(domains), concepts: top(concepts) }
}
