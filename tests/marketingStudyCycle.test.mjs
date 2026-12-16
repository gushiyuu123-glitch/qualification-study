import assert from 'node:assert/strict'
import test from 'node:test'
import { loadMarketingModules } from './support/marketingModules.mjs'

const { questions, sourceCycle, store, engine, daily, mock, downloads } = await loadMarketingModules()
const { createMarketingStudyCycle, marketingCycleProgress } = sourceCycle
const official = 'official-workbook'
const original = 'marketing-original'
const empty = store.createEmptyStudyData()
const fromSource = (sourceId) => questions.filter((question) => question.sourceId === sourceId)
const progress = (data, sourceId) => ({ ...marketingCycleProgress(questions, data, sourceId) })
const draw = (data, sourceId, weakOnly = false) => createMarketingStudyCycle(questions, data, { sourceId, weakOnly })
const ids = (session) => Array.from(session, ({ id }) => id)
const record = (correct, wrong, fields = {}) => ({
  ...store.getRecord(empty, 'unused'), attempts: correct + wrong, correct, wrong,
  lastResult: 'correct', lastAnsweredAt: '2026-12-12T00:00:00.000Z', ...fields,
})

test('textbook draws 30 random questions from all 76 official questions regardless of answer history', () => {
  const textbook = fromSource(official)
  const eligible = new Set(ids(textbook))
  const foreign = { ...textbook[0], id: 'some-other-qualification', qualificationId: 'color-2' }
  const bank = [...questions, textbook[0], foreign]
  const answered = store.recordAnswer(empty, textbook[0].id, textbook[0].correctIndex, true)
  const drawTextbook = (data, random) => createMarketingStudyCycle(bank, data, { sourceId: official }, random)

  assert.equal(eligible.size, 76)
  assert.equal(textbook.filter(({ choices }) => choices.length !== 4).length, 11)
  assert.deepEqual(progress(answered, official), { total: 76, answered: 1, weak: 0 })
  const firstDraw = ids(drawTextbook(empty, () => 0.99))
  assert.ok(firstDraw.includes(textbook[0].id))
  assert.deepEqual(ids(drawTextbook(answered, () => 0.99)), firstDraw)

  let seed = 17
  const seededRandom = () => {
    seed = (seed * 48271) % 2147483647
    return seed / 2147483647
  }
  const seen = new Set()
  for (let round = 0; round < 20; round++) {
    const session = ids(drawTextbook(answered, seededRandom))
    assert.equal(session.length, 30)
    assert.equal(new Set(session).size, 30)
    assert.notDeepEqual(session, firstDraw)
    for (const id of session) seen.add(id)
  }
  assert.deepEqual(seen, eligible)
})

test('original covers every question, taking every unseen question before repeats', () => {
  const total = 340
  let data = empty
  const seen = new Set()
  const other = fromSource(official)[0]
  const [first] = fromSource(original)
  const foreign = { ...first, id: 'some-other-qualification', qualificationId: 'color-2' }
  const bank = [...questions, first, foreign]
  assert.deepEqual({ ...marketingCycleProgress(bank, data, original) }, { total, answered: 0, weak: 0 })

  while (seen.size < total) {
    const session = createMarketingStudyCycle(bank, data, { sourceId: original })
    assert.equal(session.length, 30)
    assert.equal(new Set(ids(session)).size, 30)
    assert.ok(session.every((question) => question.sourceId === original && question.qualificationId === 'marketing'))
    const priorityCount = Math.min(30, total - seen.size)
    assert.ok(session.slice(0, priorityCount).every(({ id }) => !seen.has(id)))
    assert.ok(session.slice(priorityCount).every(({ id }) => seen.has(id)))
    for (const question of session) {
      data = store.recordAnswer(data, question.id, question.correctIndex, true)
      seen.add(question.id)
    }
  }

  assert.deepEqual(seen, new Set(ids(fromSource(original))))
  assert.equal(store.getRecord(data, other.id).attempts, 0)
  assert.deepEqual(progress(data, original), { total, answered: total, weak: 0 })
})

test('original coverage following the first pass orders by fewer answers and then older last answer', () => {
  const [more, newer, older, equallyOld, unknown] = fromSource(original)
  const records = Object.fromEntries(fromSource(original).map(({ id }) => [id, record(6, 0)]))
  Object.assign(records, {
    [more.id]: record(2, 0, { lastAnsweredAt: '2026-01-01T00:00:00Z' }),
    [newer.id]: record(1, 0),
    [older.id]: record(1, 0, { lastAnsweredAt: '2026-11-10T00:00:00Z' }),
    [equallyOld.id]: record(1, 0, { lastAnsweredAt: '2026-11-10T00:00:00Z' }),
    [unknown.id]: record(1, 0, { lastAnsweredAt: null }),
  })
  assert.deepEqual(ids(draw({ ...empty, records }, original).slice(0, 5)),
    [unknown.id, older.id, equallyOld.id, newer.id, more.id])
})

test('weak modes enforce source and past failures, rank heavy misses first, and never pad the round', () => {
  const [never, onlyCorrect, fewer, many, recentlyWrong, flagged, highRate] = fromSource(official)
  const [otherWeak, otherOnlyCorrect, otherWeakAgain] = fromSource(original)
  const records = {
    [never.id]: record(0, 0, { flagged: true }),
    [onlyCorrect.id]: record(1, 0, { flagged: true }),
    [fewer.id]: record(0, 1, { flagged: true, lastResult: 'wrong' }),
    [many.id]: record(19, 4),
    [recentlyWrong.id]: record(4, 2, { lastResult: 'wrong' }),
    [flagged.id]: record(4, 2, { flagged: true }),
    [highRate.id]: record(1, 2, { lastResult: 'wrong' }),
    [otherWeak.id]: record(1, 2),
    [otherOnlyCorrect.id]: record(1, 0),
    [otherWeakAgain.id]: record(3, 1),
  }
  const data = { ...empty, records }
  assert.deepEqual(ids(draw(data, official, true)),
    [many.id, highRate.id, recentlyWrong.id, flagged.id, fewer.id])
  assert.deepEqual(ids(draw(data, original, true)), [otherWeak.id, otherWeakAgain.id])
  assert.deepEqual(progress(data, official), { total: 76, answered: 6, weak: 5 })
  assert.deepEqual(progress(data, original), { total: 340, answered: 3, weak: 2 })
  assert.equal(draw(empty, official, true).length, 0)
  assert.equal(draw(empty, original, true).length, 0)
})

test('each weak round is capped at 30 unique IDs ranked by wrong count', () => {
  for (const sourceId of [official, original]) {
    const candidates = fromSource(sourceId).slice(0, 35)
    const records = Object.fromEntries(candidates.map(({ id }, index) => [id, record(0, index + 1)]))
    const data = { ...empty, records }
    const session = createMarketingStudyCycle([...questions, ...candidates], data, { sourceId, weakOnly: true })
    assert.deepEqual(ids(session), ids(candidates.slice(5).reverse()))
    assert.equal(new Set(ids(session)).size, 30)
    assert.equal(progress(data, sourceId).weak, 35)
  }
})

test('cycle answers share canonical history, backup, flags and reasons with all other modes', async () => {
  const [officialQuestion] = draw(empty, official)
  const [originalQuestion] = draw(empty, original).map(engine.prepareQuestion)
  const shownIndex = (originalQuestion.correctIndex + 1) % originalQuestion.choices.length
  let data = store.recordAnswer(empty, officialQuestion.id, officialQuestion.correctIndex, true)
  data = store.recordAnswer(data, originalQuestion.id, engine.originalAnswerIndex(originalQuestion, shownIndex), false)
  data = store.toggleFlag(data, originalQuestion.id)
  data = store.addMistakeReason(data, originalQuestion.id, 'knowledge')
  store.exportStudyData(data)
  const restored = await store.importStudyData(downloads.at(-1))
  assert.deepEqual(ids(draw(restored, original, true)), [originalQuestion.id])
  assert.deepEqual(progress(restored, official), { total: 76, answered: 1, weak: 0 })
  assert.deepEqual(progress(restored, original), { total: 340, answered: 1, weak: 1 })
  const history = restored.records[originalQuestion.id]
  assert.equal(history.lastAnswer, engine.originalAnswerIndex(originalQuestion, shownIndex))
  assert.equal(history.streak, 0)
  assert.equal(history.lastResult, 'wrong')
  assert.ok(history.lastAnsweredAt)
  assert.equal(history.flagged, true)
  assert.equal(history.reasons.knowledge, 1)
})

test('the complete bank and the six-section, 60-minute mock stay intact', () => {
  assert.equal(questions.length, 416)
  assert.equal(questions.filter(daily.isDailyCycleQuestion).length, 405)
  const selected = mock.createMarketingMockExam(questions, 0)
  assert.equal(selected.questions.length, 30)
  assert.equal(mock.mockSecondsRemaining(selected.startedAt, 0), 3600)
  for (let section = 1; section <= 6; section++) {
    assert.equal(selected.questions.filter((question) => question.marketing.section === section).length, 5)
  }
})
