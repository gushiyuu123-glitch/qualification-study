import assert from 'node:assert/strict'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import { loadMarketingModules } from './support/marketingModules.mjs'

const { questions, daily, mock, store, engine, downloads } = await loadMarketingModules()
const startedAt = Date.UTC(2026, 11, 13)
const bank = questions.filter(daily.isDailyCycleQuestion)

test('mock draws 30 distinct four-choice questions, with five from each existing section', () => {
  assert.equal(questions.length, 416)
  assert.equal(bank.length, 405)
  const eligibleIds = new Set(bank.map((question) => question.id))
  const snapshot = JSON.stringify(questions)
  for (const random of [() => 0.15, () => 0.85]) {
    const selected = mock.selectMarketingMockQuestions([
      ...questions, questions[0], { ...bank[0], id: 'foreign', qualificationId: 'color-2' },
    ], random)
    assert.equal(selected.length, 30)
    assert.equal(new Set(selected.map((question) => question.id)).size, 30)
    assert.ok(selected.every((question) => eligibleIds.has(question.id) && question.choices.length === 4))
    for (let section = 1; section <= 6; section++) {
      assert.equal(selected.filter((question) => question.marketing.section === section).length, 5)
    }
  }
  const first = mock.selectMarketingMockQuestions(questions, () => 0.15)
  const second = mock.selectMarketingMockQuestions(questions, () => 0.85)
  assert.notDeepEqual(Array.from(first, ({ id }) => id), Array.from(second, ({ id }) => id))
  const short = questions.filter((question) => question.marketing.section !== 1)
  assert.equal(mock.selectMarketingMockQuestions(short).length, 0)
  assert.equal(daily.createDailyCycleSession(questions, store.createEmptyStudyData(),
    new Date(startedAt), () => 0.5).length, 30)
  assert.equal(JSON.stringify(questions), snapshot)
})

const attempt = mock.createMarketingMockExam(questions, startedAt)
const answersWithScore = (score) => attempt.questions.map((question, index) =>
  index < score ? question.correctIndex : (question.correctIndex + 1) % 4)

test('score uses 30 as the denominator and passes at exactly 21, with marks per section', () => {
  for (const [correct, percent, passes] of [[21, 70, true], [20, 67, false], [30, 100, true], [0, 0, false]]) {
    const result = mock.gradeMarketingMockExam(attempt.questions, answersWithScore(correct))
    assert.equal(result.correct, correct)
    assert.equal(result.total, 30)
    assert.equal(result.accuracy, percent)
    assert.equal(result.passed, passes)
    assert.equal(result.misses.length, 30 - correct)
    assert.equal(result.sections.length, 6)
    assert.ok(result.sections.every(({ label, total }) => label && total === 5))
    assert.equal(result.sections.reduce((sum, row) => sum + row.correct, 0), correct)
  }
})

test('deadline uses wall time, ends on a tick, and rejects actions at or after expiration', () => {
  const deadline = startedAt + 60 * 60 * 1000
  assert.equal(mock.mockSecondsRemaining(startedAt, startedAt), 3600)
  assert.equal(mock.mockSecondsRemaining(startedAt, startedAt + 15_250), 3585)
  assert.equal(mock.mockSecondsRemaining(startedAt, deadline - 1), 1)
  assert.equal(mock.mockSecondsRemaining(startedAt, deadline), 0)

  const first = mock.advanceMarketingMockExam(attempt, { type: 'answer', index: attempt.questions[0].correctIndex }, deadline - 1)
  const timedOut = mock.advanceMarketingMockExam(first, { type: 'tick' }, deadline)
  assert.equal(timedOut.status, 'timed-out')
  const result = mock.gradeMarketingMockExam(timedOut.questions, timedOut.answers)
  assert.equal(result.correct, 1)
  assert.equal(result.misses.filter(({ selected }) => selected === null).length, 29)
  assert.equal(mock.advanceMarketingMockExam(timedOut, { type: 'next' }, deadline), timedOut)

  const late = mock.advanceMarketingMockExam(attempt, { type: 'answer', index: 0 }, deadline)
  assert.equal(late.status, 'timed-out')
  assert.equal(late.answers[0], null)
})

test('answer selection and next preserve the prepared order across reload', () => {
  const notAnswered = mock.advanceMarketingMockExam(attempt, { type: 'next' }, startedAt)
  assert.equal(notAnswered, attempt)
  let current = attempt
  for (let index = 0; index < 30; index++) {
    current = mock.advanceMarketingMockExam(current, { type: 'answer', index: index % 4 }, startedAt)
    if (index === 15) {
      const snapshot = JSON.parse(JSON.stringify(mock.snapshotMarketingMockExam(current)))
      const restored = mock.restoreMarketingMockExam(questions, snapshot)
      assert.deepEqual(JSON.parse(JSON.stringify(restored)), JSON.parse(JSON.stringify(current)))
      assert.equal(restored.startedAt, startedAt)
      const broken = { ...snapshot, items: [snapshot.items[1], ...snapshot.items.slice(1)] }
      assert.equal(mock.restoreMarketingMockExam(questions, broken), null)
      current = restored
    }
    current = mock.advanceMarketingMockExam(current, { type: 'next' }, startedAt)
  }
  assert.equal(current.status, 'complete')
  for (const question of current.questions) {
    const canonical = bank.find(({ id }) => id === question.id)
    if (canonical.shuffleChoices) {
      assert.ok(question.choiceOrder)
      assert.equal(engine.originalAnswerIndex(question, question.correctIndex), canonical.correctIndex)
    } else {
      assert.equal(question, canonical)
    }
  }
})

test('history records only submitted answers with canonical indexes and retains backup compatibility', async () => {
  const answers = attempt.questions.map((question, index) =>
    index < 2 ? (index === 0 ? question.correctIndex : (question.correctIndex + 1) % 4) : null)
  const seeded = store.toggleFlag(store.createEmptyStudyData(), attempt.questions[0].id)
  const data = mock.recordMarketingMockExam(seeded, { ...attempt, status: 'timed-out', answers })
  assert.equal(data.completedSessions, 1)
  assert.equal(Object.keys(data.records).length, 2)
  for (const [index, question] of attempt.questions.slice(0, 2).entries()) {
    const record = data.records[question.id]
    assert.equal(record.attempts, 1)
    assert.equal(record.lastAnswer, engine.originalAnswerIndex(question, answers[index]))
    assert.equal(record.lastResult, index === 0 ? 'correct' : 'wrong')
  }
  assert.ok(data.records[attempt.questions[0].id].flagged)
  store.exportStudyData(data)
  const restored = await store.importStudyData(downloads.at(-1))
  assert.equal(JSON.stringify(restored.records), JSON.stringify(data.records))
})

test('rendered mock hides feedback while answering and shows only misses after it finishes', async () => {
  const server = await createServer({
    root: fileURLToPath(new URL('../', import.meta.url)),
    appType: 'custom',
    server: { middlewareMode: true, ws: false, watch: null },
  })
  try {
    const { default: MarketingMockExam, MockExamTimer } = await server.ssrLoadModule('/src/MarketingMockExam.jsx')
    const { default: QuizQuestion } = await server.ssrLoadModule('/src/QuizQuestion.jsx')
    const sample = {
      ...attempt.questions[0],
      choices: ['回答A', '回答B', '回答C', '回答D'],
      correctIndex: 0,
      explanation: '答え合わせ用の解説',
      caution: '答え合わせ用の注意点',
    }
    const questionsForView = [sample, ...attempt.questions.slice(1)]
    const answers = [1, ...attempt.questions.slice(1).map(({ correctIndex }) => correctIndex)]
    const render = (status) => renderToStaticMarkup(createElement(MarketingMockExam, {
      exam: { attempt: { ...attempt, status, questions: questionsForView, answers }, seconds: 3600 },
    }))
    const active = render('active')
    assert.match(active, /aria-pressed="true"/)
    assert.match(active, /次の問題/)
    assert.doesNotMatch(active, /is-correct|is-wrong|answer-panel|今回の誤答|正答|答え合わせ用/)
    assert.match(renderToStaticMarkup(createElement(MockExamTimer, { seconds: 3600 })), /残り 60:00/)
    const finished = render('complete')
    assert.match(finished, /29 \/ 30/)
    assert.match(finished, /合格圏/)
    assert.match(finished, /今回の誤答/)
    assert.equal(finished.match(/class="mock-exam-miss"/g)?.length, 1)
    assert.match(finished, /自分の回答.*回答B/)
    assert.match(finished, /正答.*回答A/)
    assert.match(finished, /答え合わせ用の解説/)
    assert.match(finished, /答え合わせ用の注意点/)
    assert.match(render('timed-out'), /制限時間に達しました/)
    const regular = renderToStaticMarkup(createElement(QuizQuestion, {
      question: sample, index: 0, total: 5, selectedAnswer: 1, feedback: true,
    }))
    assert.match(regular, /is-correct/)
    assert.match(regular, /is-wrong/)
  } finally {
    await server.close()
  }
})
