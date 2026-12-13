import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import test from 'node:test'
import vm from 'node:vm'
import { loadMarketingModules } from './support/marketingModules.mjs'

const { questions, context, daily, engine, store } = await loadMarketingModules()
const restored = [
  {
    id: 'marketing-theme-4-025',
    prompt: [/ブランドイメージ.*スキーマ.*誤っている/],
    choicePatterns: [
      /日常的な行動.*特定の事象.*一定の見方や考え方.*枠組み/,
      /一致する情報.*既存のスキーマが適用.*情報処理はほとんど行われない/,
      /極端に異なる情報.*スキーマが誤っていた.*情報処理されなくなる/,
      /不一致が少し.*消費者の注意を引くことはない/,
    ],
    answerPattern: /不一致が少し.*消費者の注意を引くことはない/,
    correctIndex: 3,
    explanation: [/ほぼ一致する情報.*情報処理もほとんど行われない/, /極端に異なる情報.*情報処理されなくなる/,
      /適度な不一致は消費者の注意を引き.*積極的な情報処理/, /「注意を引くことはない」という説明が誤り/],
  },
  {
    id: 'marketing-theme-5-036',
    prompt: [/（①）は製品ラインの数/, /（②）は各製品ラインに含まれる製品アイテム数/,
      /（③）は企業が取り扱う製品ミックス全体のアイテム総数/, /（④）は、用途やチャネル.*各製品ライン.*密接に関係/],
    answer: '①幅　②深さ　③長さ　④整合性',
    correctIndex: 3,
    explanation: [/製品ラインの数が幅/, /ラインに含まれる製品アイテム数が深さ/,
      /全アイテムの総数が長さ/, /ライン間の関連度が整合性/],
  },
  {
    id: 'marketing-theme-7-056',
    prompt: [/①コミュニケーションの受け手の視点を重視/, /②.*広告の閲覧率.*即時的な効果を目的/,
      /③製品、価格、流通チャネルもコミュニケーションの手段/, /④.*普及した背景.*顧客の購買履歴データの活用/],
    marks: '○×○○',
    correctIndex: 3,
    explanation: [/①は○.*受け手の視点を重視/, /②は×.*長期的な行動/, /③は○.*製品、価格、流通チャネル/,
      /④は○.*購買履歴データの活用.*普及の背景/],
  },
  {
    id: 'marketing-theme-8-059',
    prompt: [/直接販売する形態を（①）流通/, /第三者が介在する形態を（②）流通/,
      /（②）流通.*一段階の場合も多段階の場合もある/, /この第三者を（③）といい.*（③）が担う活動を（④）/],
    answer: '①直接　②間接　③商業者　④商業',
    correctIndex: 2,
    explanation: [/直接販売する形態が直接流通/, /第三者が介在する形態が間接流通/,
      /第三者を商業者/, /商業者が担う仕入れ・販売活動を商業/],
  },
  {
    id: 'marketing-theme-8-061',
    prompt: [/\(a\).*「低コスト・低価格化を可能にする流通の技術革新」/, /\(b\).*「革新を模倣するものが現れる」/,
      /\(c\).*「PR競争が激化する」/, /\(d\).*「消費者向けサービスの強化」/],
    marks: '○○×○',
    correctIndex: 3,
    explanation: [/低コスト・低価格.*技術革新で参入/, /模倣が現れる/, /普及した後に激化するのは価格競争.*PR競争は誤り/,
      /競争から抜け出すため.*消費者向けサービスを強化/],
  },
  {
    id: 'marketing-theme-8-062',
    prompt: [/\(a\).*「トレード・オフの関係」/, /\(b\).*「中価格・中サービスの領域に新業態が登場する」/,
      /\(c\).*「低価格・低サービスまたは高価格・高サービスに集中する」/, /\(d\).*「新規参入しやすい環境」/],
    marks: '○××○',
    correctIndex: 0,
    explanation: [/価格とサービスはトレード・オフ/, /需要は中価格・中サービスへ集まりやすく/,
      /既存業態もそこへ寄る/, /低価格・低サービスと高価格・高サービスに真空部分.*新業態が参入しやすく/],
  },
]

function matchesAnswer(choice, material) {
  if (material.marks) return (choice.match(/[○×]/g) ?? []).join('') === material.marks
  if (material.answerPattern) return material.answerPattern.test(choice)
  return choice === material.answer
}

// Control each Fisher–Yates draw to cover every order of the four choices.
const shuffleDraws = [0, 1, 2, 3].flatMap((last) =>
  [0, 1, 2].flatMap((third) =>
    [0, 1].map((second) => [last / 4, third / 3, second / 2]),
  ),
)

for (const material of restored) {
  test(material.id + ' contains the supplied premises and grades one correct choice', () => {
    const question = questions.find((item) => item.id === material.id)
    assert.equal(question.sourceId, 'official-workbook')
    assert.equal(question.choices.length, 4)
    assert.equal(new Set(question.choices).size, 4)
    for (const pattern of material.prompt) assert.match(question.prompt, pattern)
    for (const pattern of material.explanation) assert.match(question.explanation, pattern)
    if (material.choicePatterns) {
      assert.doesNotMatch(question.prompt, /最も適切/)
      material.choicePatterns.forEach((pattern, index) => assert.match(question.choices[index], pattern))
    }
    assert.equal(question.correctIndex, material.correctIndex)
    assert.deepEqual(Array.from(question.choices, (choice) => matchesAnswer(choice, material)),
      Array.from({ length: 4 }, (_, index) => index === material.correctIndex))

    assert.equal(engine.prepareQuestion(question), question)
    const shuffledOrders = new Set()
    for (const draws of shuffleDraws) {
      vm.runInContext('Math.random = (() => { const draws = [' + draws.join(',') + '].values(); return () => draws.next().value })()', context)
      const shown = engine.prepareQuestion({ ...question, shuffleChoices: true })
      shuffledOrders.add(shown.choiceOrder.join(','))
      const markedAnswer = shown.choices[shown.correctIndex]
      assert.ok(matchesAnswer(markedAnswer, material))
      assert.equal(engine.originalAnswerIndex(shown, shown.correctIndex), question.correctIndex)
    }
    assert.equal(shuffledOrders.size, 24)
  })
}

test('only the six workbook items differ from the approved bank and all remain in daily practice', () => {
  const restoredIds = new Set(restored.map(({ id }) => id))
  const otherQuestions = questions.filter(({ id }) => !restoredIds.has(id))
  assert.equal(questions.length, 416)
  assert.equal(otherQuestions.length, 410)
  assert.equal(createHash('sha256').update(JSON.stringify(otherQuestions)).digest('hex'),
    'ca1757b7dbedceb2fa12234d955eae165b373186990fa823903bc75eec08452e')
  assert.equal(questions.filter((question) => question.choices.length === 4).length, 405)
  const repaired = questions.filter(({ id }) => restoredIds.has(id))
  const dailySession = daily.createDailyCycleSession(repaired, store.createEmptyStudyData(),
    new Date('2026-12-13T00:00:00Z'), () => 0.5)
  assert.deepEqual(new Set(dailySession.map(({ id }) => id)), restoredIds)
})
