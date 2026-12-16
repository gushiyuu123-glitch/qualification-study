import { shuffle } from './quizEngine.js'
import { getRecord } from './studyStore.js'

const maxQuestions = 30

function sourceQuestions(questions, sourceId) {
  const matching = questions.filter((question) =>
    question.qualificationId === 'marketing' && question.sourceId === sourceId,
  )
  return [...new Map(matching.map((question) => [question.id, question])).values()]
}

export function marketingCycleProgress(questions, data, sourceId) {
  const bank = sourceQuestions(questions, sourceId)
  let answered = 0
  let weak = 0
  for (const { id } of bank) {
    const record = getRecord(data, id)
    if (record.attempts > 0) answered++
    if (record.wrong > 0) weak++
  }
  return { total: bank.length, answered, weak }
}

function lastAnswered(record) {
  return Date.parse(record.lastAnsweredAt) || 0
}

function weakness(record) {
  const wrongRate = record.wrong / Math.max(1, record.attempts)
  const unresolved = Math.max(0, record.wrong - record.correct)
  return 4 * wrongRate + unresolved
    + (record.lastResult === 'wrong' ? 2 : 0)
    + (record.flagged ? 1 : 0)
}

export function createMarketingStudyCycle(questions, data, { sourceId, weakOnly }, random = Math.random) {
  const bank = sourceQuestions(questions, sourceId)
  if (sourceId === 'official-workbook' && !weakOnly) {
    return shuffle(bank, random).slice(0, maxQuestions)
  }

  const entries = bank.map((question) => ({
    question,
    record: getRecord(data, question.id),
  }))
  const ordered = weakOnly
    ? entries.filter(({ record }) => record.wrong > 0)
      .sort(({ record: a }, { record: b }) =>
        b.wrong - a.wrong || weakness(b) - weakness(a) || lastAnswered(a) - lastAnswered(b),
      )
    : entries.sort(({ record: a }, { record: b }) =>
      a.attempts - b.attempts || lastAnswered(a) - lastAnswered(b),
    )
  return ordered.slice(0, maxQuestions).map(({ question }) => question)
}
