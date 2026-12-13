import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import { loadMarketingModules } from './support/marketingModules.mjs'

const plain = (value) => JSON.parse(JSON.stringify(value))
const config = { qualificationId: 'marketing', sourceId: 'all', categoryId: 'all', mode: 'all', count: 'all' }

test('registration keeps 76 legacy questions and 100 originals across themes one through three', async () => {
  const { questions, qualifications } = await loadMarketingModules()
  assert.equal(questions.length, 176)
  assert.equal(new Set(questions.map((q) => q.id)).size, questions.length)
  assert.equal(new Set(questions.map((q) => q.prompt)).size, questions.length)
  const marketing = qualifications.find((q) => q.id === 'marketing')
  assert.equal(marketing.categories.length, 9)
  assert.deepEqual(marketing.categories.map((category) => questions.filter((q) => q.categoryId === category.id).length).join(','), '42,39,41,12,10,7,7,11,7')
  assert.equal(questions.filter((q) => q.sourceId === 'official-workbook').length, 76)
  const originals = questions.filter((q) => q.sourceId === 'marketing-original')
  assert.equal(originals.length, 100)
  const theme1Originals = originals.filter((q) => q.categoryId === 'theme-1-basic-market')
  assert.equal(theme1Originals.length, 32)
  assert.equal(new Set(theme1Originals.map((q) => q.marketing.format)).size, 8)
  for (const q of questions) {
    assert.ok(marketing.resources.some((r) => r.id === q.sourceId))
    assert.ok(q.correctIndex >= 0 && q.correctIndex < q.choices.length)
    assert.equal(new Set(q.choices).size, q.choices.length)
    assert.ok(q.prompt && q.explanation)
  }
  for (const q of originals) {
    assert.equal(q.sourceKind, 'original')
    assert.equal(q.sourceLabel, 'QUALIFYオリジナル')
    assert.equal(q.sourcePage, undefined)
    assert.equal(q.shuffleChoices, true)
    assert.ok([1, 2, 3].includes(q.marketing.difficulty))
  }
})

test('taxonomy resolves all ten domains and six sections without guessing unassessed concepts', async () => {
  const { questions, taxonomy } = await loadMarketingModules()
  assert.equal(new Set(questions.map((q) => q.marketing.domain)).size, 10)
  assert.equal(new Set(questions.map((q) => q.marketing.section)).size, 6)
  for (const q of questions) {
    const domain = taxonomy.marketingDomains.find((d) => d.id === q.marketing.domain)
    assert.ok(domain)
    assert.equal(q.marketing.section, domain.section)
    assert.equal(q.categoryId, domain.theme)
    assert.equal(q.marketing.theme, domain.theme)
    if (['theme-1-basic-market', 'theme-2-strategic-marketing', 'theme-3-marketing-research'].includes(q.categoryId)) {
      assert.ok(taxonomy.marketingConcepts[q.marketing.concept].includes(q.marketing.subConcept))
    } else {
      assert.equal(q.marketing.concept, null)
      assert.equal(q.marketing.difficulty, null)
    }
  }
  assert.equal(questions.find((q) => q.id === 'marketing-theme-1-010').marketing.domain, 'market-environment')
  const unknown = taxonomy.withMarketingMetadata({ id: 'future', qualificationId: 'marketing', categoryId: 'theme-1-basic-market' })
  assert.equal(unknown.marketing.domain, null)
  const other = { id: 'color-example', qualificationId: 'color-2' }
  assert.equal(taxonomy.withMarketingMetadata(other), other)
})

test('shuffled choices preserve every answer, original indices and bank immutability', async () => {
  const { questions, engine, context } = await loadMarketingModules()
  const snapshot = plain(questions)
  const originals = questions.filter((q) => q.shuffleChoices)
  // Exercise all correct positions with reproducible permutations, not a flaky probability assertion.
  for (const random of [0, 0.3, 0.6, 0.99]) {
    vm.runInContext(`Math.random = () => ${random}`, context)
    for (const q of originals) {
      const shown = engine.prepareQuestion(q)
      assert.equal(shown.choices[shown.correctIndex], q.choices[q.correctIndex])
      assert.equal(engine.originalAnswerIndex(shown, shown.correctIndex), q.correctIndex)
      for (let index = 0; index < shown.choices.length; index++) {
        assert.equal(shown.choices[index], q.choices[engine.originalAnswerIndex(shown, index)])
      }
      assert.equal(engine.prepareQuestion(shown), shown)
      assert.equal(shown.explanation, q.explanation)
    }
  }
  vm.runInContext('Math.random = () => 0', context)
  assert.notDeepEqual(plain(engine.prepareQuestion(originals[0]).choices), plain(originals[0].choices))
  for (const q of questions.filter((q) => !q.shuffleChoices)) assert.equal(engine.prepareQuestion(q), q)
  const positional = { ...originals[0], shuffleChoices: false }
  assert.equal(engine.prepareQuestion(positional), positional)
  const other = { ...originals[0], qualificationId: 'color-2' }
  assert.equal(engine.prepareQuestion(other), other)
  assert.deepEqual(plain(questions), snapshot)
})

test('sessions filter source/theme and never duplicate questions; history retains wrong attempts after recovery', async () => {
  const { questions, engine, store } = await loadMarketingModules()
  const old = questions.find((q) => q.id === 'marketing-theme-1-001')
  const added = questions.find((q) => q.sourceId === 'marketing-original')
  let data = store.createEmptyStudyData()
  data = store.recordAnswer(data, old.id, old.correctIndex, true)
  data = store.recordAnswer(data, added.id, 0, false)
  data = store.recordAnswer(data, added.id, added.correctIndex, true)
  data = store.toggleFlag(data, old.id)
  const filtered = (mode) => engine.filterQuestions(questions, data, { ...config, mode }).map((q) => q.id)
  assert.deepEqual(plain(filtered('mistakes')), [added.id])
  assert.deepEqual(plain(filtered('flagged')), [old.id])
  assert.equal(filtered('unanswered').length, questions.length - 2)
  assert.ok(!filtered('unanswered').includes(old.id))
  assert.ok(!filtered('unanswered').includes(added.id))
  const summary = engine.summarizeStudyData(data, questions)
  assert.deepEqual(plain(summary), { attempts: 3, correct: 2, wrong: 1, flagged: 1, answered: 2, accuracy: 67 })
  assert.equal(engine.summarizeStudyData(store.createEmptyStudyData(), questions).accuracy, null)
  const session = engine.createQuizSession(questions, data, { ...config, sourceId: 'marketing-original', count: 10 })
  assert.equal(session.length, 10)
  assert.equal(new Set(session.map((q) => q.id)).size, 10)
  assert.ok(session.every((q) => q.sourceId === 'marketing-original' && q.choiceOrder))
  assert.equal(engine.createQuizSession(questions, data, { ...config, categoryId: 'theme-1-basic-market' }).length, 42)
  assert.equal(engine.createQuizSession(questions, data, { ...config, mode: 'mistakes' }).length, 1)
  assert.equal(engine.getWeakQuestions(data, questions).length, 2)
})

test('old/new records survive saving, reload, v1 import and v2 backup/export including canonical answer index', async () => {
  const { questions, engine, store, localStorage, downloads, context } = await loadMarketingModules()
  vm.runInContext('Math.random = () => 0', context)
  const old = questions.find((q) => q.id === 'marketing-theme-1-001')
  const original = questions.find((q) => q.sourceId === 'marketing-original')
  const shown = engine.prepareQuestion(original)
  let data = store.recordAnswer(store.createEmptyStudyData(), old.id, old.correctIndex, true)
  const legacy = plain(data)
  data = store.recordAnswer(data, shown.id, engine.originalAnswerIndex(shown, shown.correctIndex), true)
  data = store.toggleFlag(data, shown.id)
  data = store.addMistakeReason(data, shown.id, 'confusion')
  data = store.completeSession(data)
  store.saveStudyData(data)
  const reloaded = store.loadStudyData()
  assert.deepEqual(plain(reloaded.records), plain(data.records))
  assert.equal(reloaded.records[shown.id].lastAnswer, original.correctIndex)
  assert.ok(reloaded.records[shown.id].lastAnsweredAt)
  assert.equal(reloaded.completedSessions, 1)
  localStorage.setItem('qualify:color2:fixture', 'unchanged')
  store.exportStudyData(reloaded)
  const backupText = await downloads[0].text()
  assert.equal(JSON.parse(backupText).format, 'qualify-backup-v2')
  localStorage.removeItem('qualify-study-v1')
  localStorage.setItem('unrelated', 'keep')
  const restored = await store.importStudyData({ text: async () => backupText })
  assert.deepEqual(plain(restored), plain(reloaded))
  assert.equal(localStorage.getItem('unrelated'), 'keep')
  assert.equal(localStorage.getItem('qualify:color2:fixture'), 'unchanged')
  const restoredV1 = await store.importStudyData({ text: async () => JSON.stringify(legacy) })
  assert.deepEqual(plain(restoredV1), legacy)
  assert.equal(store.getRecord(restoredV1, shown.id).attempts, 0)
  assert.equal(engine.filterQuestions(questions, restoredV1, { ...config, mode: 'unanswered' }).length, questions.length - 1)
})

test('existing records can group fine-grained weaknesses without changing storage', async () => {
  const { questions, store, engine } = await loadMarketingModules()
  const psychographic = questions.filter((q) => q.marketing.subConcept === 'psychographic')
  let data = store.createEmptyStudyData()
  data = store.recordAnswer(data, psychographic[0].id, 0, false)
  data = store.recordAnswer(data, psychographic[1].id, psychographic[1].correctIndex, true)
  assert.equal(engine.summarizeStudyData(data, psychographic).accuracy, 50)
  assert.ok(psychographic.every((q) => q.marketing.tags.includes('stp')))
})
