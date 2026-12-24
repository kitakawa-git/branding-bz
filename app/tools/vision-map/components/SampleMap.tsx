'use client'

// 紹介ページの見本。本体と同じ組み方で、4つの型をその場で切り替えて見せる。
import { useMemo, useState } from 'react'
import { sampleVisionMap } from '@/lib/vision-map/sample'
import { DEFAULT_MAP_FONT } from '@/lib/vision-map/fonts'
import type { VisionMapLayoutId } from '@/lib/vision-map/types'
import { LAYOUTS } from '../app/components/LayoutStep'
import { useMapFont, useVisionMapPage } from '../app/components/useVisionMapPage'
import { VisionMapSvg } from '../app/components/VisionMapSvg'

export function SampleMap() {
  const [layout, setLayout] = useState<VisionMapLayoutId>('A')
  const map = useMemo(() => ({ ...sampleVisionMap(), layout }), [layout])
  const { metrics, fontFamily } = useMapFont(DEFAULT_MAP_FONT)
  const page = useVisionMapPage(map, metrics, { branded: false, placeholders: false })
  const current = LAYOUTS.find((l) => l.id === layout)!
  return (
    <div>
      <div className="mb-4 flex flex-wrap justify-center gap-2" role="group" aria-label="見本の型">
        {LAYOUTS.map((l) => (
          <button
            key={l.id} type="button" aria-pressed={l.id === layout} onClick={() => setLayout(l.id)}
            className={`h-11 rounded-full border px-5 text-sm font-semibold transition-colors ${l.id === layout ? 'border-white bg-white text-black' : 'border-white/30 bg-black/20 text-white hover:bg-white/10'}`}
          >
            {l.name}
          </button>
        ))}
      </div>
      <div className="aspect-[1190.55/841.89] w-full overflow-hidden rounded-xl bg-white shadow-2xl">
        {page && <VisionMapSvg page={page} fontFamily={fontFamily} logoSrc={null} label={`ビジョンマップの見本（${current.name}）`} className="block w-full" />}
      </div>
      <p className="mt-4 text-center text-sm leading-relaxed text-white/75">{current.description}</p>
      <p className="mt-1 text-center text-sm text-white/60">見本の会社と言葉は架空のものです。</p>
    </div>
  )
}
