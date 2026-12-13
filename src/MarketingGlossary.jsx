import { useMemo, useState } from 'react'
import { filterMarketingGlossary, groupMarketingGlossary } from './lib/marketingGlossary.js'
import './MarketingGlossary.css'

function GlossaryTerm({ term }) {
  const questionNumber = Number(term.questionId.split('-').at(-1))
  const singleMapping = term.mapping.length === 1
  return (
    <details className="marketing-glossary-term">
      <summary>{term.name}</summary>
      <dl>
        <dt>一言でいうと</dt>
        <dd>{term.meaning}</dd>
        <dt>まず意味で覚える</dt>
        <dd>{term.cue}</dd>
        <dt>正式名称との対応</dt>
        <dd>
          {singleMapping ? (
            <strong>{term.mapping[0][1]}</strong>
          ) : (
            <ul className="marketing-glossary-mapping">
              {term.mapping.map(([meaning, name]) => (
                <li key={name}>{meaning}<span aria-hidden="true"> → </span><strong>{name}</strong></li>
              ))}
            </ul>
          )}
        </dd>
        {term.difference && <>
          <dt>似た用語との違い</dt>
          <dd>{term.difference}</dd>
        </>}
        <dt>具体例</dt>
        <dd>{term.example}</dd>
        <dt>試験での見分け方</dt>
        <dd>{term.exam}</dd>
      </dl>
      <p className="marketing-glossary-source">公式問題集 Q{questionNumber}</p>
    </details>
  )
}

export default function MarketingGlossary({ questions, qualification }) {
  const [query, setQuery] = useState('')
  const groups = useMemo(
    () => groupMarketingGlossary(questions, qualification.categories),
    [questions, qualification.categories],
  )
  const searching = query.trim() !== ''
  const visible = filterMarketingGlossary(groups, query)
  const count = visible.reduce((sum, group) => sum + group.terms.length, 0)

  return (
    <div className="screen marketing-glossary">
      <section className="page-title">
        <p className="eyebrow">{qualification.name}</p>
        <h1>用語・単語理解集</h1>
      </section>

      <div className="marketing-glossary-search" role="search">
        <label htmlFor="marketing-term-search">用語を検索</label>
        <input
          id="marketing-term-search"
          type="search"
          placeholder="意味や状況でも検索（例：後悔）"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <p role="status">{searching && (count ? count + '件見つかりました' : '該当する用語が見つかりません。')}</p>
      </div>

      <div className="marketing-glossary-themes">
        {visible.map(({ id, label, terms }) => (
          <details className="marketing-glossary-theme" key={id + (searching ? '-search' : '')} open={searching}>
            <summary><span>{label}</span><small>{terms.length}件</small></summary>
            {terms.map((term) => <GlossaryTerm term={term} key={term.name} />)}
          </details>
        ))}
      </div>
    </div>
  )
}
