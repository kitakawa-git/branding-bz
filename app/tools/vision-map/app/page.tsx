'use client'

// ビジョンマップ 本体。言葉を入れる → 型を選ぶ → PDF にする。
// 作るところまではログイン不要。AI は使わず、構築ツールの月次回数にも数えない。
// 入力はこのブラウザに残し、サーバーには保存しない（反映を選んだときだけ、ブランド方針に書き込む）。
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { sendGAEvent } from '@next/third-parties/google'
import { toast } from 'sonner'
import { useAppAuth } from '@/components/providers/AppAuthProvider'
import { StepProgressBar } from '@/components/shared/StepProgressBar'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { loadVisionMapDraft, saveVisionMapDraft } from '@/lib/vision-map/draft'
import { logoFromUrl } from '@/lib/vision-map/logo'
import { applyRegistered } from '@/lib/vision-map/prefill'
import { sampleVisionMap } from '@/lib/vision-map/sample'
import { emptyVisionMap, isBlankVisionMap, type VisionMapData } from '@/lib/vision-map/types'
import { ExportStep } from './components/ExportStep'
import { LayoutStep } from './components/LayoutStep'
import { useMapFont, useVisionMapPage } from './components/useVisionMapPage'
import { useRegistered, type Registered } from './components/useRegistered'
import { VisionMapSvg } from './components/VisionMapSvg'
import { WordsStep } from './components/WordsStep'

const STEPS = [{ label: '言葉を入れる' }, { label: '型を選ぶ' }, { label: 'PDFにする' }]
const HEADINGS = [
  { title: '言葉を入れる', description: '決まっている言葉を貼るだけです。あとから何度でも直せます。' },
  { title: '型を選ぶ', description: '入れた言葉はそのままで、いつでも切り替えられます。' },
  { title: 'PDF にする', description: '仕上がりを確かめて、保存します。' },
]

export default function VisionMapAppPage() {
  const { user, loading } = useAppAuth()
  if (loading) {
    return (
      <div className="mx-auto max-w-7xl space-y-4 px-5 py-8">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-96 w-full rounded-xl" />
      </div>
    )
  }
  return <Editor userId={user?.id ?? null} />
}

/** 何も入れていないときは、選んだ型・色・書体で見本を見せる */
function sampleFor(map: VisionMapData): VisionMapData {
  const base = emptyVisionMap()
  const sample = sampleVisionMap()
  return {
    ...sample,
    layout: map.layout,
    font: map.font,
    logo: map.logo,
    company: map.company || sample.company,
    mainColor: map.mainColor === base.mainColor ? sample.mainColor : map.mainColor,
    accentColor: map.accentColor === base.accentColor ? sample.accentColor : map.accentColor,
  }
}

function Editor({ userId }: { userId: string | null }) {
  // ログインの確認が済んでから描くので、サーバー側の描画とは食い違わない
  const [map, setMap] = useState<VisionMapData>(() => loadVisionMapDraft(userId) ?? emptyVisionMap())
  const [step, setStep] = useState(() => {
    const n = Number(new URLSearchParams(window.location.search).get('step'))
    // 下書きが無いのに途中の手順を開くと、見本しか出ない
    return (n === 2 || n === 3) && !isBlankVisionMap(map) ? n : 1
  })
  const { registered, setRows } = useRegistered(userId)
  const branded = !registered?.unbranded

  // ── 下書き ──
  const latest = useRef({ map, userId, dirty: false })
  useEffect(() => {
    latest.current.map = map
    // ログインが切れたあとも、会社の内容を持ち主なしの下書きにしない
    latest.current.userId = userId ?? latest.current.userId
  }, [map, userId])
  const flush = useCallback(() => {
    if (!latest.current.dirty) return
    latest.current.dirty = false
    saveVisionMapDraft(latest.current.map, latest.current.userId)
  }, [])
  useEffect(() => {
    const id = setTimeout(flush, 500)
    return () => clearTimeout(id)
  }, [map, flush])
  useEffect(() => {
    window.addEventListener('pagehide', flush)
    return () => {
      window.removeEventListener('pagehide', flush)
      flush()
    }
  }, [flush])

  const started = useRef(false)
  const change = useCallback((patch: Partial<VisionMapData>) => {
    if (!started.current) {
      started.current = true
      sendGAEvent('event', 'vision_map_start', {})
    }
    if (patch.layout) sendGAEvent('event', 'vision_map_type', { layout: patch.layout })
    latest.current.dirty = true
    setMap((m) => ({ ...m, ...patch }))
  }, [])

  // ── 登録済みの内容 ──
  const loadRegistered = useCallback(async (reg: Registered, notify: boolean) => {
    if (!reg.company) return
    const { company, rows } = reg
    const logo = company.logoUrl ? await logoFromUrl(company.logoUrl) : null
    latest.current.dirty = true
    const before = latest.current.map
    setMap((m) => applyRegistered(m, company, rows, logo))
    if (notify) {
      toast.success('登録済みの内容を読み込みました', {
        action: { label: '元に戻す', onClick: () => { latest.current.dirty = true; setMap(before) } },
      })
    }
  }, [])
  // 何も入れていなければ、登録済みの内容を自動で入れる。作りかけがあるときは、押されるまで触らない
  const autoLoaded = useRef(false)
  useEffect(() => {
    if (!registered || autoLoaded.current) return
    autoLoaded.current = true
    if (isBlankVisionMap(latest.current.map)) void loadRegistered(registered, false)
  }, [registered, loadRegistered])

  // ── 紙面 ──
  const blank = isBlankVisionMap(map)
  const shown = useMemo(() => (blank ? sampleFor(map) : map), [blank, map])
  const deferred = useDeferredValue(shown)
  const { metrics, fontFamily } = useMapFont(map.font)
  const placeholders = !blank && step !== 3
  const page = useVisionMapPage(deferred, metrics, { branded, placeholders })
  const overflows = blank || !page ? [] : page.overflows

  const go = (next: number) => {
    setStep(next)
    window.history.replaceState(null, '', `/tools/vision-map/app${next > 1 ? `?step=${next}` : ''}`)
    window.scrollTo({ top: 0 })
  }
  const reset = () => {
    const before = map
    latest.current.dirty = true
    setMap(emptyVisionMap())
    toast('入力を消しました', { action: { label: '元に戻す', onClick: () => { latest.current.dirty = true; setMap(before) } } })
  }

  const preview = (
    <div className="relative">
      {page ? (
        <VisionMapSvg
          page={page} fontFamily={fontFamily} logoSrc={deferred.logo?.src ?? null} showMarks={!blank}
          label={blank ? 'ビジョンマップの見本' : 'ビジョンマップのプレビュー'}
          className="w-full rounded-md border border-border bg-white shadow-sm"
        />
      ) : (
        <Skeleton className="aspect-[1.414] w-full" />
      )}
      {blank && page && (
        <span className="absolute -top-3 right-3 rounded-full bg-gray-900/85 px-3 py-1 text-xs font-bold text-white">見本（架空の会社）</span>
      )}
    </div>
  )

  return (
    <div className="mx-auto max-w-7xl px-5 pt-8">
      <div className="mx-auto mb-8 max-w-2xl"><StepProgressBar steps={STEPS} currentStep={step} /></div>
      <h1 className="mb-1 text-2xl font-bold text-foreground">{HEADINGS[step - 1].title}</h1>
      <p className="mb-6 text-sm text-muted-foreground">{HEADINGS[step - 1].description}</p>

      {step === 1 && (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div className="order-2 min-w-0 lg:order-1">
            {(registered?.company || !blank) && (
              <div className="mb-3 flex flex-wrap gap-2">
                {registered?.company && (
                  <Button type="button" variant="outline" className="h-11" onClick={() => void loadRegistered(registered, true)}>登録済みの内容を読み込む</Button>
                )}
                {!blank && <Button type="button" variant="ghost" className="h-11 text-gray-600" onClick={reset}>入力を消す</Button>}
              </div>
            )}
            <WordsStep map={map} onChange={change} overflows={overflows} />
          </div>
          <div className="order-1 min-w-0 lg:order-2">
            <div className="lg:sticky lg:top-20">
              {preview}
              <p className="mt-2 text-sm text-muted-foreground">
                {blank ? '言葉を入れると、この見本があなたの会社のビジョンマップに変わります。' : '入れた言葉は、このブラウザにだけ残ります。文字は自動で縮みません。入りきらないときは、削る字数をお知らせします。'}
              </p>
            </div>
          </div>
        </div>
      )}

      {step === 2 && (
        <LayoutStep map={map} shown={deferred} onChange={change} metrics={metrics} fontFamily={fontFamily} branded={branded} placeholders={placeholders} overflows={overflows} />
      )}

      {step === 3 && (
        <div className="mx-auto max-w-5xl space-y-6">
          {preview}
          <ExportStep
            map={map} page={page} loggedIn={!!userId} registered={registered}
            onRows={setRows} onGoWords={() => go(1)}
            onLeave={() => { latest.current.dirty = true; flush() }}
          />
        </div>
      )}

      <div className="sticky bottom-0 z-10 -mx-5 mt-8 border-t border-border bg-background/80 px-5 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-2xl justify-between gap-3">
          {step > 1 ? <Button type="button" variant="outline" className="h-12 rounded-full px-8 text-base" onClick={() => go(step - 1)}>戻る</Button> : <span />}
          {step < 3 && (
            <Button type="button" className="h-12 rounded-full px-8 text-base font-bold" onClick={() => go(step + 1)}>
              {step === 1 ? '型を選ぶ' : 'PDF にする'}
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
