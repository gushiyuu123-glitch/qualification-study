import { useCallback, useEffect, useRef, useState } from 'react'
import {
  advanceMarketingMockExam,
  createMarketingMockExam,
  mockExamMinutes,
  mockSecondsRemaining,
  recordMarketingMockExam,
  restoreMarketingMockExam,
  snapshotMarketingMockExam,
} from './lib/marketingMockExam.js'

const storageKey = 'qualify-marketing-mock-v1'

function loadExam(bank) {
  try {
    return restoreMarketingMockExam(bank, JSON.parse(window.sessionStorage.getItem(storageKey)))
  } catch {
    return null
  }
}

function saveExam(exam) {
  try {
    if (exam.status === 'active') {
      window.sessionStorage.setItem(storageKey, JSON.stringify(snapshotMarketingMockExam(exam)))
    } else {
      window.sessionStorage.removeItem(storageKey)
    }
  } catch {
    // The current attempt can still be completed in memory.
  }
}

export default function useMarketingMockExam(bank, setStudyData) {
  const [attempt, setAttempt] = useState(() => loadExam(bank))
  const current = useRef(attempt)
  const [seconds, setSeconds] = useState(() =>
    attempt ? mockSecondsRemaining(attempt.startedAt, Date.now()) : mockExamMinutes * 60,
  )
  const active = attempt?.status === 'active'

  const dispatch = useCallback((action) => {
    const exam = current.current
    if (exam?.status !== 'active') return
    const now = Date.now()
    const next = advanceMarketingMockExam(exam, action, now)
    setSeconds(mockSecondsRemaining(exam.startedAt, now))
    if (next === exam) return

    // A timeout and a button press may arrive together. Only the first transition can finish.
    current.current = next
    saveExam(next)
    setAttempt(next)
    if (next.status !== 'active') {
      setStudyData((data) => recordMarketingMockExam(data, next))
    }
  }, [setStudyData])

  useEffect(() => {
    if (!active) return undefined
    const tick = () => dispatch({ type: 'tick' })
    const first = window.setTimeout(tick, 0)
    const interval = window.setInterval(tick, 250)
    document.addEventListener('visibilitychange', tick)
    return () => {
      window.clearTimeout(first)
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [active, dispatch])

  function start() {
    if (current.current?.status === 'active') return true
    const exam = createMarketingMockExam(bank, Date.now())
    if (!exam) return false
    current.current = exam
    saveExam(exam)
    setAttempt(exam)
    setSeconds(mockExamMinutes * 60)
    return true
  }

  function clearResult() {
    if (current.current?.status === 'active') return
    current.current = null
    setAttempt(null)
  }

  return { attempt, active, seconds, start, clearResult, dispatch }
}
