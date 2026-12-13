import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import vm from 'node:vm'
import { loadMarketingModules } from './support/marketingModules.mjs'

const theme = 'theme-2-strategic-marketing'
const plain = (value) => JSON.parse(JSON.stringify(value))
const hash = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex')
const config = { qualificationId: 'marketing', sourceId: 'marketing-original', categoryId: theme, mode: 'all', count: 'all' }

test('theme-one, legacy theme-two and themes five through nine retain their baseline data', async () => {
  const { questions } = await loadMarketingModules()
  // Captured from db6d05e before implementation. Metadata is excluded ONLY for
  // the six theme-two questions whose classification is intentionally expanded.
  const theme1 = questions.filter((q) => q.categoryId === 'theme-1-basic-market')
  const legacy = questions.filter((q) => q.categoryId === theme && q.sourceId === 'official-workbook')
  const later = questions.filter((q) => /^theme-[5-9]-/.test(q.categoryId))
  assert.equal(theme1.length, 42)
  assert.equal(legacy.length, 6)
  assert.equal(hash(theme1), 'd87f904e5103f058cc3c94715e2b69a88121804641dadf327a754a20dde00538')
  assert.equal(hash(legacy.map(({ marketing: _metadata, ...q }) => q)), 'b2d8010a0e1cdbe891195962045940df93bc595a2c1202aed8cbf533cde40296')
  // Themes 5–9 snapshot at the PR50 merge. Themes 3 and 4 are covered separately.
  assert.equal(hash(later), '038d66fe7870cd531479960a9f4011ba91aa394bc95ec5523bba967bcd787c03')
})

test('33 originals register once, use nine question formats and cover all seven strategy concepts', async () => {
  const { questions, taxonomy, engine, store } = await loadMarketingModules()
  const selected = engine.filterQuestions(questions, store.createEmptyStudyData(), config)
  assert.equal(selected.length, 33)
  assert.equal(questions.filter((q) => q.categoryId === theme).length, 39)
  assert.equal(new Set(questions.map((q) => q.id)).size, questions.length)
  assert.equal(new Set(questions.map((q) => q.prompt)).size, questions.length)
  assert.deepEqual([...new Set(selected.map((q) => q.marketing.format))].sort(), [
    'case', 'classification', 'definition-term', 'distinction', 'false-statement', 'matching', 'matrix', 'strategy', 'term-definition',
  ])
  const counts = {}
  for (const q of selected) {
    assert.match(q.id, /^marketing-original-theme-2-\d{3}$/)
    assert.equal(q.sourceKind, 'original')
    assert.equal(q.sourceLabel, 'QUALIFYオリジナル')
    assert.equal(q.sourcePage, undefined)
    assert.equal(q.shuffleChoices, true)
    assert.equal(q.marketing.theme, theme)
    assert.equal(q.marketing.domain, 'strategic-marketing')
    assert.equal(q.marketing.section, 2)
    assert.ok(taxonomy.marketingConcepts[q.marketing.concept]?.includes(q.marketing.subConcept))
    assert.ok([1, 2, 3].includes(q.marketing.difficulty))
    assert.equal(q.choices.length, 4)
    assert.equal(new Set(q.choices).size, 4)
    assert.ok(Number.isInteger(q.correctIndex) && q.correctIndex >= 0 && q.correctIndex < q.choices.length)
    assert.ok(q.prompt && q.explanation)
    counts[q.marketing.concept] = (counts[q.marketing.concept] ?? 0) + 1
  }
  assert.deepEqual(counts, {
    'five-forces': 5, swot: 5, 'ansoff-matrix': 4, ppm: 6,
    'generic-strategies': 6, 'market-position-strategy': 4, 'business-definition': 3,
  })
  const tagCoverage = new Set(selected.flatMap((q) => q.marketing.tags))
  for (const tag of ['so', 'wo', 'st', 'wt', 'strength', 'weakness', 'opportunity', 'threat', 'cost-focus', 'differentiation-focus']) {
    assert.ok(tagCoverage.has(tag), tag)
  }
})

test('Q11-Q16 receive content-specific metadata, without inventing their difficulty', async () => {
  const { questions, taxonomy } = await loadMarketingModules()
  const expected = [
    ['011', 'five-forces', 'framework-elements'],
    ['012', 'swot', 'threat'],
    ['013', 'ansoff-matrix', 'matrix-structure'],
    ['014', 'ppm', 'classification'],
    ['015', 'generic-strategies', 'cost-leadership'],
    ['016', 'market-position-strategy', 'role-strategy-mapping'],
  ]
  for (const [suffix, concept, subConcept] of expected) {
    const q = questions.find((q) => q.id === `marketing-theme-2-${suffix}`)
    assert.ok(q)
    assert.equal(q.marketing.concept, concept)
    assert.equal(q.marketing.subConcept, subConcept)
    assert.equal(q.marketing.domain, 'strategic-marketing')
    assert.equal(q.marketing.section, 2)
    assert.equal(q.marketing.difficulty, null)
    assert.ok(taxonomy.marketingConcepts[concept].includes(subConcept))
  }
  const future = taxonomy.withMarketingMetadata({ qualificationId: 'marketing', categoryId: theme, id: 'unassessed' })
  assert.equal(future.marketing.domain, 'strategic-marketing')
  assert.equal(future.marketing.concept, null)
})

test('theme-two sessions and single-question review preserve shuffled answers and source/category isolation', async () => {
  const { questions, engine, store, context } = await loadMarketingModules()
  const before = plain(questions)
  const data = store.createEmptyStudyData()
  const originalById = new Map(questions.map((q) => [q.id, q]))
  for (const random of [0, 0.3, 0.6, 0.99]) {
    vm.runInContext(`Math.random = () => ${random}`, context)
    const session = engine.createQuizSession(questions, data, config)
    assert.equal(session.length, 33)
    assert.equal(new Set(session.map((q) => q.id)).size, 33)
    for (const shown of session) {
      const original = originalById.get(shown.id)
      assert.equal(shown.categoryId, theme)
      assert.equal(shown.sourceId, 'marketing-original')
      assert.equal(shown.choices[shown.correctIndex], original.choices[original.correctIndex])
      assert.equal(engine.originalAnswerIndex(shown, shown.correctIndex), original.correctIndex)
      assert.equal(engine.prepareQuestion(shown), shown)
      const single = engine.prepareQuestion(original)
      assert.equal(single.choices[single.correctIndex], original.choices[original.correctIndex])
    }
  }
  const legacy = engine.createQuizSession(questions, data, { ...config, sourceId: 'official-workbook' })
  assert.equal(legacy.length, 6)
  assert.ok(legacy.every((q) => !q.choiceOrder))
  assert.equal(engine.createQuizSession(questions, data, { ...config, sourceId: 'all' }).length, 39)
  assert.deepEqual(plain(questions), before)
})

test('theme-two records support mistake/unanswered/flagged extraction, accuracy and old/new backup roundtrips', async () => {
  const { questions, engine, store, localStorage, downloads, context } = await loadMarketingModules()
  vm.runInContext('Math.random = () => 0', context)
  const selected = engine.filterQuestions(questions, store.createEmptyStudyData(), config)
  const old = questions.find((q) => q.id === 'marketing-theme-2-011')
  const first = engine.prepareQuestion(selected[0])
  const second = engine.prepareQuestion(selected[1])
  let data = store.recordAnswer(store.createEmptyStudyData(), old.id, old.correctIndex, true)
  const legacyBackup = JSON.stringify(data)
  const wrongIndex = (first.correctIndex + 1) % first.choices.length
  data = store.recordAnswer(data, first.id, engine.originalAnswerIndex(first, wrongIndex), false)
  data = store.recordAnswer(data, second.id, engine.originalAnswerIndex(second, second.correctIndex), true)
  data = store.toggleFlag(data, first.id)
  data = store.addMistakeReason(data, first.id, 'confusion')
  store.saveStudyData(data)
  const loaded = store.loadStudyData()
  assert.deepEqual(plain(loaded.records), plain(data.records))
  assert.equal(loaded.records[second.id].lastAnswer, selected[1].correctIndex)
  assert.equal(loaded.records[first.id].lastAnswer, first.choiceOrder[wrongIndex])
  assert.ok(loaded.records[first.id].lastAnsweredAt)
  const filter = (mode) => engine.filterQuestions(questions, loaded, { ...config, mode })
  assert.deepEqual(plain(filter('mistakes').map((q) => q.id)), [first.id])
  assert.deepEqual(plain(filter('flagged').map((q) => q.id)), [first.id])
  assert.equal(filter('unanswered').length, 31)
  assert.ok(filter('unanswered').every((q) => ![first.id, second.id].includes(q.id)))
  assert.equal(engine.summarizeStudyData(loaded, questions.filter((q) => q.categoryId === theme)).accuracy, 67)
  localStorage.setItem('qualify:color2:theme2-test', 'preserve')
  store.exportStudyData(loaded)
  const backup = await downloads[0].text()
  assert.equal(JSON.parse(backup).format, 'qualify-backup-v2')
  localStorage.removeItem('qualify-study-v1')
  const restored = await store.importStudyData({ text: async () => backup })
  assert.deepEqual(plain(restored), plain(loaded))
  assert.equal(localStorage.getItem('qualify:color2:theme2-test'), 'preserve')
  const v1 = await store.importStudyData({ text: async () => legacyBackup })
  assert.equal(store.getRecord(v1, old.id).attempts, 1)
  assert.equal(engine.filterQuestions(questions, v1, { ...config, mode: 'unanswered' }).length, 33)
  const recovered = store.recordAnswer(loaded, first.id, selected[0].correctIndex, true)
  assert.equal(engine.filterQuestions(questions, recovered, { ...config, mode: 'mistakes' }).length, 1)
})
