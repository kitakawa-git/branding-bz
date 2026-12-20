'use client'

// 夢実現シート 編集（ポータル・本人のシートだけ）
//   ① 中心の夢を書く
//   ② 夢を支える8つの柱を書く（AIで提案できる）
//   ③ 柱ごとに8つの行動を書く（AIで提案できる）＋達成したらチェック
//   全体を見る＝9×9 の全体図。マスを押すとその柱の編集へ移る
// 入力は1秒ごとにまとめて自動保存する。
import { useCallback, useEffect, useRef, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { ArrowLeft, Download, Loader2, PenLine, Grid3x3, Trash2, Check, CloudOff } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { AutoResizeTextarea } from '@/components/ui/auto-resize-textarea'
import { AIButton } from '@/components/shared/AIButton'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { cn } from '@/lib/utils'
import {
  ACTION_COUNT,
  PILLAR_COUNT,
  countDoneActions,
  countFilledActions,
  countFilledPillars,
  fillSlots,
  normalizePillars,
  type DreamPillar,
} from '@/lib/dream/sheet'
import { BlockEditor } from '../_components/BlockEditor'
import { DreamGrid } from '../_components/DreamGrid'
import { CompanyVisionNote, useDreamBrandContext } from '../_components/CompanyVisionNote'
import type { DreamSheet } from '../_components/types'

type SaveState = 'saved' | 'dirty' | 'saving' | 'error'
type View = 'write' | 'grid'
/** AI提案の上書き確認。空欄が無いときだけ出す */
type Confirm = { kind: 'pillars' } | { kind: 'actions'; pillar: number } | null

/** 画面の目安（DB側の上限は lib/dream/server の LIMITS） */
const CELL_MAX = 40

async function requestSuggest(body: Record<string, unknown>): Promise<string[]> {
  const res = await fetch('/api/dream/suggest', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const d = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(d.error || 'AI提案の取得に失敗しました')
  return (d.pillars || d.actions || []) as string[]
}

export default function PortalDreamEditPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const brand = useDreamBrandContext()

  const [sheet, setSheet] = useState<DreamSheet | null>(null)
  const [loadError, setLoadError] = useState('')
  const [saveState, setSaveState] = useState<SaveState>('saved')
  const [view, setView] = useState<View>('write')
  const [activePillar, setActivePillar] = useState(0)
  const [aiBusy, setAiBusy] = useState<string | null>(null) // 'pillars' | 'actions-<n>' | 'all'
  const [confirm, setConfirm] = useState<Confirm>(null)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [pdfLoading, setPdfLoading] = useState(false)

  const latestRef = useRef<DreamSheet | null>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const actionsRef = useRef<HTMLDivElement | null>(null)

  // 読み込み
  useEffect(() => {
    let cancelled = false
    fetch(`/api/dream/sheets/${id}`)
      .then(async (r) => {
        const d = await r.json().catch(() => ({}))
        if (cancelled) return
        if (!r.ok) {
          setLoadError(d.error || 'シートの取得に失敗しました')
          return
        }
        const s = { ...d.sheet, pillars: normalizePillars(d.sheet.pillars) } as DreamSheet
        latestRef.current = s
        setSheet(s)
      })
      .catch(() => !cancelled && setLoadError('シートの取得に失敗しました'))
    return () => { cancelled = true }
  }, [id])

  // 保存（最新の状態をまるごと送る）
  const save = useCallback(async (keepalive = false) => {
    const s = latestRef.current
    if (!s) return
    setSaveState('saving')
    try {
      const res = await fetch(`/api/dream/sheets/${s.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: s.title, why: s.why, deadline: s.deadline, pillars: s.pillars }),
        keepalive,
      })
      // 保存中にさらに書き換えられていたら、まだ未保存のまま
      if (latestRef.current !== s) return
      setSaveState(res.ok ? 'saved' : 'error')
    } catch {
      setSaveState('error')
    }
  }, [])

  const scheduleSave = useCallback(() => {
    setSaveState('dirty')
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => {
      timerRef.current = null
      save()
    }, 1000)
  }, [save])

  // 画面を離れるときに未保存があれば送る
  useEffect(() => () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      save(true)
    }
  }, [save])

  const update = useCallback((fn: (s: DreamSheet) => DreamSheet) => {
    setSheet((prev) => {
      if (!prev) return prev
      const next = fn(prev)
      latestRef.current = next
      return next
    })
    scheduleSave()
  }, [scheduleSave])

  const setPillars = useCallback((fn: (p: DreamPillar[]) => DreamPillar[]) => {
    update((s) => ({ ...s, pillars: fn(s.pillars) }))
  }, [update])

  const setPillarTitle = (i: number, v: string) =>
    setPillars((ps) => ps.map((p, k) => (k === i ? { ...p, title: v } : p)))

  const setAction = (pi: number, ai: number, v: string) =>
    setPillars((ps) => ps.map((p, k) => {
      if (k !== pi) return p
      const actions = p.actions.map((a, j) => (j === ai ? v : a))
      // 行動を消したら達成チェックも外す
      const done = p.done.map((d, j) => (j === ai && !v.trim() ? false : d))
      return { ...p, actions, done }
    }))

  const toggleDone = (pi: number, ai: number) =>
    setPillars((ps) => ps.map((p, k) =>
      k === pi ? { ...p, done: p.done.map((d, j) => (j === ai ? !d : d)) } : p))

  // ── AI 提案 ──────────────────────────────
  const suggestPillars = useCallback(async (overwrite: boolean) => {
    const s = latestRef.current
    if (!s) return
    const empty = s.pillars.filter((p) => !p.title.trim()).length
    setAiBusy('pillars')
    try {
      const list = await requestSuggest({
        mode: 'pillars',
        dream: s,
        // 上書きするときは既存の柱を「決まっているもの」として渡さない
        pillars: overwrite ? normalizePillars([]) : s.pillars,
        count: overwrite ? PILLAR_COUNT : empty,
      })
      setPillars((ps) => {
        const titles = fillSlots(ps.map((p) => p.title), list, overwrite)
        return ps.map((p, i) => ({ ...p, title: titles[i] }))
      })
      toast.success('柱の候補を入れました。自分の言葉に直して使ってください')
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'AI提案の取得に失敗しました')
    } finally {
      setAiBusy(null)
    }
  }, [setPillars])

  // 1つの柱の行動を提案して差し込む（一括のときも使う）
  const suggestActionsFor = useCallback(async (pi: number, overwrite: boolean) => {
    const s = latestRef.current
    if (!s) return
    const target = s.pillars[pi]
    const empty = target.actions.filter((a) => !a.trim()).length
    const pillarsForPrompt = overwrite
      ? s.pillars.map((p, k) => (k === pi ? { ...p, actions: Array(ACTION_COUNT).fill(''), done: Array(ACTION_COUNT).fill(false) } : p))
      : s.pillars
    const list = await requestSuggest({
      mode: 'actions',
      dream: s,
      pillars: pillarsForPrompt,
      pillarIndex: pi,
      count: overwrite ? ACTION_COUNT : empty,
    })
    setPillars((ps) => ps.map((p, k) => {
      if (k !== pi) return p
      const actions = fillSlots(p.actions, list, overwrite)
      // 書き換わったマスの達成チェックは外す
      const done = p.done.map((d, j) => d && actions[j] === p.actions[j])
      return { ...p, actions, done }
    }))
  }, [setPillars])

  const suggestActions = useCallback(async (pi: number, overwrite: boolean) => {
    setAiBusy(`actions-${pi}`)
    try {
      await suggestActionsFor(pi, overwrite)
      toast.success('行動の候補を入れました。できそうな形に直して使ってください')
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'AI提案の取得に失敗しました')
    } finally {
      setAiBusy(null)
    }
  }, [suggestActionsFor])

  // 柱が書かれていて、空欄の行動がある柱をまとめて埋める（既存の行動は消さない）
  const suggestAllActions = useCallback(async () => {
    const s = latestRef.current
    if (!s) return
    const targets = s.pillars
      .map((p, i) => ({ p, i }))
      .filter(({ p }) => p.title.trim() && p.actions.some((a) => !a.trim()))
      .map(({ i }) => i)
    if (targets.length === 0) {
      toast.info('空いているマスがありません')
      return
    }
    setAiBusy('all')
    const results = await Promise.allSettled(targets.map((i) => suggestActionsFor(i, false)))
    setAiBusy(null)
    const failed = results.filter((r) => r.status === 'rejected').length
    if (failed === 0) toast.success(`${targets.length}つの柱に行動の候補を入れました`)
    else toast.error(`${failed}つの柱で提案を取得できませんでした。もう一度お試しください`)
  }, [suggestActionsFor])

  // 空欄があれば空欄だけ埋める。空欄が無ければ上書きの確認を出す
  const onClickSuggestPillars = () => {
    if (!sheet) return
    if (sheet.pillars.some((p) => !p.title.trim())) suggestPillars(false)
    else setConfirm({ kind: 'pillars' })
  }
  const onClickSuggestActions = (pi: number) => {
    if (!sheet) return
    if (sheet.pillars[pi].actions.some((a) => !a.trim())) suggestActions(pi, false)
    else setConfirm({ kind: 'actions', pillar: pi })
  }

  // ── PDF・削除 ─────────────────────────────
  const handlePdf = async () => {
    setPdfLoading(true)
    try {
      if (timerRef.current) {
        clearTimeout(timerRef.current)
        timerRef.current = null
        await save()
      }
      const res = await fetch(`/api/dream/sheets/${id}/pdf`, { method: 'POST' })
      if (!res.ok) {
        const d = await res.json().catch(() => ({}))
        toast.error(d.error || 'PDF生成に失敗しました')
        return
      }
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `dream-sheet-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}.pdf`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } catch {
      toast.error('PDF生成に失敗しました')
    } finally {
      setPdfLoading(false)
    }
  }

  const handleDelete = async () => {
    setDeleting(true)
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
    const res = await fetch(`/api/dream/sheets/${id}`, { method: 'DELETE' }).catch(() => null)
    if (!res?.ok) {
      toast.error('削除に失敗しました')
      setDeleting(false)
      return
    }
    toast.success('シートを削除しました')
    router.push('/portal/dream')
  }

  const selectPillarFromGrid = (pi: number) => {
    setActivePillar(pi)
    setView('write')
    requestAnimationFrame(() => actionsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }

  // ── 描画 ────────────────────────────────
  if (loadError) {
    return (
      <div className="mx-auto max-w-4xl px-5 pt-4 pb-10">
        <Card className="border bg-[hsl(0_0%_97%)] shadow-none">
          <CardContent className="py-16 text-center">
            <p className="m-0 text-[15px] text-muted-foreground">{loadError}</p>
            <Button variant="outline" className="mt-4 h-11" onClick={() => router.push('/portal/dream')}>
              一覧へ戻る
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (!sheet) {
    return (
      <div className="mx-auto max-w-4xl space-y-6 px-5 pt-4 pb-10">
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    )
  }

  const hasDream = !!sheet.title.trim()
  const pillar = sheet.pillars[activePillar]
  const filledPillars = countFilledPillars(sheet.pillars)
  const filledActions = countFilledActions(sheet.pillars)
  const doneActions = countDoneActions(sheet.pillars)
  const busy = aiBusy !== null

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-5 pt-4 pb-10">
      {/* 上部: 戻る・保存状態・出力 */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="ghost" className="-ml-3 h-11 gap-1.5 px-3 text-muted-foreground" onClick={() => router.push('/portal/dream')}>
          <ArrowLeft size={18} />
          一覧へ
        </Button>
        <div className="flex items-center gap-2">
          <SaveIndicator state={saveState} onRetry={() => save()} />
          <Button variant="outline" className="h-11 gap-2" onClick={handlePdf} disabled={pdfLoading || !hasDream}>
            {pdfLoading ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
            PDF
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label="シートを削除"
            className="size-11 border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
            onClick={() => setDeleteOpen(true)}
          >
            <Trash2 size={16} />
          </Button>
        </div>
      </div>

      {/* ① 中心の夢 */}
      <section className="rounded-2xl border bg-[hsl(0_0%_97%)] p-4">
        <h2 className="mt-0 mb-3 text-base font-bold text-foreground">① 叶えたい夢</h2>
        <div className="space-y-4">
          <div>
            <label htmlFor="dream-title" className="mb-1.5 block text-sm font-semibold text-foreground">
              夢 <span className="text-sm font-normal text-red-500">*</span>
            </label>
            <Input
              id="dream-title"
              value={sheet.title}
              onChange={(e) => update((s) => ({ ...s, title: e.target.value }))}
              placeholder="例: 5年後、お客様から名指しで相談される専門家になる"
              maxLength={80}
              className="h-11 bg-white text-base md:text-base"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-[1fr_200px]">
            <div>
              <label htmlFor="dream-why" className="mb-1.5 block text-sm font-semibold text-foreground">
                なぜ叶えたいか <span className="text-sm font-normal text-gray-500">（任意）</span>
              </label>
              <AutoResizeTextarea
                id="dream-why"
                value={sheet.why}
                onChange={(e) => update((s) => ({ ...s, why: e.target.value }))}
                placeholder="例: 自分の経験で、同じ悩みを持つ人の役に立ちたいから"
                maxLength={400}
                rows={2}
                className="w-full resize-none rounded-md border bg-white px-3 py-2.5 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
            <div>
              <label htmlFor="dream-deadline" className="mb-1.5 block text-sm font-semibold text-foreground">
                いつまでに <span className="text-sm font-normal text-gray-500">（任意）</span>
              </label>
              <Input
                id="dream-deadline"
                value={sheet.deadline}
                onChange={(e) => update((s) => ({ ...s, deadline: e.target.value }))}
                placeholder="例: 2030年3月"
                maxLength={40}
                className="h-11 bg-white text-base md:text-base"
              />
            </div>
          </div>
        </div>
      </section>

      <CompanyVisionNote ctx={brand} />

      {/* 表示の切り替え */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
        <div role="tablist" className="inline-flex self-start rounded-lg border bg-white p-1">
          {([
            { key: 'write', label: '書く', icon: PenLine },
            { key: 'grid', label: '全体を見る', icon: Grid3x3 },
          ] as const).map((t) => (
            <button
              key={t.key}
              role="tab"
              type="button"
              aria-selected={view === t.key}
              onClick={() => setView(t.key)}
              className={cn(
                'flex h-11 items-center gap-1.5 whitespace-nowrap rounded-md px-4 text-sm font-semibold transition-colors',
                view === t.key ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <t.icon size={16} />
              {t.label}
            </button>
          ))}
        </div>
        <p className="m-0 text-sm text-muted-foreground sm:text-right">
          柱 {filledPillars}/8 ・ 行動 {filledActions}/64 ・ 達成 {doneActions}
        </p>
      </div>

      {view === 'grid' ? (
        <section className="space-y-3">
          <DreamGrid dream={sheet} pillars={sheet.pillars} onSelectPillar={selectPillarFromGrid} />
          <p className="m-0 text-sm text-muted-foreground">マスを押すと、その柱の行動を書く画面に移ります。</p>
        </section>
      ) : (
        <>
          {/* ② 8つの柱 */}
          <section className="rounded-2xl border bg-[hsl(0_0%_97%)] p-4">
            <h2 className="m-0 text-base font-bold text-foreground">② 夢を支える8つの柱</h2>
            <p className="mt-0.5 mb-3 text-sm text-muted-foreground">夢を叶えるために必要な要素を8つ。能力・人・お金・健康・習慣など、違う角度から。</p>
            <div className="mb-3 flex flex-wrap items-center justify-start gap-3">
              <AIButton onClick={onClickSuggestPillars} disabled={!hasDream || busy}>
                {aiBusy === 'pillars' ? '提案中…' : 'AIで提案'}
              </AIButton>
              {!hasDream && <span className="text-sm text-muted-foreground">先に①の夢を書くと使えます</span>}
            </div>
            <BlockEditor
              centerLabel="夢"
              centerText={sheet.title}
              centerPlaceholder="①で書いた夢"
              values={sheet.pillars.map((p) => p.title)}
              onChange={setPillarTitle}
              itemLabel={(i) => `柱${i + 1}`}
              placeholder={() => '例: 専門知識'}
              maxLength={CELL_MAX}
            />
          </section>

          {/* ③ 柱ごとの行動 */}
          <section ref={actionsRef} className="scroll-mt-20 rounded-2xl border bg-[hsl(0_0%_97%)] p-4">
            <h2 className="m-0 text-base font-bold text-foreground">③ 柱ごとの行動</h2>
            <p className="mt-0.5 mb-3 text-sm text-muted-foreground">やったかどうかが後で分かる具体さで。できたらチェックを付けます。</p>

            {/* 柱の選択 */}
            <div role="tablist" className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {sheet.pillars.map((p, i) => {
                const n = p.actions.filter((a) => a.trim()).length
                return (
                  <button
                    key={i}
                    role="tab"
                    type="button"
                    aria-selected={activePillar === i}
                    onClick={() => setActivePillar(i)}
                    className={cn(
                      'flex min-h-11 flex-col items-start justify-center rounded-lg border px-3 py-1.5 text-left transition-colors',
                      activePillar === i ? 'border-foreground bg-foreground text-background' : 'bg-white text-foreground hover:bg-gray-50',
                    )}
                  >
                    <span className="line-clamp-1 text-sm font-semibold">{p.title.trim() || `柱${i + 1}（未入力）`}</span>
                    <span className={cn('text-xs', activePillar === i ? 'opacity-70' : 'text-muted-foreground')}>
                      行動 {n}/8 ・ 達成 {p.done.filter(Boolean).length}
                    </span>
                  </button>
                )
              })}
            </div>

            <div className="mb-3 flex flex-wrap items-center justify-start gap-3">
              <AIButton onClick={() => onClickSuggestActions(activePillar)} disabled={!hasDream || !pillar.title.trim() || busy}>
                {aiBusy === `actions-${activePillar}` ? '提案中…' : 'AIで提案'}
              </AIButton>
              {/* 柱が書かれていて空欄のある柱を、まとめて埋める（既存の行動は消さない） */}
              <AIButton size="sm" onClick={suggestAllActions} disabled={!hasDream || busy || filledPillars === 0}>
                {aiBusy === 'all' ? '提案中…' : 'AIで一括提案（全柱の空欄）'}
              </AIButton>
              {!pillar.title.trim() && (
                <span className="text-sm text-muted-foreground">この柱はまだ空です。②で柱を書いてください</span>
              )}
            </div>
            <BlockEditor
              centerLabel={`柱${activePillar + 1}`}
              centerText={pillar.title}
              centerPlaceholder="②で柱を書いてください"
              values={pillar.actions}
              onChange={(ai, v) => setAction(activePillar, ai, v)}
              itemLabel={(i) => `行動${i + 1}`}
              placeholder={() => '例: 毎朝10分、業界ニュースを読む'}
              done={pillar.done}
              onToggleDone={(ai) => toggleDone(activePillar, ai)}
              maxLength={CELL_MAX}
            />
          </section>
        </>
      )}

      {/* AI提案の上書き確認 */}
      <AlertDialog open={confirm !== null} onOpenChange={(o) => !o && setConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>すべて作り直しますか？</AlertDialogTitle>
            <AlertDialogDescription>
              {confirm?.kind === 'pillars'
                ? '8つの柱がすべて埋まっています。AIの提案で8つとも置き換えます。行動はそのまま残ります。'
                : 'この柱の8つの行動がすべて埋まっています。AIの提案で8つとも置き換え、達成チェックも外れます。'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>やめる</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                const c = confirm
                setConfirm(null)
                if (c?.kind === 'pillars') suggestPillars(true)
                else if (c?.kind === 'actions') suggestActions(c.pillar, true)
              }}
            >
              作り直す
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* 削除確認 */}
      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>このシートを削除しますか？</AlertDialogTitle>
            <AlertDialogDescription>夢・柱・行動・達成チェックがすべて消え、元に戻せません。</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>やめる</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleting ? '削除中…' : '削除する'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function SaveIndicator({ state, onRetry }: { state: SaveState; onRetry: () => void }) {
  if (state === 'error') {
    return (
      <button type="button" onClick={onRetry} className="flex h-11 items-center gap-1.5 px-2 text-sm text-red-600">
        <CloudOff size={16} />
        保存できませんでした（再試行）
      </button>
    )
  }
  return (
    <span className="flex items-center gap-1.5 text-sm text-muted-foreground" aria-live="polite">
      {state === 'saved' ? <Check size={16} /> : <Loader2 size={16} className="animate-spin" />}
      {state === 'saved' ? '保存済み' : '保存中'}
    </span>
  )
}
