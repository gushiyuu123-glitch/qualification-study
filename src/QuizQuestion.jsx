export default function QuizQuestion({
  question, index, total, selectedAnswer, onAnswer, feedback = false, disabled = false, headingRef,
}) {
  const showCorrectness = feedback && selectedAnswer !== null

  return (
    <>
      <div className="question-meta">
        <span>
          {question.sourceLabel} / {question.categoryLabel}
        </span>
        <strong>
          {index + 1} / {total}
        </strong>
      </div>

      <article className="question-card">
        <div className="question-label">
          <span>{question.number}</span>
          {question.demo && <em>DEMO</em>}
        </div>

        <h1 ref={headingRef} tabIndex={headingRef ? -1 : undefined}>{question.prompt}</h1>

        {question.image && (
          <figure className="question-image">
            <img
              src={question.image.src}
              alt={question.image.alt}
            />
          </figure>
        )}

        {question.code && (
          <pre className="code-block">
            <code>{question.code}</code>
          </pre>
        )}

        <div className="choice-list">
          {question.choices.map((choice, choiceIndex) => {
            const choiceText =
              typeof choice === 'string' ? choice : choice.text
            const isChoiceCorrect = showCorrectness && choiceIndex === question.correctIndex
            const isChoiceSelected = choiceIndex === selectedAnswer
            const classNames = [
              'choice-button',
              isChoiceCorrect ? 'is-correct' : '',
              showCorrectness && isChoiceSelected && !isChoiceCorrect
                ? 'is-wrong'
                : '',
              isChoiceSelected ? 'is-selected' : '',
            ]
              .filter(Boolean)
              .join(' ')

            return (
              <button
                className={classNames}
                type="button"
                key={`${question.id}-${choiceIndex}`}
                onClick={() => onAnswer(choiceIndex)}
                disabled={disabled || showCorrectness}
                aria-pressed={feedback ? undefined : isChoiceSelected}
              >
                <span className="choice-number">{choiceIndex + 1}</span>
                <span className="choice-content">
                  {typeof choice !== 'string' && choice.colors && (
                    <span className="swatch-row" aria-hidden="true">
                      {choice.colors.map((color) => (
                        <i key={color} style={{ backgroundColor: color }} />
                      ))}
                    </span>
                  )}
                  <span>{choiceText}</span>
                </span>
              </button>
            )
          })}
        </div>
      </article>
    </>
  )
}
