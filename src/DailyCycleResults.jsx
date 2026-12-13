import { marketingDomains } from './data/marketingTaxonomy'
import { cycleMistakes } from './lib/dailyCycle'

const labels = {
  ...Object.fromEntries(marketingDomains.map(({ id, label }) => [id, label])),
  'marketing-concept': 'マーケティング・コンセプト',
  stp: 'STP',
  segmentation: 'セグメンテーション',
  targeting: 'ターゲティング',
  positioning: 'ポジショニング',
  'marketing-mix': 'マーケティング・ミックス',
  'four-cs': '4C',
  'marketing-management': 'マーケティング・マネジメント',
  'environment-analysis': '環境分析',
  'five-forces': '5つの競争要因',
  swot: 'SWOT分析',
  'ansoff-matrix': '製品―市場マトリックス',
  ppm: 'PPM',
  'generic-strategies': '3つの基本戦略',
  'market-position-strategy': '市場地位別の競争戦略',
  'business-definition': '事業定義',
  'research-process': 'リサーチの目的と手順',
  'research-design': 'リサーチ・デザイン',
  'exploratory-methods': '探索的リサーチの手法',
  'data-collection': 'データ収集と標本抽出',
  'measurement-scales': '測定尺度',
  'hypothesis-testing': '統計的検定の考え方',
  'statistical-analysis': '統計分析手法',
  perception: '知覚',
  'brand-categorization': 'ブランド・カテゴライゼーション',
  schema: 'スキーマ',
  'consumer-decision-process': '消費者意思決定プロセス',
  'problem-solving': '問題解決パターン',
  'decision-strategies': '決定方略',
  involvement: '関与',
  'assael-buying-behavior': 'アサエルの購買行動類型',
  'construal-level': '解釈レベル理論',
  'maslow-needs': 'マズローの欲求階層',
  'reference-groups': '準拠集団',
  'prospect-theory': 'プロスペクト理論',
  'product-classification': '製品分類',
  'product-mix': '製品ミックス',
  'pioneer-follower': '先発者・後発者',
  'new-product-development-process': '新製品開発プロセス',
  'new-product-development-approaches': '新製品開発アプローチ',
  'product-life-cycle': '製品ライフ・サイクル',
  'plc-marketing-mix': 'PLCとマーケティング・ミックス',
  'style-fad': 'スタイル・ファッド',
  'brand-identity-equity': 'ブランド・アイデンティティとエクイティ',
  'innovation-diffusion': 'イノベーション普及理論',
  'price-characteristics': '価格の特徴',
  'launch-pricing': '新製品の価格戦略',
  'competitive-position-pricing': '競争地位別の価格方針',
  'cost-and-network-effects': 'コストとネットワークの効果',
  'price-elasticity': '価格弾力性',
  'consumer-price-roles': '消費者から見た価格の役割',
  'pricing-methods': '価格設定の手法',
  'pricing-tactics': '心理的価格と製品ライン価格',
  'consumer-response-models': '消費者反応モデル',
  'promotion-tools': 'プロモーション手段',
  'push-pull-strategy': 'プッシュ／プル戦略',
  'integrated-marketing-communications': '統合型マーケティング・コミュニケーション',
  'elaboration-likelihood-model': '精緻化見込みモデル',
  'sales-promotion-effects': 'セールス・プロモーション効果',
  'distribution-forms': '流通の形態',
  'merchant-functions': '商業者の存在意義',
  'wheel-of-retailing': '小売の輪仮説',
  'retail-vacuum': '真空地帯仮説',
  hhi: 'HHI',
  'channel-structure': 'チャネル構造',
  'distribution-intensity': 'チャネルの開放度',
  'channel-conflict': '製造業者と流通業者の対立',
  'channel-power': 'チャネル・パワー',
  'service-spectrum': 'サービス・スペクトラム',
  'service-characteristics': 'サービスの基本特性',
  'service-quality': 'サービス品質',
  'service-strategy-types': 'サービス戦略の4類型',
  'service-encounter': 'サービス・エンカウンター',
  'service-profit-chain': 'サービス・プロフィット・チェーン',
  'service-triangle': 'サービス・トライアングル',
  'service-package': 'パッケージとしての商品',
}

function MissedTopics({ heading, items }) {
  if (!items.length) return null
  return (
    <section className="daily-misses">
      <div className="section-heading"><h2>{heading}</h2><span>誤答数</span></div>
      <dl>
        {items.map(([key, count]) => (
          <div key={key}><dt>{labels[key] ?? key}</dt><dd>{count}問</dd></div>
        ))}
      </dl>
    </section>
  )
}

export default function DailyCycleResults({ session, results }) {
  const { domains, concepts } = cycleMistakes(session, results)
  if (!domains.length) return <p className="daily-misses">全問正解です。今回の誤答はありません。</p>
  return (
    <>
      <MissedTopics heading="今回つまずいた領域" items={domains} />
      <MissedTopics heading="復習したい概念" items={concepts} />
    </>
  )
}
