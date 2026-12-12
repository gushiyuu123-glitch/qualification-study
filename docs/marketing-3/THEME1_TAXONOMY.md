# マーケティング検定3級：テーマ①の分類とオリジナル問題

## 対象と基準

- 調査基準：`1fb0c40c6722363ebe49271090553bc2ffefdcc4`（origin/main）。
- 既存QUALIFYの9テーマ、問題エンジン、学習履歴、弱点画面、PWAを再利用する。
- 原資料は今回ユーザーが提供した知識整理。公式問題集の原本・問題文を新たに取得していない。追加32問の問題文・選択肢・解説は独自作成で、既存問題の単なる言い換えを避けた。
- 旧問題のID・本文・正解・教材IDは維持。既存の「公式問題集」表示はそのままに、新規問題を`marketing-original` / 「QUALIFYオリジナル」として分離した。公式ページ番号や公式問題という表示を付けない。
- 30問・60分・70%以上という試験情報は既存表示を維持する。試験情報の外部再監査や本番模試の実装は今回の対象外。

## 着手時の構造調査

| 対象 | 現状 |
| --- | --- |
| テーマ①・② | `src/data/questions.js` |
| テーマ③・④ | `src/registerTheme3Questions.js` |
| テーマ⑤〜⑨ | `src/registerTheme5/6/7/8/9Questions.js` |
| 資格・教材・テーマ | `src/data/qualifications.js`、既存登録モジュールがテーマ説明を補完 |
| schema | `id`, `qualificationId`, `sourceId/Label`, `categoryId/Label`, `type`, `number`, `sourcePage`, `prompt`, `choices`, `correctIndex`, `explanation`, `caution` |
| 履歴 | `src/lib/studyStore.js`、localStorageの`qualify-study-v1`。IndexedDBは不使用 |
| 保存形式 | `version: 1`, `records[questionId]`, `completedSessions`, `updatedAt` |
| 問題別記録 | `attempts`, `correct`, `wrong`, `streak`, `lastAnswer`, `lastResult`, `flagged`, `reasons`, `lastAnsweredAt` |
| 正答率 | 累計正解数 ÷ 累計回答数を四捨五入。未回答は`null` |
| 抽出 | 誤答：`wrong > 0`、要注意：`flagged`、未回答：`attempts === 0`。一度誤った問題は後で正解しても誤答抽出に残る |
| 出題 | 通常はFisher–Yates。誤答／復習は誤答・未解決・要注意・誤答理由で重み付けした非復元抽選 |
| バックアップ | `qualify-backup-v2`。v1直接読み込みも対応。色彩の補助ストレージは既存の許可prefixで処理 |
| UI | 資格選択 → マーケティング検定3級 → 公式問題集 → 9テーマの「解く／内容を見る」。資格の全問題・誤答・要注意・弱点・記録への導線も存在 |
| 着手時の検証 | ESLint、アプリ構造・色彩教材・図版等の検証スクリプト、Vite build。unit test用script・TypeScript設定・typecheck scriptはなし |

| テーマ | 変更前 | 変更後 |
| --- | ---: | ---: |
| ① 基本概念／市場環境 | 10 | 42（既存10＋独自32） |
| ② 戦略的マーケティング | 6 | 6 |
| ③ マーケティング・リサーチ | 6 | 6 |
| ④ 消費者行動 | 12 | 12 |
| ⑤ 製品戦略 | 10 | 10 |
| ⑥ 価格戦略 | 7 | 7 |
| ⑦ コミュニケーション戦略 | 7 | 7 |
| ⑧ チャネル戦略 | 11 | 11 |
| ⑨ サービス・マーケティング | 7 | 7 |
| 合計 | 76 | 108 |

「公式問題集」のテーマ①は引き続き10問。「QUALIFYオリジナル」のテーマ①は32問。資格の全教材出題では両方が含まれる。テーマ階層や参考書リーダーを組み替えない。

## metadataと互換性

全マーケティング問題に任意の専用オブジェクト`marketing`を付ける。ほかの資格のschema・処理には必須項目を追加しない。

```js
marketing: {
  theme: 'theme-1-basic-market', // 既存categoryIdと一致
  domain: 'basic-concepts',
  section: 1,
  concept: 'segmentation',
  subConcept: 'psychographic',
  tags: ['stp', 'segmentation', 'psychographic', 'personality', 'behavioral'],
  difficulty: 2,
  format: 'distinction',
}
```

`marketingTaxonomy.js`に10領域と6セクションの対応を集約した。テーマ①は問題単位で基本概念と市場環境を区別する。テーマ②〜⑨は既存カテゴリーから領域・セクションを導出するが、未評価のconcept/subConcept/difficultyは`null`。推測で埋めない。未知のテーマ①の問題も領域を自動的に基本概念へ割り当てない。

| Section | 領域（domain） |
| --- | --- |
| 1 | `basic-concepts`, `market-environment` |
| 2 | `strategic-marketing`, `marketing-research` |
| 3 | `consumer-behavior`, `communication-strategy` |
| 4 | `product-strategy`, `pricing-strategy` |
| 5 | `channel-strategy` |
| 6 | `service-marketing` |

履歴にはmetadataを複写しない。問題IDで既存recordsと結合すれば、未回答・過去誤答・正答率・領域・概念・最終回答日時・連続正解を利用できる。例えば`tags`に`stp`を含み、`concept === 'segmentation'`かつ`subConcept === 'psychographic'`の問題群を既存`summarizeStudyData`へ渡せる。複数論点はtagsに保持し、主concept/subConceptは1つに絞る。今回追加した6本目のunit testでこの集計を確認する。

## concept / subConceptとカバレッジ

| concept | テーマ①で付与したsubConcept | 新規ID末尾 |
| --- | --- | --- |
| `marketing-concept` | `customer-orientation`, `product-vs-marketing` | 001, 002 |
| `stp` | `process-order` | 003 |
| `segmentation` | `definition`, `geographic`, `demographic`, `psychographic`, `behavioral` | 004〜009, 031 |
| `targeting` | `market-selection`, `undifferentiated`, `differentiated`, `concentrated` | 010〜012, 032 |
| `positioning` | `relative-perception`, `design-sequence`, `importance`, `criteria` | 013〜016 |
| `marketing-mix` | `four-ps`, `controllability` | 017, 018 |
| `four-cs` | `customer-solution`, `customer-cost`, `convenience`, `communication`, `mapping`（旧問） | 019〜022 |
| `marketing-management` | `target-fit`, `mix-consistency` | 023, 024 |
| `environment-analysis` | `political`, `economic`, `social`, `technological`, `competition-substitutes`, `macro-vs-market` | 025〜030 |

`positioning`の`uniqueness`と`superiority`は今後の独立問題用subConceptとして定義済み。今回の組み合わせ問題016では`criteria`を主分類とし、この2つと`importance`をtagsで付ける。独自性／優越性だけの正答率が測れると過大表示しない。

出題形式は8種類：用語→定義、定義→用語、分類、誤文選択、組み合わせ、事例、類似概念の区別、逆方向。既存問が扱う短い定義問題を増やすより、条件への当てはめと誤解の区別を補った。

代表例：

- 008：「慎重な性格」と「毎週購入」を区別。正解はサイコグラフィック／行動上の変数。性格が行動に影響することと、変数の分類を分ける。
- 021：店舗が多くても営業時間が合わず買えない。正解はPlaceをConvenienceとして見直すこと。Coverageとの取り違えを確認する。
- 024：専門相談付き高品質という方針に、安さだけの広告と相談できない販路を組み合わせた事例。正解は4P内部の不整合。
- 029：映画館に対する動画配信。直接の競争要因は代替サービス。通信技術の普及という背景のマクロ要因と区別する。

## 選択肢順序

既存の`shuffle`を再利用し、新規32問だけ`shuffleChoices: true`で有効化する。問題本文・解説に選択肢番号への参照はなく、誤文選択・組み合わせも各選択肢だけで意味が完結する。

セッション生成時と弱点画面からの単問開始時にコピーを作り、`choiceOrder`と`correctIndex`を対応づける。回答時の正誤判定は表示indexで行い、保存する`lastAnswer`は元のindexに戻す。再レンダーで順序を変えず、問題バンクも変更しない。位置依存の問題はopt-inしない。旧問題と他資格は並べ替えない。

## 検証記録

- `npm run lint`：成功。
- `npm test`：6/6成功。実際のデータ登録・エンジン・storeをNode VMで実行する（拡張子省略の既存importを解決するため`--experimental-vm-modules`を使用）。外部テスト依存は追加していない。
- `npm run validate:app`：3資格／108問の参照・ID整合に成功。新規データも既存prebuildの検査対象へ追加した。
- `npm run build`：既存prebuildの全検証、ESLint、Vite出力に成功。既存の大きいJS chunkについて警告あり。
- typecheck：既存設定・script・TypeScriptソースがないため未実施。新たな型検査基盤の導入は対象外。
- Chrome／390×844：新規32問を1周し、31正解・1誤答、全問の正解対応・解説・元index保存・横はみ出しなしを確認。要注意保存、再読み込み、既存問題の表示と正答も確認。実行時エラー0。
- Chrome／1440×1000：問題・選択肢・解説の画面を確認。
- build出力／375×812：Service Worker制御下でオフラインへ切替・再読み込みし、新規問題を開始、既存の保存履歴維持、実行時エラー0を確認。
- unit testで誤答／未回答／要注意抽出、重複なし出題、累計正答率、v1復元、v2書き出し→復元、色彩の補助storage保持を確認。

既存の環境上の注意：

1. `package-lock.json`に既存依存`munsell@1.1.6`がなく、着手時の`npm ci --ignore-scripts`は失敗。検証環境は`npm install --package-lock=false --ignore-scripts --no-audit --no-fund`で導入した。依存やlockfileはこのPRでは変更していない。lockfileに固定された環境を再現したという主張はしない。
2. Windows checkoutで9 SVGがCRLFとなり、既存の図版ハッシュ検査が失敗した。各ファイルのHEAD blob SHAが登録済みSHAと一致し、差が改行のみであることを照合してGit原本のLFで検証した。図版・登録済みSHA・検査条件の変更はない。
3. ビルドが生成する`public/og-image.jpg`は今回の変更に含めない。

## 後続へ残すもの

30問60分模試、3回連続80%判定、全10領域70%判定、受験準備OK、適応型「今日の周回」、全テーマ大量増問、全テーマ弱点自動ループ、分析の完成UIは未実装。テーマ②〜⑨の詳細concept採点も未実装。

本PRはDraftでレビューに渡す。mainへのマージ、productionへの反映、Noahの独立レビュー承認は含まない。
