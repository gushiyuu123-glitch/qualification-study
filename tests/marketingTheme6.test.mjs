import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import test from 'node:test'
import { loadMarketingModules } from './support/marketingModules.mjs'

const { questions, taxonomy, daily, store, engine, downloads } = await loadMarketingModules()
const theme = 'theme-6-pricing-strategy'
const selected = questions.filter((q) => q.categoryId === theme)
const official = selected.filter((q) => q.sourceId === 'official-workbook')
const originals = selected.filter((q) => q.sourceId === 'marketing-original')
const empty = store.createEmptyStudyData()
const now = new Date('2026-12-13T00:00:00Z')
const config = { qualificationId: 'marketing', sourceId: 'marketing-original', categoryId: theme, mode: 'all', count: 'all' }
const hash = (items) => createHash('sha256').update(JSON.stringify(items)).digest('hex')
const draw = (bank, data = empty) => daily.createDailyCycleSession(bank, data, now, () => 0.5)

test('theme-six official content and themes 1–5 and 8–9 retain their baseline data', () => {
  // Theme 7 is intentionally expanded and covered separately.
  assert.equal(hash(questions.filter((q) => !/^theme-[67]-/.test(q.categoryId))),
    'ee8b29f9179049af04167c54b0ffb76bd424024cd3bb2e093510ac62ad8d8f67')
  assert.equal(hash(official.map(({ marketing: _metadata, ...q }) => q)),
    'ea3339fd1e95ad87aab5c4674f05a45563f7066a0257b44becef4d66cf53e649')
})

test('official Q45–51 have content-specific metadata, four choices and daily eligibility', () => {
  const expected = [
    ['045', 'price-characteristics', 'volume-and-unit-cost'],
    ['046', 'launch-pricing', 'launch-pricing-comparison'],
    ['047', 'competitive-position-pricing', 'challenger-pricing'],
    ['048', 'cost-and-network-effects', 'economies-of-scale'],
    ['049', 'price-elasticity', 'absolute-value'],
    ['050', 'consumer-price-roles', 'role-comparison'],
    ['051', 'pricing-methods', 'break-even'],
  ]
  assert.equal(official.length, expected.length)
  for (const [suffix, concept, subConcept] of expected) {
    const q = official.find((item) => item.id === `marketing-theme-6-${suffix}`)
    assert.equal(q.choices.length, 4)
    assert.equal(q.marketing.concept, concept)
    assert.equal(q.marketing.subConcept, subConcept)
    assert.equal(q.marketing.difficulty, null)
  }
  assert.deepEqual([...draw(official).map((q) => q.id)].sort(), expected.map(([suffix]) => `marketing-theme-6-${suffix}`))
})

test('40 distinct four-choice originals cover all eight pricing topics with balanced answer positions', () => {
  assert.equal(selected.length, 47)
  assert.equal(engine.filterQuestions(questions, empty, config).length, 40)
  assert.equal(originals.length, 40)
  const groups = new Map()
  const correctPositions = [0, 0, 0, 0]
  for (const q of selected) {
    const { concept, subConcept, domain, section, difficulty, tags } = q.marketing
    assert.equal(q.marketing.theme, theme)
    assert.equal(domain, 'pricing-strategy')
    assert.equal(section, 4)
    assert.ok(taxonomy.marketingConcepts[concept]?.includes(subConcept))
    if (q.sourceKind !== 'original') continue
    assert.match(q.id, /^marketing-original-theme-6-\d{3}$/)
    assert.equal(q.choices.length, 4)
    assert.equal(new Set(q.choices).size, 4)
    assert.ok(Number.isInteger(q.correctIndex) && q.correctIndex >= 0 && q.correctIndex < 4)
    assert.equal(q.shuffleChoices, true)
    assert.ok(difficulty === 2 || difficulty === 3)
    correctPositions[q.correctIndex]++
    const group = groups.get(concept) ?? new Set()
    for (const topic of tags) group.add(topic)
    groups.set(concept, group)
  }
  assert.deepEqual(correctPositions, [10, 10, 10, 10])
  assert.equal(groups.size, 8)
  for (const [concept, covered] of groups) {
    for (const topic of taxonomy.marketingConcepts[concept]) {
      assert.ok(covered.has(topic), `${concept}/${topic}`)
    }
  }
})

test('each new item can be drawn in a thirty-question round without duplicate IDs', () => {
  for (const q of originals) {
    const data = store.recordAnswer(empty, q.id, (q.correctIndex + 1) % 4, false)
    data.records[q.id].lastAnsweredAt = '2026-12-11T00:00:00Z'
    const session = draw(questions, data)
    assert.equal(session.length, 30)
    assert.equal(new Set(session.map((item) => item.id)).size, 30)
    assert.ok(session.some((item) => item.id === q.id), q.id)
  }
})

test('a missed break-even problem raises the priority of related topics and schedules a distinct case', () => {
  const missed = originals.find((q) => q.id.endsWith('031'))
  const peer = originals.find((q) => q.id.endsWith('032'))
  const method = originals.find((q) => q.id.endsWith('033'))
  const different = originals.find((q) => q.id.endsWith('039'))
  const data = store.recordAnswer(empty, missed.id, 1, false)
  data.records[missed.id].lastAnsweredAt = '2026-12-12T00:00:00Z'
  const weakness = daily.topicWeakness(questions, data, now)
  const weight = (q) => daily.dailyPriority(q, data, now, weakness).weight
  assert.ok(weight(peer) > weight(method))
  assert.ok(weight(method) > weight(different))
  assert.ok(weight(different) > daily.dailyPriority(different, data, now).weight)
  const round = [missed, ...questions.filter((q) => q.categoryId !== theme && q.choices.length === 4).slice(0, 29)]
  const later = daily.planFollowUp(round, 0, questions, data, now, () => 0)
  assert.equal(later.question.id, peer.id)
  assert.ok(later.slot >= 15)
})

test('existing histories, canonical answer positions, backup and regular filters work with theme six', async () => {
  const [legacy] = official
  const [added, unseen] = originals
  const old = store.recordAnswer(empty, legacy.id, legacy.correctIndex, true)
  const imported = await store.importStudyData(new Blob([JSON.stringify(old)]))
  const shown = engine.prepareQuestion(added)
  assert.equal(shown.choices[shown.correctIndex], added.choices[added.correctIndex])
  const wrongIndex = engine.originalAnswerIndex(shown, (shown.correctIndex + 1) % 4)
  const data = store.toggleFlag(store.recordAnswer(imported, added.id, wrongIndex, false), added.id)
  store.exportStudyData(data)
  const restored = await store.importStudyData(downloads.at(-1))
  assert.equal(restored.records[legacy.id].lastAnswer, legacy.correctIndex)
  assert.equal(restored.records[added.id].lastAnswer, wrongIndex)
  const filter = (mode) => [...engine.filterQuestions([legacy, added, unseen], restored, { ...config, mode }).map((q) => q.id)]
  assert.deepEqual(filter('all'), [added.id, unseen.id])
  assert.deepEqual(filter('unanswered'), [unseen.id])
  assert.deepEqual(filter('flagged'), [added.id])
  assert.deepEqual(filter('mistakes'), [added.id])
})
