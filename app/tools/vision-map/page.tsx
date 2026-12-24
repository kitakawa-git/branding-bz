'use client'

// ビジョンマップ 紹介ページ（ほかの構築ツールのLPと同じダークデザイン）
import Link from 'next/link'
import { sendGAEvent } from '@next/third-parties/google'
import { ArrowRight, CheckCircle2, ClipboardPaste, LayoutTemplate, MoveRight, Plus, Printer, Ruler, Smartphone, SwatchBook, type LucideIcon } from 'lucide-react'
import Nav from '@/components/lp/Nav'
import Footer from '@/components/Footer'
import DocumentFloatingCta from '@/components/lp/DocumentFloatingCta'
import { ctaClass } from '@/components/lp/cta'
import { headingClass } from '@/components/lp/heading'
import JaWrap from '@/components/lp/JaWrap'
import { ToolJsonLd } from '@/components/seo/ToolJsonLd'
import { SampleMap } from './components/SampleMap'

const APP_HREF = '/tools/vision-map/app'

const CONCEPT_CARDS = [
  { label: 'ビジョンマップとは？', icon: MoveRight, title: '毎日の行動と、未来をつなぐ1枚', description: '行動指針・バリュー・ミッション・ビジョンを1枚に並べ、「この行動が、どんな未来につながるのか」を矢印と問いで見せる図です。' },
  { label: 'どこで使う？', icon: Printer, title: '壁に貼る、朝礼で使う、手帳にはさむ', description: 'A3 横の1ページなので、そのまま印刷できます。入社のときの説明や、行動を振り返る場でも使えます。' },
  { label: 'なぜ1枚に？', icon: LayoutTemplate, title: '覚えるより、いつも目に入ること', description: '理念は、冊子やホームページの奥にあると思い出せません。関係がひと目で分かる図なら、日々の判断のよりどころになります。' },
]

const STEPS = [
  { title: '言葉を入れる', description: '決まっているミッション・ビジョン・バリュー・行動指針を貼り付ける' },
  { title: '型を選ぶ', description: '4つの型を見比べて選び、色・書体・ロゴを合わせる' },
  { title: 'PDFにする', description: '仕上がりを確かめて、A3の PDF で保存する' },
]

const HIGHLIGHTS = [
  { label: '入力', icon: ClipboardPaste, title: ['貼り付けるだけで', '1件ずつに'], description: '行動指針の一覧をまとめて貼ると、番号や記号を外して1行ずつに分けます。' },
  { label: '文字の量', icon: Ruler, title: ['縮めずに', '「あと○字」'], description: '入りきらない文字は勝手に小さくせず、あと何字削ればよいかをお知らせします。掲示しても読める大きさを保ちます。' },
  { label: '見た目', icon: SwatchBook, title: ['自社の色・書体・', 'ロゴに合わせる'], description: 'branding.bz にブランドを登録していれば、言葉も色もロゴも自動で入ります。' },
  { label: '届ける', icon: Smartphone, title: ['そのまま', 'ブランド方針へ'], description: '入れた言葉を branding.bz に反映すると、社員がいつでもスマートフォンで見られます。' },
]

// 表示と FAQPage schema は同じ配列を参照して完全一致を担保する
const FAQ_ITEMS = [
  { q: '無料で使えますか？', a: 'はい。作るところまでは、登録もいりません。PDF の保存には無料の登録が必要です。回数の制限はなく、クレジットカードの登録も不要です。' },
  { q: '登録の審査が終わるまで、PDF は保存できませんか？', a: 'いいえ。登録が済めば、審査の完了を待たずに保存できます。ブランド方針への反映など、branding.bz のほかの機能は、審査が終わってからお使いいただけます。' },
  { q: '入力した言葉は、どこかに保存されますか？', a: '作っている間の内容は、お使いのブラウザの中にだけ残り、branding.bz には保存しません。PDF を作るときに一度だけサーバーへ送り、作り終えたら残しません。ブランド方針への反映を選んだときだけ、その内容を登録します。' },
  { q: 'AI が文章を作ってくれますか？', a: 'いいえ。すでに決まっている言葉を、1枚の図に組むツールです。理念や行動指針がまだ無い場合は、運営会社の ID INC. にご相談ください。' },
  { q: 'PDF に branding.bz の表記は入りますか？', a: 'Free プランでは、右下に小さく「branding.bz」と入ります。Standard 以上のプランでは入りません。' },
]

/* LP準拠のダークグラスカード */
function GlowCard({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={`relative overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03] ${className}`}
      style={{ boxShadow: 'inset 0 1px 0 0 rgba(255,255,255,0.06), 0 24px 60px -20px rgba(0,0,0,0.8)' }}
    >
      {children}
    </div>
  )
}

function FeatureCard({ icon: Icon, label, title, description }: { icon: LucideIcon; label: string; title: React.ReactNode; description: string }) {
  return (
    <GlowCard className="p-7 transition-transform hover:-translate-y-1">
      <div className="mb-5 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/5">
        <Icon size={20} className="text-orange-400" />
      </div>
      <div className="mb-2 text-sm font-semibold text-orange-400">{label}</div>
      <h3 className={headingClass('card', 'text-white')}><JaWrap>{title}</JaWrap></h3>
      <p className="mt-3 text-sm leading-relaxed text-white/55">{description}</p>
    </GlowCard>
  )
}

function Ctas({ position }: { position: 'hero' | 'footer' }) {
  return (
    <>
      <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
        <Link
          href={APP_HREF}
          onClick={() => sendGAEvent('event', 'tool_cta_click', { tool: 'vision-map', position, destination: 'app' })}
          className={ctaClass({ size: 'l', variant: 'primary', className: 'gap-2' })}
        >
          登録なしで作る <ArrowRight size={18} />
        </Link>
        <Link
          href="/document?from=tool_vision-map"
          onClick={() => sendGAEvent('event', 'tool_doc_click', { tool: 'vision-map', position })}
          className={ctaClass({ size: 'l', variant: 'outline' })}
        >
          サービス資料を見る
        </Link>
      </div>
      <p className="mx-auto mt-4 max-w-2xl text-sm text-white/70">PDF の保存には無料の登録が必要です。審査の完了を待たずに保存できます。</p>
    </>
  )
}

export default function VisionMapLandingPage() {
  return (
    <div className="min-h-screen bg-[#08080a] text-white">
      <ToolJsonLd
        name="ビジョンマップ"
        description="ミッション・ビジョン・バリュー・行動指針を貼り付けるだけで、掲示や配布に使えるA3の1枚の図にまとめる無料ツール。登録なしで作れて、無料登録でPDFを保存できる。"
        path="/tools/vision-map"
        faqItems={FAQ_ITEMS}
      />
      <Nav />

      {/* ヒーロー＋見本を1枚の背景（ツールカードと同じ色）で覆う */}
      <div className="relative" style={{ background: 'linear-gradient(145deg,#f97316 0%,#be123c 48%,#1e1b4b 90%)' }}>
        <div className="pointer-events-none absolute inset-0 bg-black/35" />
        <section className="relative overflow-hidden px-6 pt-32 pb-14 text-center md:pt-40">
          <div className="relative mx-auto max-w-5xl">
            <p className="mb-7 text-sm text-white">理念を、毎日目に入る1枚に。</p>
            <h1 className={headingClass('display', 'md:whitespace-nowrap')}><JaWrap>ビジョンマップ</JaWrap></h1>
            <p className="mx-auto mt-7 max-w-2xl text-lg text-white/85 md:text-xl">
              ミッション・ビジョン・バリュー・行動指針を貼るだけ。
              <br className="hidden sm:block" />
              毎日の行動が、どんな未来につながるのかを1枚の図で見せます。
            </p>
            <Ctas position="hero" />
          </div>
        </section>
        <section className="relative px-6 pb-20" aria-label="見本">
          <div className="mx-auto max-w-4xl"><SampleMap /></div>
        </section>
      </div>

      <section className="px-6 pt-20 pb-16">
        <div className="mx-auto max-w-6xl">
          <h2 className={headingClass('section', 'mb-8 text-center')}><JaWrap>ビジョンマップとは？</JaWrap></h2>
          <div className="grid gap-5 md:grid-cols-3">
            {CONCEPT_CARDS.map((card) => <FeatureCard key={card.label} {...card} />)}
          </div>
        </div>
      </section>

      <section className="px-6 py-16">
        <div className="mx-auto max-w-5xl">
          <h2 className={headingClass('section', 'mb-12 text-center')}><JaWrap>3つの手順でできあがる</JaWrap></h2>
          <ol className="flex flex-col gap-6 md:flex-row md:gap-10">
            {STEPS.map((step, i) => (
              <li key={step.title} className="flex items-start gap-4 md:flex-1 md:flex-col md:items-center md:gap-3 md:text-center">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-sm font-bold text-black">{i + 1}</span>
                <div>
                  <h3 className={headingClass('cardSm', 'text-white')}><JaWrap>{step.title}</JaWrap></h3>
                  <p className="mt-1 text-sm leading-relaxed text-white/60">{step.description}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="px-6 py-16">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {HIGHLIGHTS.map((item) => (
            <FeatureCard key={item.label} {...item} title={<>{item.title[0]}<br />{item.title[1]}</>} />
          ))}
        </div>
      </section>

      {/* まだ言葉が無い会社の受け皿 */}
      <section className="px-6 py-10">
        <GlowCard className="mx-auto max-w-4xl p-8 text-center">
          <h2 className={headingClass('card', 'text-white')}><JaWrap>理念や行動指針が、まだ無いときは</JaWrap></h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-white/65">
            言葉づくりから始める会社には、運営会社の ID INC. がお手伝いします。
          </p>
          <Link
            href="/contact"
            onClick={() => sendGAEvent('event', 'vision_map_contact_click', {})}
            className={ctaClass({ size: 'm', variant: 'outline', className: 'mt-6' })}
          >
            理念づくりを相談する
          </Link>
        </GlowCard>
      </section>

      <section className="px-6 py-16">
        <div className="mx-auto max-w-3xl">
          <h2 className={headingClass('section', 'mb-8 text-center')}><JaWrap>よくある質問</JaWrap></h2>
          <div className="space-y-3">
            {FAQ_ITEMS.map((item) => (
              <details key={item.q} className="group rounded-2xl border border-white/10 bg-white/[0.03] p-5 transition-colors open:bg-white/[0.05]">
                <summary className="flex cursor-pointer items-start justify-between gap-4 text-base font-semibold text-white [&::-webkit-details-marker]:hidden">
                  <span>{item.q}</span>
                  <Plus size={18} className="mt-0.5 flex-shrink-0 text-white/50 transition-transform group-open:rotate-45" />
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-white/70">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="px-6 py-24">
        <div className="mx-auto max-w-5xl">
          <div
            className="relative overflow-hidden rounded-[2rem] border border-white/10 px-8 py-20 text-center"
            style={{ background: 'radial-gradient(80% 120% at 50% 0%, rgba(234,88,12,0.35) 0%, rgba(8,8,10,0) 60%), #0d0d11' }}
          >
            <div className="mb-7 inline-flex flex-wrap items-center justify-center gap-4 text-sm text-white/70">
              {['作るのは登録なし', '回数制限なし', 'クレジットカード不要'].map((t) => (
                <span key={t} className="inline-flex items-center gap-1.5"><CheckCircle2 size={14} className="text-orange-400" /> {t}</span>
              ))}
            </div>
            <h2 className={headingClass('section', 'text-balance')}><JaWrap>理念を、壁に貼れる1枚にする</JaWrap></h2>
            <Ctas position="footer" />
          </div>
        </div>
      </section>

      {/* 資料請求の常駐バナー（ツール本体には出さないため、app/tools/layout.tsx ではなくLPにだけ置く） */}
      <DocumentFloatingCta />
      <Footer />
    </div>
  )
}
