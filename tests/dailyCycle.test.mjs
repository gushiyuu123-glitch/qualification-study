import assert from 'node:assert/strict'
import test from 'node:test'
import { loadMarketingModules } from './support/marketingModules.mjs'

const { questions, daily, engine, store, downloads } = await loadMarketingModules()
const bank = questions.filter((q) => q.choices.length === 4)
const now = new Date('2026-12-13T00:00:00Z')
const day = 86400000
const empty = store.createEmptyStudyData()
const fixed = () => 0.5
const ids = (items) => new Set(items.map((q) => q.id))
const correct = (days, streak = 2) => ({
  ...store.getRecord(empty, 'unused'),
  attempts: streak, correct: streak, streak, lastResult: 'correct',
  lastAnsweredAt: new Date(now.getTime() - days * day).toISOString(),
})
const wrong = (days) => ({
  ...correct(days, 1), correct: 0, wrong: 1, streak: 0, lastResult: 'wrong',
})
const history = (items, record) => ({
  ...empty, records: Object.fromEntries(items.map((q) => [q.id, record])),
})
const priority = (record) => daily.dailyPriority(bank[0], history([bank[0]], record), now)
const draw = (items, data = empty, previous = []) =>
  daily.createDailyCycleSession(items, data, now, fixed, previous)

test('daily selection and shuffle leave the canonical question bank intact', () => {
  assert.equal(questions.filter((q) => q.categoryId.startsWith('theme-1-')).length, 42)
  assert.equal(questions.filter((q) => q.categoryId.startsWith('theme-2-')).length, 39)
  const snapshot = JSON.stringify(questions)
  draw(questions).forEach(engine.prepareQuestion)
  assert.equal(JSON.stringify(questions), snapshot)
})

test('unseen, recent mistakes and due mistakes outrank practiced items', () => {
  const unseen = daily.dailyPriority(bank[0], empty, now)
  assert.ok(unseen.weight > priority(correct(2)).weight)
  assert.ok(priority(wrong(0.25)).weight > priority(correct(2, 5)).weight)
  assert.ok(priority(wrong(1)).weight > unseen.weight)
  assert.ok(unseen.weight > priority(wrong(0.25)).weight)
  assert.ok(priority(wrong(1)).weight > priority(wrong(0.25)).weight)
  assert.ok(priority(correct(30, 5)).weight > priority(correct(14, 5)).weight)
  assert.equal(priority(correct(30, 5)).bucket, 'stale')
})

test('flag, past error rate and recorded reasons contribute independently', () => {
  const base = correct(2)
  const mixed = { ...base, wrong: 3, attempts: 5 }
  assert.ok(priority({ ...base, flagged: true }).weight > priority(base).weight)
  assert.ok(priority(mixed).weight > priority(base).weight)
  assert.ok(priority({ ...mixed, reasons: { confusion: 1 } }).weight > priority(mixed).weight)
})

test('daily intervals use elapsed hours, leaving ordinary deadlines unchanged', () => {
  for (const [streak, days] of [[1, 1], [2, 3], [3, 7], [4, 14], [8, 14]]) {
    const record = correct(days, streak)
    assert.equal(daily.dailyInterval(record), days)
    assert.ok(priority(record).weight > priority(correct(days - 1 / day, streak)).weight)
  }
  const offset = { ...correct(1, 1), lastAnsweredAt: '2026-12-12T09:00:00+09:00' }
  assert.equal(priority(offset).bucket, 'review')
  assert.equal(store.isReviewDue(offset, now), false)
  assert.equal(store.getReviewIntervalDays({ ...offset, flagged: true }), 0)
  assert.equal(daily.dailyInterval(store.getRecord(empty, 'x')), null)
})

test('a miss resets a long streak and lets related items come first', () => {
  const data = store.recordAnswer(history([bank[0]], correct(1, 7)), bank[0].id, 0, false)
  assert.equal(daily.dailyInterval(data.records[bank[0].id]), 1)
  assert.equal(priority(wrong(0)).cooling, true)
  assert.equal(priority(wrong(1 / 24)).cooling, false)
  assert.equal(priority(correct(0.99)).cooling, true)
  assert.equal(priority(correct(1)).cooling, false)
})

test('subConcept adds a stronger signal than a shared concept or domain alone', () => {
  const q = bank[0]
  const data = history([q], wrong(0))
  const groups = daily.topicWeakness(questions, data, now)
  const related = (changes) => daily.dailyPriority({
    ...q, id: 'another', marketing: { ...q.marketing, ...changes },
  }, data, now, groups).weight
  assert.ok(related({}) > related({ subConcept: null }))
  assert.ok(related({ subConcept: null }) > related({ concept: null }))
  assert.ok(related({ concept: null }) > related({ domain: 'other', concept: null }))
})

test('all nine themes contribute four-choice items and null concepts share domain weakness', () => {
  assert.equal(bank.length, 405)
  const [q, peer] = bank.filter((item) => item.categoryId === 'theme-9-service-marketing')
    .slice(0, 2)
    .map((item) => ({ ...item, marketing: { ...item.marketing, concept: null, subConcept: null } }))
  const data = history([q], wrong(2))
  const groups = daily.topicWeakness([q, peer], data, now)
  assert.equal(groups.size, 1)
  assert.ok(daily.dailyPriority(peer, data, now, groups).weight > daily.dailyPriority(peer, data, now).weight)
  const samples = [...new Map(bank.map((item) => [item.categoryId, item])).values()]
  assert.equal(draw(samples, data).length, 9)
})

test('weighted draws respond to both study data and the supplied random source', () => {
  const target = bank.at(-1)
  const data = history([target], wrong(2))
  assert.ok(!ids(draw(bank)).has(target.id))
  assert.ok(ids(draw(bank, data)).has(target.id))
  let i = 0
  const random = () => ++i / (bank.length + 1)
  assert.ok(ids(daily.createDailyCycleSession(bank, empty, now, random)).has(target.id))
})

test('full pools mix 13 reviews, 8 unseen, 6 stale and 3 practice items', () => {
  const data = { ...empty, records: {
    ...history(bank.slice(0, 35), wrong(2)).records,
    ...history(bank.slice(35, 65), correct(20, 5)).records,
    ...history(bank.slice(65, 95), correct(2, 3)).records,
  } }
  const counts = {}
  for (const q of draw(bank, data)) {
    const { bucket } = daily.dailyPriority(q, data, now)
    counts[bucket] = (counts[bucket] ?? 0) + 1
  }
  assert.deepEqual(counts, { review: 13, unseen: 8, stale: 6, practice: 3 })
})

test('short pools use distinct eligible IDs only and balanced themes alternate', () => {
  const other = { ...bank[0], id: 'other', qualificationId: 'color2' }
  assert.equal(draw([]).length, 0)
  assert.equal(draw([other, bank[0], bank[0], questions.find((q) => q.choices.length !== 4)]).length, 1)
  const pool = Array.from({ length: 30 }, (_, i) => ({
    ...bank[0], id: String(i), categoryId: String(i % 2), marketing: { concept: String(i % 2) },
  }))
  const session = draw(pool)
  assert.equal(ids(session).size, 30)
  session.slice(1).forEach((q, i) => {
    assert.notEqual(q.categoryId, session[i].categoryId)
    assert.notEqual(q.marketing.concept, session[i].marketing.concept)
  })
})

test('another round re-scores saved answers, avoiding repeats even when every item is cooling', () => {
  const first = draw(questions)
  assert.equal(first.length, 30)
  const data = history(first, correct(0))
  data.records[first[0].id] = wrong(0)
  for (const next of [draw(questions, data), draw(questions, history(bank, correct(0)), first)]) {
    assert.equal(next.length, 30)
    assert.ok(next.every((q) => !ids(first).has(q.id)))
  }
})

test('a miss can schedule a distinct subConcept peer later without displacing reviews', () => {
  const q = bank[0]
  const session = [q, ...bank.filter((item) => item.categoryId !== q.categoryId).slice(0, 29)]
  const peer = { ...q, id: 'peer' }
  const similar = { ...q, id: 'similar', marketing: { ...q.marketing, subConcept: 'other' } }
  const pool = [...session, similar, peer]
  const data = history([session[15]], wrong(2))
  const plan = daily.planFollowUp(session, 0, pool, data, now, fixed)
  assert.equal(plan.slot, 16)
  assert.equal(plan.question.id, peer.id)
  assert.equal(daily.planFollowUp(session, 0, session, data, now), null)
  assert.equal(daily.planFollowUp(session, 0, pool, history([peer], correct(0)), now).question.id, similar.id)
  session[plan.slot] = peer
  assert.equal(daily.planFollowUp(session, 0, pool, data, now), null)
  assert.equal(daily.planFollowUp([...session, q], 30, pool, data, now), null)
})

test('round summary ranks only misses, with domain-only and perfect rounds supported', () => {
  const sample = bank.find((q) => q.categoryId === 'theme-9-service-marketing')
  const later = { ...sample, marketing: { ...sample.marketing, concept: null, subConcept: null } }
  const { domains, concepts } = daily.cycleMistakes([later, bank[0], bank[1]], [false, false, true])
  assert.equal(domains.length, 2)
  assert.equal(concepts.length, 1)
  assert.equal(concepts[0][1], 1)
  assert.equal(daily.cycleMistakes([later], [true]).domains.length, 0)
})

test('daily answers use canonical indexes and round-trip through old storage, filters and backup', async () => {
  const [first, second] = draw(bank)
  const displayed = engine.prepareQuestion(first)
  assert.equal(engine.originalAnswerIndex(displayed, displayed.correctIndex), first.correctIndex)
  const answer = engine.originalAnswerIndex(displayed, (displayed.correctIndex + 1) % 4)
  const data = store.toggleFlag(store.recordAnswer(empty, first.id, answer, false), first.id)
  store.saveStudyData(data)
  store.exportStudyData(store.loadStudyData())
  store.clearStudyData()
  const restored = await store.importStudyData(downloads.at(-1))
  assert.equal(restored.version, 1)
  assert.equal(store.loadStudyData().records[first.id].lastAnswer, answer)
  const filter = (mode) => ids(engine.filterQuestions([first, second], restored, { mode }))
  assert.deepEqual(filter('all'), new Set([first.id, second.id]))
  assert.deepEqual(filter('mistakes'), new Set([first.id]))
  assert.deepEqual(filter('flagged'), new Set([first.id]))
  assert.deepEqual(filter('unanswered'), new Set([second.id]))
})
