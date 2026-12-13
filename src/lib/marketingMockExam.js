import { marketingDomains } from '../data/marketingTaxonomy.js'
import { isDailyCycleQuestion } from './dailyCycle.js'
import {
  originalAnswerIndex,
  prepareQuestion,
  shuffle,
  withChoiceOrder,
} from './quizEngine.js'
import { completeSession, recordAnswer } from './studyStore.js'

const sections = [1, 2, 3, 4, 5, 6]
const questionsPerSection = 5
export const mockExamLength = sections.length * questionsPerSection
export const mockExamMinutes = 60
export const mockPassingScore = 21
const durationMs = mockExamMinutes * 60 * 1000

const labels = new Map(sections.map((section) => [
  section,
  marketingDomains.filter((domain) => domain.section === section)
    .map((domain) => domain.label).join(' / '),
]))

export function selectMarketingMockQuestions(bank, random = Math.random) {
  const eligible = [...new Map(bank.filter(isDailyCycleQuestion)
    .map((question) => [question.id, question])).values()]
  // QUALIFY samples an equal number per section for its own diagnostic results.
  const selected = sections.flatMap((section) =>
    shuffle(eligible.filter((question) => question.marketing?.section === section), random)
      .slice(0, questionsPerSection),
  )
  return selected.length === mockExamLength ? shuffle(selected, random) : []
}

export function createMarketingMockExam(bank, startedAt) {
  const questions = selectMarketingMockQuestions(bank).map(prepareQuestion)
  if (questions.length === 0) return null
  return {
    startedAt,
    status: 'active',
    questions,
    index: 0,
    answers: questions.map(() => null),
  }
}

export function mockSecondsRemaining(startedAt, now) {
  return Math.ceil(Math.max(0, Math.min(durationMs, startedAt + durationMs - now)) / 1000)
}

export function advanceMarketingMockExam(exam, action, now) {
  if (!exam || exam.status !== 'active') return exam
  if (mockSecondsRemaining(exam.startedAt, now) === 0) {
    return { ...exam, status: 'timed-out' }
  }
  if (action.type === 'answer' && isChoiceIndex(action.index)) {
    const answers = [...exam.answers]
    answers[exam.index] = action.index
    return { ...exam, answers }
  }
  if (action.type === 'next' && exam.answers[exam.index] !== null) {
    return exam.index + 1 === exam.questions.length
      ? { ...exam, status: 'complete' }
      : { ...exam, index: exam.index + 1 }
  }
  return exam
}

export function gradeMarketingMockExam(questions, answers) {
  const sectionResults = sections.map((section) => ({
    section, label: labels.get(section), correct: 0, total: 0,
  }))
  const misses = []
  let correct = 0
  questions.forEach((question, index) => {
    const result = sectionResults[question.marketing.section - 1]
    result.total++
    if (answers[index] === question.correctIndex) {
      correct++
      result.correct++
    } else {
      misses.push({ question, index, selected: answers[index] ?? null })
    }
  })
  return {
    correct,
    total: questions.length,
    accuracy: Math.round(100 * correct / questions.length),
    passed: correct >= mockPassingScore,
    sections: sectionResults,
    misses,
  }
}

export function recordMarketingMockExam(studyData, exam) {
  const recorded = exam.questions.reduce((data, question, index) => {
    const selected = exam.answers[index]
    if (selected === null) return data
    return recordAnswer(data, question.id, originalAnswerIndex(question, selected),
      selected === question.correctIndex)
  }, studyData)
  return completeSession(recorded)
}

function isChoiceIndex(index) {
  return Number.isInteger(index) && index >= 0 && index < 4
}

export function snapshotMarketingMockExam(exam) {
  return {
    startedAt: exam.startedAt,
    items: exam.questions.map((question) => ({
      id: question.id,
      order: question.choiceOrder ?? null,
    })),
    index: exam.index,
    answers: exam.answers,
  }
}

export function restoreMarketingMockExam(bank, snapshot) {
  if (!snapshot || !Number.isSafeInteger(snapshot.startedAt)
    || snapshot.startedAt < 0
    || !Number.isInteger(snapshot.index) || snapshot.index < 0 || snapshot.index >= mockExamLength
    || !Array.isArray(snapshot.items) || snapshot.items.length !== mockExamLength
    || !Array.isArray(snapshot.answers) || snapshot.answers.length !== mockExamLength
    || !snapshot.answers.every((answer, index) => (
      (index <= snapshot.index && isChoiceIndex(answer)) ||
      (index >= snapshot.index && answer === null)
    ))) return null

  const byId = new Map(bank.filter(isDailyCycleQuestion).map((question) => [question.id, question]))
  const questions = []
  for (const item of snapshot.items) {
    const question = byId.get(item?.id)
    if (!question) return null
    if (question.shuffleChoices === true) {
      const order = item.order
      if (!Array.isArray(order) || order.length !== 4 || new Set(order).size !== 4
        || !order.every(isChoiceIndex)) return null
      questions.push(withChoiceOrder(question, order))
    } else {
      if (item.order !== null) return null
      questions.push(question)
    }
  }
  if (new Set(questions.map((question) => question.id)).size !== mockExamLength
    || !sections.every((section) => questions.filter((question) =>
      question.marketing?.section === section).length === questionsPerSection)) return null

  return {
    startedAt: snapshot.startedAt,
    index: snapshot.index,
    answers: snapshot.answers,
    questions,
    status: 'active',
  }
}
