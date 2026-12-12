# テーマ②：戦略的マーケティングの事例演習

## 基準と変更範囲

ユーザーからPR #47のNoah独立レビューにブロッカーがない旨とマージ指示を受領。PRのheadが`8a097880f0dfbc9a23d02aee23587dced406eb80`で変わっておらず、Vercelチェックが成功していることを確認してマージした。

- PR #47のmerge commit：`db6d05e01b1193d70f8867fe7caf420971bdf68b`
- 今回のbase：上記を取得した最新`origin/main`
- 新規ブランチ：`codex/marketing3-theme2-strategy`（テーマ①のブランチは再利用しない）
- マーケティング検定3級・テーマ②のみ問題を追加。AGENTS.mdの既存テーマ／問題構造を維持する。

| 対象 | 変更前 | 変更後 |
| --- | ---: | ---: |
| マーケティング検定3級・全体 | 108 | 141 |
| テーマ① | 42 | 42 |
| テーマ②・既存公式問題 | 6 | 6 |
| テーマ②・QUALIFYオリジナル | 0 | 33 |
| テーマ②・合計 | 6 | 39 |
| テーマ③〜⑨ | 60 | 60 |

独自問題は`src/data/marketingTheme2Original.js`へ追加。前回の`sourceId: marketing-original`を再利用し、IDは`marketing-original-theme-2-001`〜`033`。教材ラベルは「QUALIFYオリジナル」、`sourceKind: original`、公式ページ番号は付けない。原資料は今回ユーザーが提供した知識整理であり、公式問題集の原本を追加取得していない。問題文・選択肢・解説は独自のケースで作成した。

入口は「マーケティング検定3級 → QUALIFYオリジナル → テーマ② → 解く」。既存公式6問は「公式問題集 → テーマ②」に残る。出題設定の全教材・テーマ②では39問が対象となる。

## taxonomy

既存の`marketing` metadataを使用する。全テーマ②問題は以下で共通。

```js
theme: 'theme-2-strategic-marketing'
domain: 'strategic-marketing'
section: 2
```

| concept | 定義したsubConcept | 独自問題 |
| --- | --- | --- |
| `five-forces` | `framework-elements`, `rivalry`, `new-entrants`, `substitutes`, `buyer-power`, `supplier-power` | 001〜005（5問） |
| `swot` | `strength`, `weakness`, `opportunity`, `threat`, `internal-external`, `cross-swot` | 006〜010（5問） |
| `ansoff-matrix` | `matrix-structure`, `market-penetration`, `product-development`, `market-development`, `diversification` | 011〜014（4問） |
| `ppm` | `classification`, `star`, `question-mark`, `cash-cow`, `dog`, `axes`, `cash-allocation` | 015〜020（6問） |
| `generic-strategies` | `cost-leadership`, `differentiation`, `focus`, `cost-focus`, `differentiation-focus`, `stuck-in-the-middle` | 021〜026（6問） |
| `market-position-strategy` | `role-strategy-mapping`, `leader`, `challenger`, `follower`, `nicher` | 027〜030（4問） |
| `business-definition` | `marketing-myopia`, `marketing-hyperopia`, `customer-value` | 031〜033（3問） |

旧問のように複数項目をまとめて問う設問には、構成要素・分類・対応関係用のsubConceptを設けた。複合問題で1つの下位概念だけを測れたと誤認しないよう、関連項目をtagsに保持する。例えばクロスSWOTの主subConceptは`cross-swot`、個別の組み合わせは`so/wo/st/wt`タグで区別できる。

既存6問には以下のmetadataだけを追加する。問題ID、本文、選択肢、正解位置、解説、注意点、出典は維持。旧問のdifficultyは未評価の`null`を保つ。

| 既存ID末尾 | concept / subConcept | 対応根拠 |
| --- | --- | --- |
| 011 | `five-forces / framework-elements` | 5要因の構成要素を問うため。関連5要因をtagsで保持 |
| 012 | `swot / threat` | Threatの定義を直接問う |
| 013 | `ansoff-matrix / matrix-structure` | 4つの成長方向の組み合わせを問う |
| 014 | `ppm / classification` | 問題児・金のなる木・負け犬をまとめて分類する |
| 015 | `generic-strategies / cost-leadership` | 規模効果・経験効果を差別化と混同する誤文を判定する |
| 016 | `market-position-strategy / role-strategy-mapping` | 4つの市場地位と基本戦略の対応を問う |

テーマ①の定義・metadataの出力は維持。テーマ③以降のconcept/subConceptは従来どおり未評価。共通のシャッフル・保存・出題エンジンには変更を加えず、新規問題の`shuffleChoices: true`で利用する。

## 問題設計と代表例

9形式を混在：用語→定義、定義→用語、誤文選択、組み合わせ、分類、ケース、2概念の比較、マトリックス判定、戦略判断。

- 004：食品メーカーが大口スーパーから納入値引きを求められる。正解は買い手の交渉力。分析対象企業から見た仕入先／顧客を判断する。
- 008：訪日客増加の機会に対し、外国語対応の人員不足を研修で補う。正解はWO。行為の名称ではなく内部の弱みと外部の機会を結びつける。
- 012：既存の家庭園芸層へ新開発の自動散水機を投入する。正解は新製品×既存市場の製品開発。新製品なら必ず多角化、という混同を避ける。
- 020：PPMの資金配分で誤文を選ぶ。投資すれば全問題児が必ず花形→金のなる木へ進む、という断定が誤り。条件付きの移行と資金源を理解する。
- 025：同じ専門競技の市場で、個別調整という独自価値を作るA社と、低コストを作るB社を比較する。正解は差別化集中／コスト集中。

PPMの低成長・低シェアだから即時撤退、複数施策を組み合わせれば必ずスタック・イン・ザ・ミドル、会社全体が大きいから対象市場でも必ずリーダー、といった断定を正解にしない。事業定義は顧客の目的と現実の経営資源の両方を考える。教材の市場地位別基本戦略は「教材の整理」として出題し、実際の企業行動をそれだけに限定する説明にしない。

## 検証

- `npm test`：既存6本＋テーマ②用5本、11/11成功。既存テストは総数・未回答数・テーマ②の分類済み状態を更新し、テーマ①の32問と8形式の検査は維持した。
- 追加のハッシュ回帰テスト：PR #47のmerge後、実装着手前に実データから採取したSHA-256と比較。テーマ①42問はmetadataも含め一致、テーマ③〜⑨もmetadata含め一致。テーマ②の既存6問は意図したmetadata追加だけを除いて一致。
- ID/prompt重複なし、choice重複なし、correctIndex範囲、7concept、9形式、domain/section、旧6問の分類、教材／テーマ抽出、4通りの決定的shuffle、問題バンク非破壊を検証。
- 履歴保存・再読み込み・誤答／未回答／要注意抽出・累計正答率・旧v1読込・v2書き出し→復元・色彩の補助storage保持を検証。
- `npm run lint`：成功。
- `npm run validate:app`：3資格・141問で成功。
- `npm run build`：全既存prebuild検証、ESLint、Viteビルド成功。大きなJS chunkの警告は継続。
- typecheck：既存の設定・scriptがないため未実施。
- Chrome／390×844：新規33問の全問表示・回答（32正解・1誤答）、解説、元index保存、要注意、再読み込み後の履歴、弱点からの単問復習を確認。旧公式6問も全問表示・正答を確認。画面操作によるJSON書き出し→復元で履歴が一致。横はみ出し・実行時エラーなし。
- Chrome／1440×1000：問題・選択肢・解説の画面を確認。
- build出力／375×812：Service Worker制御下でオフライン再読み込みし、テーマ②の33問セッションを開始。保存履歴の維持・横はみ出しなし・実行時エラーなしを確認。

前回と同じインストール済み依存環境を検証用worktreeから参照しており、依存・package-lock.jsonに変更はない。既存lockfileのmunsell記載漏れは今回も対象外。Windows checkoutでCRLFになる9 SVGは、HEAD blobと登録済みSHAが一致し差が改行のみであることを確認して、Git原本のLFでビルド検証した。図版・登録SHA・検査条件は変更していない。ビルド生成の`public/og-image.jpg`もPRには含めない。

## 未実装・リリース境界

テーマ③以降の増問、30問60分模試、合格判定、3回連続80%、全領域70%、今日の周回、本格的な適応型出題、弱点分析完成UI、受験準備OKは未実装。

今回のテーマ②は専用Draft PRまで。mainへの直接push・テーマ②PRのマージは行わない。PR #47に対する承認を今回のテーマ②への独立レビュー承認として扱わない。
