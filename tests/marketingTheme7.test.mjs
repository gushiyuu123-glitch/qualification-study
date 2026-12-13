import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import test from 'node:test'
import { loadMarketingModules } from './support/marketingModules.mjs'

const { questions, taxonomy, daily, store, engine, downloads } = await loadMarketingModules()
const theme = 'theme-7-communication-strategy'
const selected = questions.filter((q) => q.categoryId === theme)
const official = selected.filter((q) => q.sourceId === 'official-workbook')
const originals = selected.filter((q) => q.sourceId === 'marketing-original')
const empty = store.createEmptyStudyData()
const now = new Date('2026-12-13T00:00:00Z')
const config = { qualificationId: 'marketing', sourceId: 'marketing-original', categoryId: theme, mode: 'all', count: 'all' }
const hash = (items) => createHash('sha256').update(JSON.stringify(items)).digest('hex')
const draw = (bank, data = empty) => daily.createDailyCycleSession(bank, data, now, () => 0.5)

test('official theme-seven content and all other themes match the merged PR53 bank', () => {
  assert.equal(questions.length, 336)
  assert.equal(hash(questions.filter((q) => q.categoryId !== theme)),
    '8086d3b8e405c05e85a70f8456452e37a43ca26cdc3dca9f3ac5e9e0e52f8df2')
  assert.equal(hash(official.map(({ marketing: _metadata, ...q }) => q)),
    '64b5d85d3f1a4c72c11a5a284b63a58774368713cb06d7dfe6b0968b5b7608fe')
})

test('official Q52–58 have classification metadata and all remain eligible for daily practice', () => {
  const expected = [
    ['052', 'consumer-response-models', 'model-comparison'],
    ['053', 'promotion-tools', 'tool-comparison'],
    ['054', 'push-pull-strategy', 'push'],
    ['055', 'push-pull-strategy', 'pull'],
    ['056', 'integrated-marketing-communications', 'imc-comparison'],
    ['057', 'elaboration-likelihood-model', 'processing-comparison'],
    ['058', 'sales-promotion-effects', 'cannibalization'],
  ]
  assert.equal(official.length, expected.length)
  for (const [suffix, concept, subConcept] of expected) {
    const q = official.find((item) => item.id === `marketing-theme-7-${suffix}`)
    assert.equal(q.choices.length, 4)
    assert.equal(q.marketing.concept, concept)
    assert.equal(q.marketing.subConcept, subConcept)
    assert.equal(q.marketing.difficulty, null)
  }
  assert.deepEqual([...draw(official).map((q) => q.id)].sort(), expected.map(([suffix]) => `marketing-theme-7-${suffix}`))
})

test('40 four-choice originals cover every theme-seven subtopic and balance canonical answer positions', () => {
  assert.equal(selected.length, 47)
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
    assert.equal(domain, 'communication-strategy')
    assert.equal(section, 3)
    assert.ok(taxonomy.marketingConcepts[concept]?.includes(subConcept))
    if (q.sourceKind !== 'original') continue
    assert.match(q.id, /^marketing-original-theme-7-\d{3}$/)
    assert.equal(q.choices.length, 4)
    assert.equal(new Set(q.choices).size, 4)
    assert.ok(Number.isInteger(q.correctIndex) && q.correctIndex >= 0 && q.correctIndex < 4)
    assert.equal(q.shuffleChoices, true)
    assert.ok(difficulty === 2 || difficulty === 3)
    positions[q.correctIndex]++
    counts[concept] = (counts[concept] ?? 0) + 1
    const topics = coverage.get(concept) ?? new Set()
    for (const topic of [subConcept, ...tags]) topics.add(topic)
    coverage.set(concept, topics)
  }
  assert.deepEqual(positions, [10, 10, 10, 10])
  assert.deepEqual(counts, {
    'consumer-response-models': 7, 'promotion-tools': 6, 'push-pull-strategy': 7,
    'integrated-marketing-communications': 7, 'elaboration-likelihood-model': 7, 'sales-promotion-effects': 6,
  })
  for (const [concept, covered] of coverage) {
    for (const topic of taxonomy.marketingConcepts[concept]) {
      assert.ok(covered.has(topic), `${concept}/${topic}`)
    }
  }
})

test('each theme-seven original is eligible for a unique thirty-question round', () => {
  for (const q of originals) {
    const data = store.recordAnswer(empty, q.id, (q.correctIndex + 1) % 4, false)
    data.records[q.id].lastAnsweredAt = '2026-12-11T00:00:00Z'
    const session = draw(questions, data)
    assert.equal(session.length, 30)
    assert.equal(new Set(session.map((item) => item.id)).size, 30)
    assert.ok(session.some((item) => item.id === q.id), q.id)
  }
})

test('a missed cannibalization case raises concept and subConcept priority and schedules a different case', () => {
  const missed = originals.find((q) => q.id.endsWith('036'))
  const peer = originals.find((q) => q.id.endsWith('038'))
  const sameConcept = originals.find((q) => q.id.endsWith('035'))
  const sameDomain = originals.find((q) => q.id.endsWith('009'))
  const data = store.recordAnswer(empty, missed.id, 0, false)
  data.records[missed.id].lastAnsweredAt = '2026-12-12T00:00:00Z'
  const weakness = daily.topicWeakness(questions, data, now)
  const weight = (q) => daily.dailyPriority(q, data, now, weakness).weight
  assert.ok(weight(peer) > weight(sameConcept))
  assert.ok(weight(sameConcept) > weight(sameDomain))
  assert.ok(weight(sameDomain) > daily.dailyPriority(sameDomain, data, now).weight)
  const round = [missed, ...questions.filter((q) => q.categoryId !== theme && q.choices.length === 4).slice(0, 29)]
  const followUp = daily.planFollowUp(round, 0, questions, data, now, () => 0)
  assert.equal(followUp.question.id, peer.id)
  assert.ok(followUp.slot >= 15)
})

test('theme-seven answers preserve canonical indexes, reason and streak, review due, backup and filters', async () => {
  const [old] = official
  const [added, unseen] = originals
  const legacy = store.recordAnswer(empty, old.id, old.correctIndex, true)
  const imported = await store.importStudyData(new Blob([JSON.stringify(legacy)]))
  const shown = engine.prepareQuestion(added)
  assert.equal(shown.choices[shown.correctIndex], added.choices[added.correctIndex])
  assert.equal(engine.originalAnswerIndex(shown, shown.correctIndex), added.correctIndex)
  const wrongIndex = engine.originalAnswerIndex(shown, (shown.correctIndex + 1) % 4)
  let data = store.recordAnswer(imported, added.id, added.correctIndex, true)
  assert.equal(data.records[added.id].streak, 1)
  data = store.recordAnswer(data, added.id, wrongIndex, false)
  data = store.addMistakeReason(data, added.id, 'confusion')
  data.records[added.id].lastAnsweredAt = '2026-12-12T00:00:00Z'
  assert.equal(data.records[added.id].streak, 0)
  assert.ok(store.isReviewDue(data.records[added.id], now))
  store.exportStudyData(store.toggleFlag(data, added.id))
  const restored = await store.importStudyData(downloads.at(-1))
  assert.equal(restored.records[old.id].lastAnswer, old.correctIndex)
  assert.equal(restored.records[added.id].lastAnswer, wrongIndex)
  assert.equal(restored.records[added.id].reasons.confusion, 1)
  assert.equal(restored.records[added.id].streak, 0)
  assert.ok(store.isReviewDue(restored.records[added.id], now))
  const filter = (mode) => [...engine.filterQuestions([old, added, unseen], restored, { ...config, mode }).map((q) => q.id)]
  assert.deepEqual(filter('all'), [added.id, unseen.id])
  assert.deepEqual(filter('unanswered'), [unseen.id])
  assert.deepEqual(filter('flagged'), [added.id])
  assert.deepEqual(filter('mistakes'), [added.id])
})
