import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import test from 'node:test'
import vm from 'node:vm'
import { loadMarketingModules } from './support/marketingModules.mjs'

const { questions, taxonomy, daily, store, engine, downloads, context } = await loadMarketingModules()
const theme = 'theme-8-channel-strategy'
const selected = questions.filter((q) => q.categoryId === theme)
const official = selected.filter((q) => q.sourceId === 'official-workbook')
const originals = selected.filter((q) => q.sourceId === 'marketing-original')
const empty = store.createEmptyStudyData()
const now = new Date('2026-12-13T00:00:00Z')
const config = { qualificationId: 'marketing', sourceId: 'marketing-original', categoryId: theme, mode: 'all', count: 'all' }
const hash = (items) => createHash('sha256').update(JSON.stringify(items)).digest('hex')
const draw = (bank, data = empty) => daily.createDailyCycleSession(bank, data, now, () => 0.5)

test('official theme-eight payload and other themes equal the merged PR54 bank', () => {
  assert.equal(questions.length, 376)
  assert.equal(hash(questions.filter((q) => q.categoryId !== theme)),
    '88b27ccc5b5f968ccf69d63da2b202d33d192d1394b760657d138fb8ad05a805')
  assert.equal(hash(official.map(({ marketing: _metadata, ...q }) => q)),
    '128e07b230bb60fad854b2718d9c813099bdad73213386f0becb672c361531d6')
})

test('official Q59–69 have the intended classifications and are all eligible for daily practice', () => {
  const expected = [
    ['059', 'distribution-forms', 'form-comparison'],
    ['060', 'merchant-functions', 'function-comparison'],
    ['061', 'wheel-of-retailing', 'cycle'],
    ['062', 'retail-vacuum', 'theory-comparison'],
    ['063', 'hhi', 'calculation'],
    ['064', 'channel-strategy', 'design-management-comparison'],
    ['065', 'channel-structure', 'structure-comparison'],
    ['066', 'distribution-intensity', 'product-type-mapping'],
    ['067', 'channel-conflict', 'conflict-comparison'],
    ['068', 'channel-power', 'power-bases'],
    ['069', 'channel-power', 'transaction-dependence'],
  ]
  assert.equal(official.length, expected.length)
  for (const [suffix, concept, subConcept] of expected) {
    const q = official.find((item) => item.id === `marketing-theme-8-${suffix}`)
    assert.equal(q.choices.length, 4)
    assert.equal(q.marketing.concept, concept)
    assert.equal(q.marketing.subConcept, subConcept)
    assert.equal(q.marketing.difficulty, null)
  }
  assert.deepEqual([...draw(official).map((q) => q.id)].sort(), expected.map(([suffix]) => `marketing-theme-8-${suffix}`))
})

test('40 distinct four-choice originals cover all specified channel topics with balanced key positions', () => {
  assert.equal(selected.length, 51)
  assert.equal(originals.length, 40)
  assert.equal(engine.filterQuestions(questions, empty, config).length, 40)
  assert.equal(new Set(questions.map((q) => q.id)).size, questions.length)
  assert.equal(new Set(questions.map((q) => q.prompt)).size, questions.length)
  const coverage = new Map()
  const counts = {}
  const positions = [0, 0, 0, 0]
  for (const q of selected) {
    const { concept, subConcept, domain, section, tags, difficulty } = q.marketing
    assert.equal(q.marketing.theme, theme)
    assert.equal(domain, 'channel-strategy')
    assert.equal(section, 5)
    assert.ok(taxonomy.marketingConcepts[concept]?.includes(subConcept))
    if (q.sourceKind !== 'original') continue
    assert.match(q.id, /^marketing-original-theme-8-\d{3}$/)
    assert.equal(q.type, 'choice')
    assert.equal(q.choices.length, 4)
    assert.equal(new Set(q.choices).size, 4)
    assert.ok(Number.isInteger(q.correctIndex) && q.correctIndex >= 0 && q.correctIndex < 4)
    assert.equal(q.shuffleChoices, true)
    assert.ok(difficulty === 2 || difficulty === 3)
    positions[q.correctIndex]++
    counts[concept] = (counts[concept] ?? 0) + 1
    const topics = coverage.get(concept) ?? new Set()
    for (const tag of tags) topics.add(tag)
    topics.add(subConcept)
    coverage.set(concept, topics)
  }
  assert.deepEqual(positions, [10, 10, 10, 10])
  assert.deepEqual(counts, {
    'distribution-forms': 4, 'merchant-functions': 4, 'wheel-of-retailing': 4,
    'retail-vacuum': 4, hhi: 4, 'channel-strategy': 4, 'channel-structure': 4,
    'distribution-intensity': 4, 'channel-conflict': 3, 'channel-power': 5,
  })
  for (const [concept, covered] of coverage) {
    for (const topic of taxonomy.marketingConcepts[concept]) {
      assert.ok(covered.has(topic), `${concept}/${topic}`)
    }
  }
})

test('every new theme-eight item can be selected in a unique thirty-question round', () => {
  for (const q of originals) {
    const data = store.recordAnswer(empty, q.id, (q.correctIndex + 1) % 4, false)
    data.records[q.id].lastAnsweredAt = '2026-12-11T00:00:00Z'
    const session = draw(questions, data)
    assert.equal(session.length, 30)
    assert.equal(new Set(session.map((item) => item.id)).size, 30)
    assert.ok(session.some((item) => item.id === q.id), q.id)
  }
})

const followUpCases = [
  ['channel structure', '026', 'marketing-original-theme-8-025'],
  ['distribution intensity', '030', 'marketing-original-theme-8-029'],
  ['power bases', '068', 'marketing-original-theme-8-036'],
  ['transaction dependence', '039', 'marketing-theme-8-069'],
]
for (const [label, suffix, expectedId] of followUpCases) {
  test(`daily practice schedules a distinct related case after a miss on ${label}`, () => {
    const missed = selected.find((q) => q.id.endsWith(`-${suffix}`))
    const expected = selected.find((q) => q.id === expectedId)
    const unrelated = originals.find((q) => q.id.endsWith('-001'))
    const data = store.recordAnswer(empty, missed.id, (missed.correctIndex + 1) % 4, false)
    data.records[missed.id].lastAnsweredAt = '2026-12-12T00:00:00Z'
    const weakness = daily.topicWeakness(questions, data, now)
    const weight = (q) => daily.dailyPriority(q, data, now, weakness).weight
    assert.ok(weight(expected) > weight(unrelated))
    if (label === 'transaction dependence') {
      const sameConcept = originals.find((q) => q.id.endsWith('-037'))
      assert.ok(weight(expected) > weight(sameConcept))
    }
    const round = [missed, ...questions.filter((q) => q.categoryId !== theme && q.choices.length === 4).slice(0, 29)]
    const followUp = daily.planFollowUp(round, 0, questions, data, now, () => 0)
    assert.equal(followUp.question.id, expectedId)
    assert.ok(followUp.slot >= 15 && followUp.slot < 30)
    assert.ok(!round.some((q) => q.id === followUp.question.id))
    round[followUp.slot] = followUp.question
    assert.equal(new Set(round.map((q) => q.id)).size, 30)
  })
}

test('answer shuffle preserves all 40 canonical answers', () => {
  const snapshot = hash(originals)
  for (const random of [0, 0.45, 0.9]) {
    vm.runInContext(`Math.random = () => ${random}`, context)
    for (const q of originals) {
      const shown = engine.prepareQuestion(q)
      assert.equal(shown.choices[shown.correctIndex], q.choices[q.correctIndex])
      assert.equal(engine.originalAnswerIndex(shown, shown.correctIndex), q.correctIndex)
    }
  }
  assert.equal(hash(originals), snapshot)
})

test('answers, flags, reasons, streak, due dates and older backups retain their behavior', async () => {
  const [old] = official
  const [added, unseen] = originals
  const legacy = store.recordAnswer(empty, old.id, old.correctIndex, true)
  const imported = await store.importStudyData(new Blob([JSON.stringify(legacy)]))
  const shown = engine.prepareQuestion(added)
  const wrongIndex = engine.originalAnswerIndex(shown, (shown.correctIndex + 1) % 4)
  let data = store.recordAnswer(imported, added.id, added.correctIndex, true)
  assert.equal(data.records[added.id].streak, 1)
  data = store.recordAnswer(data, added.id, wrongIndex, false)
  data = store.addMistakeReason(data, added.id, 'confusion')
  data.records[added.id].lastAnsweredAt = '2026-12-12T00:00:00Z'
  assert.equal(data.records[added.id].streak, 0)
  assert.equal(store.isReviewDue(data.records[added.id], new Date('2026-12-12T23:59:59Z')), false)
  assert.ok(store.isReviewDue(data.records[added.id], now))
  store.saveStudyData(store.toggleFlag(data, added.id))
  const saved = store.loadStudyData()
  assert.equal(saved.records[added.id].flagged, true)
  store.exportStudyData(saved)
  store.clearStudyData()
  const restored = await store.importStudyData(downloads.at(-1))
  assert.equal(restored.records[old.id].lastAnswer, old.correctIndex)
  assert.equal(restored.records[added.id].lastAnswer, wrongIndex)
  assert.equal(restored.records[added.id].reasons.confusion, 1)
  assert.equal(restored.records[added.id].streak, 0)
  const filter = (mode) => [...engine.filterQuestions([old, added, unseen], restored, { ...config, mode }).map((q) => q.id)]
  assert.deepEqual(filter('all'), [added.id, unseen.id])
  assert.deepEqual(filter('unanswered'), [unseen.id])
  assert.deepEqual(filter('flagged'), [added.id])
  assert.deepEqual(filter('mistakes'), [added.id])
})
