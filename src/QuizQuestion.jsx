const fillBlankMarkers = '①②③④⑤⑥⑦⑧⑨⑩'

function splitFillBlankChoice(choiceText) {
  const parts = choiceText
    .split(new RegExp(`[\\u3000\\s]+(?=[${fillBlankMarkers}])`, 'u'))
    .map((part) => part.trim())
    .filter(Boolean)

  return parts.length > 1 ? parts : null
}

function FillBlankChoice({ text }) {
  const parts = splitFillBlankChoice(text)
  if (!parts) return <span>{text}</span>

  return (
    <span className="fill-blank-choice">
      {parts.map((part) => {
        const marker = part[0]
        const value = fillBlankMarkers.includes(marker)
          ? part.slice(1).trim()
          : part

        return (
          <span className="fill-blank-choice-row" key={part}>
            <strong>{fillBlankMarkers.includes(marker) ? marker : ''}</strong>
            <span>{value}</span>
          </span>
        )
      })}
    </span>
  )
}

export default function QuizQuestion({
  question, index, total, selectedAnswer, onAnswer, feedback = false, disabled = false, headingRef,
}) {
  const showCorrectness = feedback && selectedAnswer !== null
  const promptLayout = question.promptLayout
  const isFillBlank = promptLayout?.kind === 'fill-blank'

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

      <article className={`question-card${isFillBlank ? ' is-fill-blank' : ''}`}>
        <div className="question-label">
          <span>{question.number}</span>
          {question.demo && <em>DEMO</em>}
        </div>

        <h1 ref={headingRef} tabIndex={headingRef ? -1 : undefined}>
          {isFillBlank ? promptLayout.instruction : question.prompt}
        </h1>

        {isFillBlank && (
          <div className="fill-blank-prompt" aria-label={question.prompt}>
            {promptLayout.body.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        )}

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
                  {isFillBlank
                    ? <FillBlankChoice text={choiceText} />
                    : <span>{choiceText}</span>}
                </span>
              </button>
            )
          })}
        </div>
      </article>
    </>
  )
}
