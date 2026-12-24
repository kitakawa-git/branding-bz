'use client'

// 手2: 型を選ぶ（型・色・書体・ロゴ）
import { useMemo, useRef, useState } from 'react'
import { ImagePlus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { FieldHeading } from '@/components/shared/FieldHeading'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { VISION_MAP_FONTS, resolveMapFont, type FontMetrics } from '@/lib/vision-map/fonts'
import type { Overflow } from '@/lib/vision-map/layout'
import { logoFromBlob } from '@/lib/vision-map/logo'
import { isHexColor, type VisionMapData, type VisionMapLayoutId } from '@/lib/vision-map/types'
import { JourneyFields } from './JourneyFields'
import { useVisionMapPage } from './useVisionMapPage'
import { VisionMapSvg } from './VisionMapSvg'

export const LAYOUTS: { id: VisionMapLayoutId; name: string; description: string }[] = [
  { id: 'A', name: '行動からたどる', description: '毎日の行動から、問いをたどって未来へつなぐ。朝礼や研修で説明しやすい形。' },
  { id: 'B', name: '3列で並べる', description: 'ビジョン・ミッション・行動を横に並べて読む。説明文が多いときに。' },
  { id: 'C', name: '中心へ向かう', description: '真ん中にビジョン、外側に行動。遠くからでも目に入る、掲示向きの形。バリューと行動指針の説明文は載りません。' },
  { id: 'D', name: '未来への道のり', description: 'いまの行動から、中期ビジョンを通ってビジョンへ続く道。先の見通しを話すときに。行動指針の説明文は載りません。' },
]

export function LayoutStep({ map, shown, onChange, metrics, fontFamily, branded, placeholders, overflows }: {
  map: VisionMapData
  /** 実際に描く内容（言葉がまだ無いときは見本） */
  shown: VisionMapData
  onChange: (patch: Partial<VisionMapData>) => void
  metrics: FontMetrics | null
  fontFamily: string
  branded: boolean
  placeholders: boolean
  overflows: Overflow[]
}) {
  return (
    <div className="space-y-6">
      <div role="radiogroup" aria-label="型" className="mx-auto grid max-w-5xl gap-4 sm:grid-cols-2">
        {LAYOUTS.map((l) => (
          <LayoutCard
            key={l.id} layout={l} selected={map.layout === l.id} onSelect={() => onChange({ layout: l.id })}
            map={shown} metrics={metrics} fontFamily={fontFamily} branded={branded} placeholders={placeholders}
          />
        ))}
      </div>

      {map.layout === 'D' && (
        <JourneyFields
          map={map} onChange={onChange} overflows={overflows}
          className="grid gap-x-8 rounded-xl border bg-[hsl(0_0%_97%)] px-5 pb-5 md:grid-cols-2"
        />
      )}

      <div className="grid gap-x-8 rounded-xl border bg-[hsl(0_0%_97%)] p-5 md:grid-cols-3">
        <div>
          <FieldHeading className="mb-3 mt-0">色</FieldHeading>
          <div className="space-y-3">
            <ColorField label="メインの色" value={map.mainColor} onChange={(mainColor) => onChange({ mainColor })} />
            <ColorField label="差し色" value={map.accentColor} onChange={(accentColor) => onChange({ accentColor })} />
          </div>
        </div>
        <div>
          <FieldHeading className="mb-3 md:mt-0">書体</FieldHeading>
          <select
            aria-label="書体"
            value={resolveMapFont(map.font)}
            onChange={(e) => onChange({ font: e.target.value })}
            className="h-11 w-full rounded-md border border-input bg-white px-3 text-base md:text-sm"
          >
            {VISION_MAP_FONTS.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
          </select>
        </div>
        <LogoField logo={map.logo} onChange={(logo) => onChange({ logo })} />
      </div>
    </div>
  )
}

function LayoutCard({ layout, selected, onSelect, map, metrics, fontFamily, branded, placeholders }: {
  layout: (typeof LAYOUTS)[number]
  selected: boolean
  onSelect: () => void
  map: VisionMapData
  metrics: FontMetrics | null
  fontFamily: string
  branded: boolean
  placeholders: boolean
}) {
  const own = useMemo(() => ({ ...map, layout: layout.id }), [map, layout.id])
  const page = useVisionMapPage(own, metrics, { branded, placeholders })
  const over = page?.overflows.length ?? 0
  return (
    <button
      type="button" role="radio" aria-checked={selected} onClick={onSelect}
      className={`flex flex-col rounded-xl border-2 bg-background p-3 text-left transition-colors ${selected ? 'border-ds-app-accent' : 'border-border hover:border-gray-400'}`}
    >
      {page
        ? <VisionMapSvg page={page} fontFamily={fontFamily} logoSrc={map.logo?.src ?? null} label={`${layout.name}の型で組んだビジョンマップ`} className="w-full rounded border border-border" />
        : <Skeleton className="aspect-[1.414] w-full" />}
      <span className="mt-3 flex items-center gap-2 text-base font-bold">
        <span className={`flex size-5 shrink-0 items-center justify-center rounded-full border-2 ${selected ? 'border-ds-app-accent' : 'border-gray-300'}`}>
          {selected && <span className="size-2.5 rounded-full bg-ds-app-accent" />}
        </span>
        {layout.name}
      </span>
      <span className="mt-1 text-sm leading-relaxed text-gray-600">{layout.description}</span>
      {over > 0 && <span className="mt-1 text-sm font-bold text-red-600">入りきらない言葉が{over}か所</span>}
    </button>
  )
}

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const [text, setText] = useState(value.toUpperCase())
  // 外から値が変わったとき（ピッカー・登録済みの色の読み込み）は、入力欄をそろえる
  const [prev, setPrev] = useState(value)
  if (prev !== value) {
    setPrev(value)
    setText(value.toUpperCase())
  }
  const commit = () => {
    const v = text.trim().startsWith('#') ? text.trim() : `#${text.trim()}`
    if (isHexColor(v)) onChange(v.toLowerCase())
    else setText(value.toUpperCase())
  }
  return (
    <div>
      <span className="mb-1 block text-sm text-gray-600">{label}</span>
      <div className="flex items-center gap-2">
        <input
          type="color" aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}
          className="h-11 w-14 shrink-0 cursor-pointer rounded-md border border-input bg-white p-1"
        />
        <Input
          aria-label={`${label}（HEX）`} value={text} maxLength={7} className="h-11 min-w-0 flex-1"
          onChange={(e) => setText(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => e.key === 'Enter' && commit()}
        />
      </div>
    </div>
  )
}

function LogoField({ logo, onChange }: { logo: VisionMapData['logo']; onChange: (logo: VisionMapData['logo']) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const pick = async (file: File | undefined) => {
    if (!file) return
    const next = await logoFromBlob(file)
    if (next) onChange(next)
    else toast.error('この画像は読み込めませんでした。PNG・JPG・SVG のロゴを選んでください')
  }
  return (
    <div>
      <FieldHeading optional className="mb-3 md:mt-0">ロゴ</FieldHeading>
      <input
        ref={input} type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="hidden"
        onChange={(e) => {
          void pick(e.target.files?.[0])
          e.target.value = ''
        }}
      />
      {logo && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logo.src} alt="選んだロゴ" className="mb-3 h-16 max-w-full rounded-md border border-border bg-white object-contain p-2" />
      )}
      <div className="flex gap-2">
        <Button type="button" variant="outline" className="h-11" onClick={() => input.current?.click()}>
          <ImagePlus size={16} />{logo ? '入れ替える' : 'ロゴを選ぶ'}
        </Button>
        {logo && (
          <Button type="button" variant="outline" size="icon" aria-label="ロゴを外す" onClick={() => onChange(null)} className="size-11 border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive">
            <Trash2 size={16} />
          </Button>
        )}
      </div>
      <p className="mt-2 text-sm text-muted-foreground">ロゴが無いときは、会社名を入れます。</p>
    </div>
  )
}
