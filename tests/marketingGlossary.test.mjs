import assert from 'node:assert/strict'
import test from 'node:test'
import { loadMarketingModules } from './support/marketingModules.mjs'
import { marketingGlossary } from '../src/data/marketingGlossary.js'
import { groupMarketingGlossary, filterMarketingGlossary } from '../src/lib/marketingGlossary.js'

const { questions, qualifications, daily, mock } = await loadMarketingModules()
const marketing = qualifications.find(({ id }) => id === 'marketing')
const rows = groupMarketingGlossary(questions, Array.from(marketing.categories))
const official = questions.filter((q) => q.qualificationId === 'marketing' && q.sourceId === 'official-workbook')
const terms = rows.flatMap((row) => row.terms)

test('glossary covers all nine themes and traces its entries to all 76 workbook questions', () => {
  assert.equal(rows.length, 9)
  assert.ok(rows.every((row) => row.terms.length > 0))
  assert.equal(terms.length, marketingGlossary.length)
  assert.equal(new Set(terms.map((term) => term.name)).size, terms.length)
  assert.deepEqual(new Set(terms.map((term) => term.questionId)), new Set(official.map((q) => q.id)))
  assert.ok(terms.every((term) => [term.meaning, term.cue, term.example, term.exam].every((text) => text.trim())))
  assert.ok(terms.every((term) => term.mapping.length && term.mapping.every(([cue, name]) => cue.trim() && name.trim())))
})

test('the requested comparison and terminology cards are present in the right topics', () => {
  const required = {
    'theme-4-consumer-behavior': [
      'アサエルの購買行動類型', '複雑な購買行動', '認知的不協和低減型',
      'バラエティ・シーキング型', '習慣的購買行動', '高関与', '低関与',
    ],
    'theme-5-product-strategy': [
      '製品ライフ・サイクル', '導入期', '成長期', '成熟期', '衰退期',
      '製品ライン', '製品ミックス', '幅', '深さ', '長さ', '整合性',
    ],
    'theme-7-communication-strategy': [
      'プッシュ戦略', 'プル戦略', 'IMC（統合型マーケティング・コミュニケーション）',
      'AIDA', 'AIDMA', 'AISAS', '精緻化見込みモデル',
    ],
    'theme-8-channel-strategy': [
      '真空地帯仮説', '小売の輪仮説', '直接流通', '間接流通', '開放的流通', '選択的流通', '排他的流通',
    ],
  }
  for (const [theme, names] of Object.entries(required)) {
    const row = rows.find(({ id }) => id === theme)
    const found = new Set(row.terms.map(({ name }) => name))
    for (const name of names) assert.ok(found.has(name), name)
  }
  const assael = terms.find(({ name }) => name === 'アサエルの購買行動類型')
  assert.deepEqual(assael.mapping, [
    ['比較する', '複雑な購買行動'], ['後悔する', '認知的不協和低減型'],
    ['飽きて変える', 'バラエティ・シーキング型'], ['いつもの', '習慣的購買行動'],
  ])
})

test('search accepts formal names, everyday meanings, keywords, and case/width variants', () => {
  const names = (query) => filterMarketingGlossary(rows, query).flatMap((row) => row.terms.map(({ name }) => name))
  assert.ok(names('後悔').includes('認知的不協和低減型'))
  assert.ok(names('飽きた').includes('バラエティ・シーキング型'))
  assert.ok(names('候補ごとの違い').includes('複雑な購買行動'))
  assert.ok(names('違い 比較').includes('複雑な購買行動'))
  assert.ok(names('プッシュ戦略').includes('プッシュ戦略'))
  assert.ok(names('ｉｍｃ').includes('IMC（統合型マーケティング・コミュニケーション）'))
  assert.ok(names('  AIDMA　').includes('AIDMA'))
  assert.equal(names('zzzz-存在しない-zzzz').length, 0)
  assert.equal(filterMarketingGlossary(rows, '　'), rows)
})

test('glossary leaves the 416 questions, source pools, and timed mock available', () => {
  assert.equal(questions.length, 416)
  assert.equal(official.length, 76)
  assert.equal(questions.filter((q) => q.sourceId === 'marketing-original').length, 340)
  assert.equal(questions.filter(daily.isDailyCycleQuestion).length, 405)
  const attempt = mock.createMarketingMockExam(questions, 0)
  assert.equal(attempt.questions.length, 30)
  assert.equal(mock.mockSecondsRemaining(attempt.startedAt, 0), 3600)
})
