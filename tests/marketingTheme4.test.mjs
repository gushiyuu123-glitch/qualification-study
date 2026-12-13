import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import test from 'node:test'
import { loadMarketingModules } from './support/marketingModules.mjs'

const { questions, taxonomy, daily, store, engine, downloads } = await loadMarketingModules()
const theme = 'theme-4-consumer-behavior'
const selected = questions.filter((q) => q.categoryId === theme)
const official = selected.filter((q) => q.sourceId === 'official-workbook')
const originals = selected.filter((q) => q.sourceId === 'marketing-original')
const empty = store.createEmptyStudyData()
const now = new Date('2026-12-13T00:00:00Z')
const config = { qualificationId: 'marketing', sourceId: 'marketing-original', categoryId: theme, mode: 'all', count: 'all' }
const hash = (items) => createHash('sha256').update(JSON.stringify(items)).digest('hex')
const draw = (bank, data = empty) => daily.createDailyCycleSession(bank, data, now, () => 0.5)

test('theme-four preserves official payloads and themes 1–3 and 6–9', () => {
  // Theme 5 is intentionally expanded and has its own snapshot test.
  assert.equal(hash(questions.filter((q) => !/^theme-[45]-/.test(q.categoryId))),
    'c225da7bc39fef5cc05712af2cd9baa644661c74be28bfd1c36fd3945051a3aa')
  assert.equal(hash(official.map(({ marketing: _metadata, ...q }) => q)),
    '33d27c4ef4aaa3cc17736d97186d137c8c7b3b3b9c6ddba21d9526c9dd1edc7a')
})

test('official theme-four classifications preserve choice counts, unknown difficulty and daily eligibility', () => {
  const expected = [
    ['023', 'perception', 'perceptual-map'],
    ['024', 'brand-categorization', 'evoked-set-size'],
    ['025', 'schema', 'moderate-incongruity'],
    ['026', 'consumer-decision-process', 'problem-recognition'],
    ['027', 'problem-solving', 'pattern-comparison'],
    ['028', 'decision-strategies', 'weighted-additive'],
    ['029', 'involvement', 'high-involvement'],
    ['030', 'assael-buying-behavior', 'dissonance-reducing'],
    ['031', 'construal-level', 'psychological-distance'],
    ['032', 'maslow-needs', 'deficiency-growth'],
    ['033', 'reference-groups', 'product-brand-influence'],
    ['034', 'prospect-theory', 'diminishing-sensitivity'],
  ]
  assert.equal(official.length, 12)
  for (const [suffix, concept, subConcept] of expected) {
    const q = official.find((item) => item.id === `marketing-theme-4-${suffix}`)
    assert.equal(q.choices.length, suffix === '029' ? 5 : 4)
    assert.equal(q.marketing.difficulty, null)
    assert.equal(q.marketing.concept, concept)
    assert.equal(q.marketing.subConcept, subConcept)
  }
  const expectedIds = expected.filter(([suffix]) => suffix !== '029').map(([suffix]) => `marketing-theme-4-${suffix}`)
  assert.deepEqual([...draw(official).map((q) => q.id)].sort(), expectedIds)
})

test('40 four-choice originals cover all twelve theme-four concepts and their specified subtopics', () => {
  assert.equal(selected.length, 52)
  assert.equal(engine.filterQuestions(questions, empty, config).length, 40)
  assert.equal(originals.length, 40)
  const groups = new Map()
  for (const q of selected) {
    const { concept, subConcept, domain, section, tags } = q.marketing
    assert.equal(q.marketing.theme, theme)
    assert.equal(domain, 'consumer-behavior')
    assert.equal(section, 3)
    assert.ok(taxonomy.marketingConcepts[concept]?.includes(subConcept))
    if (q.sourceKind !== 'original') continue
    assert.match(q.id, /^marketing-original-theme-4-\d{3}$/)
    assert.equal(q.choices.length, 4)
    assert.equal(new Set(q.choices).size, 4)
    assert.ok(Number.isInteger(q.correctIndex) && q.correctIndex >= 0 && q.correctIndex < 4)
    assert.equal(q.shuffleChoices, true)
    const group = groups.get(concept) ?? new Set()
    for (const tag of tags) group.add(tag)
    group.add(subConcept)
    groups.set(concept, group)
  }
  assert.equal(groups.size, 12)
  for (const [concept, covered] of groups) {
    for (const topic of taxonomy.marketingConcepts[concept]) {
      if (topic !== 'pattern-comparison') assert.ok(covered.has(topic), `${concept}/${topic}`)
    }
  }
  assert.equal(originals.filter((q) => q.marketing.concept === 'decision-strategies').length, 6)
  assert.equal(originals.filter((q) => q.marketing.concept === 'assael-buying-behavior').length, 4)
})

test('a due error on each new item admits it to daily selection from the full bank', () => {
  for (const q of originals) {
    const data = store.recordAnswer(empty, q.id, (q.correctIndex + 1) % 4, false)
    data.records[q.id].lastAnsweredAt = '2026-12-11T00:00:00Z'
    const session = draw(questions, data)
    assert.equal(session.length, 30)
    assert.ok(session.some((item) => item.id === q.id), q.id)
  }
})

test('a missed decision strategy boosts same-topic originals and can schedule a new case', () => {
  const old = official.find((q) => q.marketing.subConcept === 'weighted-additive')
  const peer = originals.find((q) => q.marketing.subConcept === 'weighted-additive')
  const sameConcept = originals.find((q) => q.marketing.subConcept === 'additive')
  const sameDomain = originals.find((q) => q.marketing.subConcept === 'internal-search')
  const data = store.recordAnswer(empty, old.id, 0, false)
  data.records[old.id].lastAnsweredAt = '2026-12-12T00:00:00Z'
  const weakness = daily.topicWeakness(questions, data, now)
  const weight = (q) => daily.dailyPriority(q, data, now, weakness).weight
  assert.ok(weight(peer) > weight(sameConcept))
  assert.ok(weight(sameConcept) > weight(sameDomain))
  assert.ok(weight(sameDomain) > daily.dailyPriority(sameDomain, data, now).weight)
  const round = [old, ...questions.filter((q) => q.categoryId !== theme && q.choices.length === 4).slice(0, 29)]
  const later = daily.planFollowUp(round, 0, questions, data, now, () => 0.5)
  assert.equal(later.question.id, peer.id)
  assert.ok(later.slot >= 15)
})

test('theme-four answers keep canonical indexes, backups and existing filters', async () => {
  const [old] = official
  const [added, unseen] = originals
  const legacy = store.recordAnswer(empty, old.id, old.correctIndex, true)
  const imported = await store.importStudyData(new Blob([JSON.stringify(legacy)]))
  const shown = engine.prepareQuestion(added)
  assert.equal(shown.choices[shown.correctIndex], added.choices[added.correctIndex])
  const wrongIndex = engine.originalAnswerIndex(shown, (shown.correctIndex + 1) % 4)
  const data = store.toggleFlag(store.recordAnswer(imported, added.id, wrongIndex, false), added.id)
  store.exportStudyData(data)
  const restored = await store.importStudyData(downloads.at(-1))
  assert.equal(restored.records[old.id].lastAnswer, old.correctIndex)
  assert.equal(restored.records[added.id].lastAnswer, wrongIndex)
  const filter = (mode) => [...engine.filterQuestions([old, added, unseen], restored, { ...config, mode }).map((q) => q.id)]
  assert.deepEqual(filter('all'), [added.id, unseen.id])
  assert.deepEqual(filter('unanswered'), [unseen.id])
  assert.deepEqual(filter('flagged'), [added.id])
  assert.deepEqual(filter('mistakes'), [added.id])
})
