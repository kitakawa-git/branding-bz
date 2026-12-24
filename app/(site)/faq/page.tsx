import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { PageHero } from '@/components/lp/ui'
import FaqItem from '@/components/lp/FaqItem'
import { ctaClass } from '@/components/lp/cta'
import { headingClass } from '@/components/lp/heading'
import JaWrap from '@/components/lp/JaWrap'

export const metadata: Metadata = {
  title: 'よくある質問 | branding.bz',
  description:
    'branding.bz に関するよくある質問と回答。料金プラン・機能・ブランドスコア・スマート名刺・導入方法について。',
  alternates: {
    canonical: '/faq',
  },
  openGraph: {
    title: 'よくある質問 | branding.bz',
    description:
      'branding.bz に関するよくある質問と回答。料金プラン・機能・ブランドスコア・スマート名刺・導入方法について。',
    url: 'https://branding.bz/faq',
    images: [{ url: '/og/og_page_faq.png', width: 1200, height: 630 }],
  },
  twitter: {
    images: ['/og/og_page_faq.png'],
  },
}

const faqCategories = [
  {
    title: 'サービスについて',
    items: [
      {
        q: 'branding.bz とはどんなサービスですか？',
        a: 'branding.bz は、AIを活用したブランドづくりから、社員への共有、社外への発信、効果の確認までを支えるプラットフォームです。ブランドの方向性を整理するAIツール、社内での共有・学習機能、スマート名刺、取り組みを振り返る計測機能を備えています。',
      },
      {
        q: 'どのような企業に向いていますか？',
        a: 'ブランドの構築・浸透に課題を感じている中小企業（5〜300名規模）に最適です。「ブランドをつくったけど社内に浸透しない」「社外への発信にまとまりがない」「浸透度を数字で把握したい」といったお悩みを解決します。',
      },
      {
        q: 'ブランディングの専門知識がなくても使えますか？',
        a: 'はい。AIの質問や提案に沿って、自社の強みやブランドの方向性を整理できます。また、ID INC. の専門家による伴走サポートは Enterprise プランでご利用いただけます（研修・ワークショップは要件に合わせた個別見積です）。',
      },
    ],
  },
  {
    title: '料金・プランについて',
    items: [
      {
        q: '無料で使えますか？',
        a: 'はい。Freeプランでは、AI構築ツール（各ツール 月3回まで）を無料でご利用いただけます。生成結果の branding.bz のブランド情報への反映、ブランド掲示の編集・閲覧、Good Action 投稿、お知らせ配信もFreeでご利用いただけます。ビジョンマップは登録なしで作れて、無料登録で PDF も保存できます。そのほかのツールの PDF出力・CIマニュアル出力・スマート名刺は Standard 以上のプランが必要です。',
      },
      {
        q: 'プランの違いは何ですか？',
        a: 'Free（¥0・5名まで）はAI構築ツール（各月3回）とブランド情報への反映、ブランド掲示の編集、Good Action 投稿、お知らせ配信＋Web Push までご利用いただけます。Standard（¥19,800/月・50名まで）はAI構築ツールが使用無制限になり、PDF出力・CIマニュアル出力・スマート名刺による発信が加わります。Premium（¥59,800/月・300名まで）はビデオラーニング・ブランド理解度テスト・目標・KPI管理に加え、インナーサーベイ＋AI設問生成とインナースコア＋推移まで、社内浸透とその計測をご利用いただけます。市場調査を含むアウターを掛け合わせた統合ブランドスコアは、結果の解釈と打ち手をセットでご提供するため Enterprise（個別見積）でのご提供です。なお表示価格はいずれも税別です。詳しくは料金ページをご確認ください。',
      },
      {
        q: '想定規模より少ない人数でも上位プランを契約できますか？',
        a: 'はい。想定規模はあくまで目安です。たとえば5〜9名の企業でも Standard をご契約いただけます。メンバー上限（Free 5名／Standard 50名／Premium 300名／Enterprise 無制限）だけが規模による制限です。',
      },
      {
        q: '途中でプラン変更できますか？',
        a: 'はい。いつでもアップグレード・ダウングレードが可能です。変更は翌月から適用されます。',
      },
      {
        q: '初期費用はかかりますか？',
        a: 'いいえ。すべてのプランで初期費用は無料です。月額料金のみでご利用いただけます。',
      },
    ],
  },
  {
    title: '機能について',
    items: [
      {
        q: '無料の構築ツールとは何ですか？',
        a: 'ブランドカラー定義やSTP分析など、AIがブランド構築をガイドする無料のWebツールです。ブランドカラー定義ツールの調整チャットは、1セッションあたり5ターンまでです（全プラン共通）。対話形式で進めるだけで、カラーパレットやターゲット戦略・ポジショニングマップを策定できます。Freeプランでも各ツール 月3回までご利用いただけます。理念と行動指針を1枚の図にまとめるビジョンマップは、登録なし・回数制限なしで作れます。',
      },
      {
        q: 'ブランドスコアとは何ですか？',
        a: 'ブランド浸透度を0〜100で数値化する機能です。Premium プランでは、インナーサーベイの回答から算出した「インナースコア」とその推移、理解度テストと組み合わせた「理解度×共感ギャップ分析」を確認できます。市場調査を含むアウター（社外からの見え方）を掛け合わせた「統合ブランドスコア」は、結果の解釈と打ち手をセットでご提供するため、四半期の伴走レビューが付く Enterprise プランでのご提供です。',
      },
      {
        q: 'Good Action投稿とは何ですか？',
        a: 'Good Action投稿は、行動指針に沿った取り組みを共有し、称え合うタイムライン機能です。いいね・コメントに対応しており、ブランドを体現する文化を育てます。Standard以上のプランでご利用いただけます。',
      },
      {
        q: 'スマート名刺とは何ですか？',
        a: 'QRコードから社員プロフィール＋企業ブランドページを表示するデジタル名刺です。閲覧数・閲覧トレンド・メンバー別ランキングで効果を測定でき、閲覧者からの印象タグ（マイクロフィードバック）も収集できます。Standard以上のプランでご利用いただけます。',
      },
      {
        q: 'ダッシュボードではどんな情報が見られますか？',
        a: '行動指針別の投稿数、KPI進捗、利用率をリアルタイムで確認できます。Premium プランではインナースコアの推移グラフとギャップ分析、Enterprise プランでは市場調査を含む統合ブランドスコアも閲覧可能です。',
      },
    ],
  },
  {
    title: '導入・セキュリティについて',
    items: [
      {
        q: '導入にどのくらい時間がかかりますか？',
        a: 'お申し込みから最短即日でご利用開始いただけます。管理者アカウント発行→ブランド基本情報入力→メンバー招待の3ステップで導入完了です。',
      },
      {
        q: 'データのセキュリティは大丈夫ですか？',
        a: 'SSL暗号化通信、サーバーサイドの認証・認可、データベースのアクセス制御により、セキュリティを確保しています。インナーサーベイの回答は完全匿名で保存され、個人の回答内容を特定することはできない設計です。',
      },
      {
        q: '解約はいつでもできますか？',
        a: 'はい。月単位でいつでも解約可能です。解約後もデータは一定期間保持されます。',
      },
    ],
  },
]

export default function LpFaqPage() {
  return (
    <main>
      <PageHero eyebrow="FAQ" title="よくある質問">
        branding.bz についてよくいただくご質問にお答えします。
      </PageHero>

      <section className="px-6 pb-24">
        <div className="mx-auto max-w-3xl space-y-12">
          {faqCategories.map((category) => (
            <div key={category.title}>
              <h2 className={headingClass('card', 'mb-4 border-b border-white/10 pb-3')}><JaWrap>
                {category.title}
              </JaWrap></h2>
              <div className="space-y-3">
                {category.items.map((item, i) => (
                  <FaqItem key={i} q={item.q} a={item.a} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="px-6 pb-24 text-center">
        <p className="mb-8 text-sm text-white/55">
          ご不明な点がございましたら、お気軽にお問い合わせください。
        </p>
        <Link
          href="/contact"
          className={ctaClass({ size: 'l', variant: 'primary', className: 'gap-2' })}
        >
          お問い合わせ <ArrowRight size={18} />
        </Link>
      </section>
    </main>
  )
}
