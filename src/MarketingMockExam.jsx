import { useEffect, useRef } from 'react'
import QuizQuestion from './QuizQuestion.jsx'
import {
  gradeMarketingMockExam,
  mockExamLength,
  mockExamMinutes,
  mockPassingScore,
} from './lib/marketingMockExam.js'
import './MarketingMockExam.css'

export function MockExamTimer({ seconds }) {
  const minutes = String(Math.floor(seconds / 60)).padStart(2, '0')
  const remainder = String(seconds % 60).padStart(2, '0')
  return <span className="mock-exam-timer" role="timer">残り {minutes}:{remainder}</span>
}

function MockExamResults({ exam, headingRef, onBack }) {
  const result = gradeMarketingMockExam(exam.questions, exam.answers)
  return (
    <div className="screen mock-exam-results">
      <section className="page-title">
        <p className="eyebrow">マーケティング検定3級</p>
        <h1 ref={headingRef} tabIndex={-1}>模試結果</h1>
        {exam.status === 'timed-out' && <p role="status">制限時間に達しました。未回答は不正解として集計しています。</p>}
      </section>

      <section className="result-summary" aria-label="総合結果">
        <div><span>正解</span><strong>{result.correct} / {result.total}</strong></div>
        <div><span>正答率</span><strong>{result.accuracy}%</strong></div>
        <div><span>判定</span><strong>{result.passed ? '合格圏' : 'あと一歩'}</strong></div>
      </section>

      <section className="section-block">
        <div className="section-heading"><h2>セクション別結果</h2></div>
        <dl className="mock-exam-sections">
          {result.sections.map(({ section, label, correct, total }) => (
            <div key={section}>
              <dt><strong>Section {section}</strong><span>{label}</span></dt>
              <dd>{correct} / {total}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="section-block">
        <div className="section-heading"><h2>今回の誤答</h2><span>{result.misses.length}問</span></div>
        {result.misses.length === 0 && <p className="quiet-copy">全問正解です。</p>}
        {result.misses.map(({ question, index, selected }) => (
          <details className="mock-exam-miss" key={question.id}>
            <summary><span>第{index + 1}問</span> {question.prompt}</summary>
            <dl>
              <div><dt>自分の回答</dt><dd>{selected === null ? '未回答' : question.choices[selected]}</dd></div>
              <div><dt>正答</dt><dd>{question.choices[question.correctIndex]}</dd></div>
              <div><dt>解説</dt><dd>{question.explanation}</dd></div>
              {question.caution && <div><dt>要注意</dt><dd>{question.caution}</dd></div>}
            </dl>
          </details>
        ))}
      </section>

      <button className="secondary-action" type="button" onClick={onBack}>資格トップへ戻る</button>
    </div>
  )
}

export default function MarketingMockExam({ exam, onStart, onBack, onNext }) {
  const { attempt, dispatch, seconds } = exam
  const heading = useRef(null)
  const status = attempt?.status
  const index = attempt?.index
  useEffect(() => {
    heading.current?.focus()
  }, [status, index])

  if (!attempt) {
    return (
      <div className="screen mock-exam-setup">
        <section className="page-title">
          <h1 ref={heading} tabIndex={-1}>マーケティング検定3級 模試</h1>
        </section>
        <dl className="result-summary" aria-label="模試の条件">
          <div><dt>問題数</dt><dd>{mockExamLength}問</dd></div>
          <div><dt>制限時間</dt><dd>{mockExamMinutes}分</dd></div>
          <div><dt>合格圏</dt><dd>{mockPassingScore}問以上</dd></div>
        </dl>
        <ul className="mock-exam-rules">
          <li>QUALIFYでは6セクションを均等に出題します。</li>
          <li>解答中は正誤・解説を表示しません。</li>
          <li>終了後に結果と弱点を確認できます。</li>
          <li>開始後は画面を離れても制限時間が進みます。</li>
        </ul>
        <button className="primary-action" type="button" onClick={onStart}>
          <span>模試を開始する</span><span aria-hidden="true">→</span>
        </button>
      </div>
    )
  }

  if (attempt.status !== 'active') {
    return <MockExamResults exam={attempt} headingRef={heading} onBack={onBack} />
  }

  const selected = attempt.answers[index]
  return (
    <div className="screen quiz-screen mock-exam-active">
      <p className="eyebrow">マーケティング検定3級 模試</p>
      <QuizQuestion
        question={attempt.questions[index]}
        index={index}
        total={attempt.questions.length}
        selectedAnswer={selected}
        onAnswer={(choice) => dispatch({ type: 'answer', index: choice })}
        disabled={seconds === 0}
        headingRef={heading}
      />
      <button className="next-button" type="button" disabled={selected === null || seconds === 0} onClick={onNext}>
        {index + 1 === attempt.questions.length ? '模試を終了する' : '次の問題'}
        <span aria-hidden="true">→</span>
      </button>
    </div>
  )
}
