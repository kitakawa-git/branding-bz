'use client'

// 会社のビジョン・バリューを、自分の夢の横に添える（参考表示）。
// 会社の夢と自分の夢を並べて見られるようにするのが目的。何も登録されていなければ出さない。
import { useEffect, useState } from 'react'
import { Building2 } from 'lucide-react'
import type { DreamBrandContext } from './types'

let cache: DreamBrandContext | null = null

export function useDreamBrandContext(): DreamBrandContext | null {
  const [ctx, setCtx] = useState<DreamBrandContext | null>(cache)
  useEffect(() => {
    if (cache) return
    let cancelled = false
    fetch('/api/dream/brand-context')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (cancelled || !d) return
        cache = d
        setCtx(d)
      })
      .catch(() => {})
    return () => { cancelled = true }
  }, [])
  return ctx
}

export function CompanyVisionNote({ ctx }: { ctx: DreamBrandContext | null }) {
  if (!ctx || (!ctx.visionCopy && ctx.values.length === 0)) return null
  return (
    <div className="rounded-xl border bg-white px-4 py-3">
      <p className="mb-1 flex items-center gap-2 text-sm font-semibold text-muted-foreground">
        <Building2 size={16} />
        会社のビジョン
      </p>
      {ctx.visionCopy && <p className="m-0 text-base font-bold text-foreground">{ctx.visionCopy}</p>}
      {ctx.values.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-2">
          {ctx.values.map((v) => (
            <span key={v} className="rounded-full border bg-[hsl(0_0%_97%)] px-3 py-1 text-sm text-foreground">
              {v}
            </span>
          ))}
        </div>
      )}
      <p className="mt-2 mb-0 text-sm text-muted-foreground">
        自分の夢と会社の夢が重なるところを探すと、毎日の仕事が夢への一歩になります。
      </p>
    </div>
  )
}
