import { readFile } from 'node:fs/promises'
import { resolve, dirname, extname } from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

// Load the actual browser modules, including legacy extensionless imports.
// DOM enhancements are inert here; real navigation is checked in the browser.
export async function loadMarketingModules() {
  const root = fileURLToPath(new URL('../../', import.meta.url))
  const storage = new Map()
  const localStorage = {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, String(value)),
    removeItem: (key) => storage.delete(key),
    key: (index) => [...storage.keys()][index] ?? null,
    get length() { return storage.size },
  }
  const downloads = []
  const context = vm.createContext({
    console, Blob,
    URL: { createObjectURL: (blob) => { downloads.push(blob); return 'blob:test' }, revokeObjectURL() {} },
    window: { localStorage, setTimeout() {}, location: { reload() {} } },
    document: { querySelectorAll: () => [], getElementById: () => null, createElement: () => ({ click() {} }) },
    MutationObserver: class { observe() {} },
  })
  const modules = new Map()
  async function load(file) {
    const path = extname(file) ? file : `${file}.js`
    if (modules.has(path)) return modules.get(path)
    const module = new vm.SourceTextModule(await readFile(path, 'utf8'), { context, identifier: path })
    modules.set(path, module)
    await module.link((specifier, parent) => load(resolve(dirname(parent.identifier), specifier)))
    return module
  }
  async function evaluate(file) {
    const module = await load(resolve(root, file))
    if (module.status !== 'evaluated') await module.evaluate()
    return module.namespace
  }
  const data = await evaluate('src/data/questions.js')
  for (const theme of [3, 5, 6, 7, 8, 9]) await evaluate(`src/registerTheme${theme}Questions.js`)
  return {
    questions: data.questions,
    taxonomy: await evaluate('src/data/marketingTaxonomy.js'),
    engine: await evaluate('src/lib/quizEngine.js'),
    daily: await evaluate('src/lib/dailyCycle.js'),
    store: await evaluate('src/lib/studyStore.js'),
    mock: await evaluate('src/lib/marketingMockExam.js'),
    sourceCycle: await evaluate('src/lib/marketingStudyCycle.js'),
    qualifications: (await evaluate('src/data/qualifications.js')).qualifications,
    context, localStorage, downloads,
  }
}
