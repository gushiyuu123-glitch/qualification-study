import { marketingCycleProgress } from './lib/marketingStudyCycle.js'

const cycles = [
  {
    sourceId: 'official-workbook',
    title: '教科書を周回',
    description: '公式問題集から毎回ランダムに30問',
    weakTitle: '教科書 苦手周回',
    weakDescription: '公式問題集の間違いやすい問題を集中復習',
  },
  {
    sourceId: 'marketing-original',
    title: 'オリジナルを周回',
    description: '基礎を使って応用問題を解く',
    weakTitle: 'オリジナル 苦手周回',
    weakDescription: 'オリジナル問題の弱点だけ集中復習',
  },
]

export default function MarketingStudyCycles({ questions, studyData, onStart }) {
  return (
    <section className="marketing-study-cycles" aria-label="教材別の周回">
      {cycles.map(({ sourceId, title, description, weakTitle, weakDescription }) => {
        const { answered, total, weak } = marketingCycleProgress(questions, studyData, sourceId)
        return (
          <div className="marketing-cycle-group" key={sourceId}>
            <button className="marketing-cycle-button is-coverage" type="button"
              onClick={() => onStart({ sourceId, title, weakOnly: false })}>
              <strong>{title}</strong>
              <span>{description}</span>
              <small>{answered} / {total}問回答済み</small>
            </button>
            <button className="marketing-cycle-button" type="button" disabled={weak === 0}
              onClick={() => onStart({ sourceId, title: weakTitle, weakOnly: true })}>
              <strong>{weakTitle}</strong>
              <span>{weakDescription}</span>
              <small>苦手 {weak}問</small>
            </button>
          </div>
        )
      })}
    </section>
  )
}
