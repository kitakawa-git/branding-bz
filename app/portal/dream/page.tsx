'use client'

// 夢実現シート 一覧（ポータル・本人のシートだけ）
// 9×9 の目標展開シートで、自分の夢を8つの柱と64の行動に分けて書き出す。
// シートは本人にしか見えない（管理者・他の社員には見せない）。
import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Plus, Grid3x3, Lock, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { countDoneActions, countFilledActions, countFilledPillars } from '@/lib/dream/sheet'
import { CompanyVisionNote, useDreamBrandContext } from './_components/CompanyVisionNote'
import type { DreamSheet } from './_components/types'

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('ja-JP', { year: 'numeric', month: '2-digit', day: '2-digit' })
  } catch {
    return ''
  }
}

export default function PortalDreamListPage() {
  const router = useRouter()
  const brand = useDreamBrandContext()
  const [sheets, setSheets] = useState<DreamSheet[] | null>(null)
  const [error, setError] = useState('')
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    let cancelled = false
    fetch('/api/dream/sheets')
      .then(async (r) => {
        const d = await r.json().catch(() => ({}))
        if (cancelled) return
        if (!r.ok) {
          setError(d.error || 'シートの取得に失敗しました')
          setSheets([])
          return
        }
        setSheets(d.sheets || [])
      })
      .catch(() => {
        if (!cancelled) {
          setError('シートの取得に失敗しました')
          setSheets([])
        }
      })
    return () => { cancelled = true }
  }, [])

  const handleCreate = useCallback(async () => {
    setCreating(true)
    try {
      const res = await fetch('/api/dream/sheets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      })
      const d = await res.json().catch(() => ({}))
      if (!res.ok) {
        toast.error(d.error || 'シートの作成に失敗しました')
        setCreating(false)
        return
      }
      router.push(`/portal/dream/${d.sheet.id}`)
    } catch {
      toast.error('シートの作成に失敗しました')
      setCreating(false)
    }
  }, [router])

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-5 pt-4 pb-10">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="m-0 text-base text-foreground sm:text-sm">
            叶えたい夢を真ん中に置き、8つの柱と64の行動に分けて書き出します。
          </p>
          <p className="mt-1 mb-0 flex items-center gap-1.5 text-sm text-muted-foreground">
            <Lock size={14} />
            シートはあなたにしか見えません
          </p>
        </div>
        <Button onClick={handleCreate} disabled={creating} className="h-11 gap-2 px-5">
          <Plus size={18} />
          {creating ? '作成中…' : '新しいシートを作る'}
        </Button>
      </div>

      <CompanyVisionNote ctx={brand} />

      {error && <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">{error}</div>}

      {sheets === null ? (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : sheets.length === 0 && !error ? (
        <Card className="border bg-[hsl(0_0%_97%)] shadow-none">
          <CardContent className="p-6 pb-8 text-center">
            <Grid3x3 size={44} strokeWidth={1.5} className="mx-auto mb-3 text-muted-foreground" />
            <h2 className="mb-1 text-base font-bold text-foreground">まだシートがありません</h2>
            <p className="mb-4 text-sm text-muted-foreground">
              夢を1つ決めるところから始めましょう。柱と行動は AI が一緒に考えます。
            </p>
            <Button onClick={handleCreate} disabled={creating} className="h-11 gap-2 px-5">
              <Plus size={18} />
              最初のシートを作る
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {sheets.map((s) => {
            const filled = countFilledActions(s.pillars)
            const done = countDoneActions(s.pillars)
            return (
              <Link key={s.id} href={`/portal/dream/${s.id}`} className="block no-underline">
                <Card className="border bg-[hsl(0_0%_97%)] shadow-none transition-shadow hover:shadow-md">
                  <CardContent className="flex items-center gap-4 p-4">
                    <div className="min-w-0 flex-1">
                      <p className="m-0 truncate text-base font-bold text-foreground">
                        {s.title.trim() || '（夢が未入力のシート）'}
                      </p>
                      <p className="mt-1 mb-0 text-sm text-muted-foreground">
                        柱 {countFilledPillars(s.pillars)}/8 ・ 行動 {filled}/64 ・ 達成 {done}
                        {s.deadline.trim() ? ` ・ ${s.deadline.trim()}まで` : ''}
                      </p>
                      <p className="mt-0.5 mb-0 text-sm text-muted-foreground">更新 {formatDate(s.updated_at)}</p>
                    </div>
                    {filled > 0 && (
                      <div className="hidden w-28 sm:block" aria-hidden>
                        <div className="h-2 overflow-hidden rounded-full bg-gray-200">
                          <div className="h-full bg-ds-app-accent" style={{ width: `${Math.round((done / filled) * 100)}%` }} />
                        </div>
                        <p className="mt-1 mb-0 text-right text-sm text-muted-foreground">
                          {Math.round((done / filled) * 100)}%
                        </p>
                      </div>
                    )}
                    <ChevronRight size={20} className="text-muted-foreground" />
                  </CardContent>
                </Card>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
