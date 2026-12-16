import assert from 'node:assert/strict'
import test from 'node:test'
import { loadMarketingModules } from './support/marketingModules.mjs'

test('a rejected storage write leaves previous history and permits a backup of this tab', async () => {
  const { store, localStorage, downloads } = await loadMarketingModules()
  const previous = store.recordAnswer(store.createEmptyStudyData(), 'old', 0, true)
  assert.equal(store.saveStudyData(previous), true)

  localStorage.setItem = () => {
    throw new Error('Quota exceeded')
  }
  const current = store.recordAnswer(previous, 'next', 1, false)
  assert.equal(store.saveStudyData(current), false)
  assert.equal(store.getRecord(store.loadStudyData(), 'next').attempts, 0)

  store.exportStudyData(current)
  const backup = JSON.parse(await downloads.at(-1).text())
  assert.equal(backup.studyData.records.next.lastAnswer, 1)
  assert.equal(backup.studyData.records.old.correct, 1)
})

test('an inaccessible auxiliary snapshot does not erase color history when imported', async () => {
  const { store, context, localStorage, downloads } = await loadMarketingModules()
  const colorRecord = 'qualify:color2:example'
  localStorage.setItem(colorRecord, 'existing-history')
  Object.defineProperty(context.window, 'localStorage', {
    configurable: true,
    get() { throw new Error('Storage is blocked') },
  })

  const current = store.recordAnswer(store.createEmptyStudyData(), 'shared', 2, true)
  assert.equal(store.saveStudyData(current), false)
  store.exportStudyData(current)
  const backup = downloads.at(-1)
  assert.equal(JSON.parse(await backup.text()).auxiliaryStorage, null)

  Object.defineProperty(context.window, 'localStorage', { value: localStorage })
  await store.importStudyData(backup)
  assert.equal(localStorage.getItem(colorRecord), 'existing-history')
  assert.equal(store.getRecord(store.loadStudyData(), 'shared').lastAnswer, 2)
})
