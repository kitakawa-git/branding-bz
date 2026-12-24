'use client'

// セルフサービス登録ページ（ドメイン認証対応）
// デザイン: /portal/auth と統一
// フロー:
//   Step1: メール・パスワード入力
//   → ドメインチェック → マッチあり → 企業選択画面
//   → 「参加する」→ Step3（個人情報）→ 参加リクエスト送信
//   → 「新規作成」→ Step2（企業情報）→ Step3（個人情報）→ 通常登録
import { Suspense, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { sendGAEvent } from '@next/third-parties/google'
import { Input } from '@/components/ui/input'
import { useTurnstile, CAPTCHA_WAIT_MESSAGE } from '@/components/auth/Turnstile'
import { pathAfterLogin } from '@/lib/auth/after-login'
import { supabase } from '@/lib/supabase'
import { Building2, Plus, Clock } from 'lucide-react'

interface MatchedCompany {
  id: string
  name: string
  logo_url: string | null
}

type RegistrationMode = 'new' | 'join'

/** 「登録する」の応答を待つ上限と、「時間がかかっています」に切り替えるまでの時間 */
const SIGNUP_TIMEOUT_MS = 30_000
const SIGNUP_SLOW_NOTICE_MS = 5_000

export default function SignupPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#08080a]" />}>
      <SignupContent />
    </Suspense>
  )
}

function SignupContent() {
  // どこから来たか。ビジョンマップからの登録だけは、審査を待たずに PDF の保存へ戻す（2026-12-24 北川さん決定）
  const from = useSearchParams().get('from')
  const fromVisionMap = from === 'vision-map'
  const loginHref = fromVisionMap ? '/portal/auth?from=vision-map' : '/portal/auth'
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [slow, setSlow] = useState(false)
  const [checkingDomain, setCheckingDomain] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // フォーム値
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirm, setPasswordConfirm] = useState('')
  const [companyName, setCompanyName] = useState('')
  const [userName, setUserName] = useState('')
  const [position, setPosition] = useState('')
  const [department, setDepartment] = useState('')

  // ドメインマッチング
  const [matchedCompanies, setMatchedCompanies] = useState<MatchedCompany[]>([])
  const [selectedCompanyId, setSelectedCompanyId] = useState<string | null>(null)
  const [registrationMode, setRegistrationMode] = useState<RegistrationMode>('new')

  const validateStep1 = (): boolean => {
    if (!email) { setError('メールアドレスを入力してください'); return false }
    if (password.length < 8) { setError('パスワードは8文字以上で入力してください'); return false }
    if (password !== passwordConfirm) { setError('パスワードが一致しません'); return false }
    return true
  }

  const validateStep2 = (): boolean => {
    if (!companyName) { setError('企業名を入力してください'); return false }
    return true
  }

  const validateStep3 = (): boolean => {
    if (!userName) { setError('氏名を入力してください'); return false }
    return true
  }

  // Step1 → ドメインチェック → 次のステップへ
  const handleStep1Next = async () => {
    setError('')
    if (!validateStep1()) return

    setCheckingDomain(true)
    try {
      const res = await fetch('/api/signup/check-domain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })
      const data = await res.json()

      // フリーメールの可否はサーバー側で判定する（例外許可リストはサーバーだけが持つため）
      if (data.reason === 'free_email_blocked') {
        setError(data.error || 'このメールアドレスではご登録いただけません')
        return
      }

      if (data.match && data.companies?.length > 0) {
        setMatchedCompanies(data.companies)
        setStep(1.5)
      } else {
        setRegistrationMode('new')
        setStep(2)
      }
    } catch {
      setRegistrationMode('new')
      setStep(2)
    } finally {
      setCheckingDomain(false)
    }
  }

  const handleJoinCompany = (companyId: string) => {
    setRegistrationMode('join')
    setSelectedCompanyId(companyId)
    setStep(3)
  }

  const handleCreateNew = () => {
    setRegistrationMode('new')
    setSelectedCompanyId(null)
    setStep(2)
  }

  const handleNext = () => {
    setError('')
    if (step === 2 && validateStep2()) setStep(3)
  }

  const handleBack = () => {
    setError('')
    if (step === 3 && registrationMode === 'join') {
      setStep(1.5)
    } else if (step === 3) {
      setStep(2)
    } else if (step === 2 || step === 1.5) {
      setStep(1)
      setMatchedCompanies([])
      setSelectedCompanyId(null)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!validateStep3()) return

    setLoading(true)
    // 応答が無いまま押せない状態で止まらないよう打ち切る（打ち切り後にサーバー側で登録が済んでいる場合があるので、文言で案内する）
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), SIGNUP_TIMEOUT_MS)
    const slowId = setTimeout(() => setSlow(true), SIGNUP_SLOW_NOTICE_MS)
    try {
      if (registrationMode === 'join' && selectedCompanyId) {
        const res = await fetch('/api/signup/join-company', {
          signal: controller.signal,
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email, password, companyId: selectedCompanyId,
            userName, position, department,
          }),
        })
        const data = await res.json()
        if (!res.ok) {
          setError(data.error || '登録に失敗しました')
          return
        }
        // GA4: 既存企業への参加登録が完了
        sendGAEvent('event', 'sign_up', { method: 'join_company', from: from || 'direct' })
        setSuccess(data.message)
        setStep(4)
      } else {
        const res = await fetch('/api/signup', {
          signal: controller.signal,
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password, companyName, userName, position, department }),
        })
        const data = await res.json()
        if (!res.ok) {
          setError(data.error || '登録に失敗しました')
          return
        }
        // GA4: 新規企業の申込完了（承認制のため「申込」時点で計測する）
        sendGAEvent('event', 'sign_up', { method: 'new_company', from: from || 'direct' })
        // 新規owner登録は superadmin 承認制。自動ログインせず承認待ち画面へ。
        setSuccess(data.message || 'ご登録ありがとうございます。承認されるとログインできるようになります。')
        setStep(4)
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setError('サーバーからの応答がありませんでした。もう一度お試しください。「既に登録されています」と表示された場合は登録済みですので、承認の連絡をお待ちください。')
      } else {
        setError(`登録中にエラーが発生しました: ${err instanceof Error ? err.message : String(err)}`)
      }
    } finally {
      clearTimeout(timeoutId)
      clearTimeout(slowId)
      setSlow(false)
      setLoading(false)
    }
  }

  const getStepLabels = () => {
    if (registrationMode === 'join') {
      return ['アカウント', '企業確認', '個人情報']
    }
    return ['アカウント', '企業・ブランド', '個人情報']
  }

  const getStepNumber = () => {
    if (step === 1.5) return 2
    if (step === 4) return 3
    return step
  }

  const stepLabels = getStepLabels()
  const displayStep = getStepNumber()

  return (
    <div
      className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden font-sans text-white px-5 py-16"
      style={{
        background: [
          'radial-gradient(ellipse 120% 90% at 12% 8%, rgba(49,46,129,0.5) 0%, transparent 55%)',
          'radial-gradient(ellipse 110% 90% at 88% 12%, rgba(168,85,247,0.25) 0%, transparent 55%)',
          'radial-gradient(ellipse 120% 100% at 50% 110%, rgba(37,99,235,0.28) 0%, transparent 60%)',
          '#08080a',
        ].join(', '),
      }}
    >
      <div
        className="relative w-full max-w-[460px] rounded-3xl overflow-hidden border border-white/15"
        style={{
          background: 'linear-gradient(135deg, rgba(18,20,29,0.88) 0%, rgba(5,6,10,0.93) 100%)',
          backdropFilter: 'blur(22px) saturate(180%)',
          WebkitBackdropFilter: 'blur(22px) saturate(180%)',
          boxShadow: 'inset 0 1px 0 0 rgba(255,255,255,0.38), inset 0 -8px 24px -8px rgba(255,255,255,0.05), 0 24px 60px -20px rgba(0,0,0,0.5)',
        }}
      >
        {/* スペキュラ（液体ガラスの艶） */}
        <div className="absolute inset-0 pointer-events-none rounded-3xl"
          style={{ background: 'linear-gradient(135deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0) 42%)' }} />
        <div className="absolute inset-x-0 top-0 h-px pointer-events-none"
          style={{ background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.6), transparent)' }} />

        <div className="relative z-10 p-10">
          {/* タイトル */}
          <div className="text-center mb-6">
            <p className="text-base text-white m-0">
              無料アカウント登録
            </p>
            {fromVisionMap && step !== 4 && (
              <p className="mt-2 mb-0 text-sm text-white/60">登録が済むと、ビジョンマップをPDFで保存できます</p>
            )}
          </div>

          {/* ステップインジケーター（承認待ち画面以外で表示） */}
          {step !== 4 && (
            // data-stepper: globals.css の「本文 最低14px」の底上げから外す（ステップ進捗バーは除外対象）。
            // これが無いと text-[11px] 等が 14px に戻され、スマホ幅で横にはみ出す
            <div data-stepper className="flex justify-center gap-2 mb-7">
              {stepLabels.map((label, i) => {
                const stepNum = i + 1
                const isActive = stepNum === displayStep
                const isDone = stepNum < displayStep
                return (
                  // スマホ幅では横一列に収まらない（実測: 375px で 71px、320px で 98px はみ出し、中央寄せで左右とも欠ける）。
                  // sm 未満はラベルを番号の下に置き、つなぎ線を消し、文字を 11px（360px 以上は 12px）にする。
                  // この形で 320px 時の必要幅 約192px ／ 使える幅 198px
                  <div key={stepNum} className="flex flex-col items-center gap-1 sm:flex-row sm:gap-1.5">
                    <div
                      className="w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold"
                      style={{
                        backgroundColor: isDone || isActive ? 'var(--ds-app-accent)' : 'rgba(255,255,255,0.1)',
                        color: isDone || isActive ? '#fff' : 'rgba(255,255,255,0.5)',
                      }}
                    >
                      {isDone ? '✓' : stepNum}
                    </div>
                    <span className={`whitespace-nowrap text-[11px] min-[360px]:text-[12px] sm:text-sm ${isActive ? 'text-white font-bold' : 'text-white/40'}`}>
                      {label}
                    </span>
                    {i < stepLabels.length - 1 && (
                      <div className="hidden sm:block w-4 h-px shrink-0 bg-white/15 ml-1" />
                    )}
                  </div>
                )
              })}
            </div>
          )}

          {/* エラー */}
          {error && (
            <div className="mb-4 whitespace-pre-wrap break-words rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {/* ステップ1: アカウント情報 */}
            {step === 1 && (
              <>
                <div className="mb-5">
                  <h2 className="mb-1.5 text-sm font-semibold text-white/70">メールアドレス <span className="text-red-400">*</span></h2>
                  <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="admin@example.com" required className="h-12 text-base md:text-base bg-white/[0.04] border-white/15 text-white placeholder:text-white/30 focus-visible:ring-white/30" />
                </div>
                <div className="mb-5">
                  <h2 className="mb-1.5 text-sm font-semibold text-white/70">パスワード <span className="text-red-400">*</span></h2>
                  <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="8文字以上" required minLength={8} aria-describedby="signup-password-hint" className="h-12 text-base md:text-base bg-white/[0.04] border-white/15 text-white placeholder:text-white/30 focus-visible:ring-white/30" />
                  {/* 条件は入力前から見えるように常時表示（placeholder は入力すると消えるため） */}
                  <p id="signup-password-hint" className="mt-1.5 text-xs text-white/50">8文字以上で入力してください。</p>
                </div>
                <div className="mb-5">
                  <h2 className="mb-1.5 text-sm font-semibold text-white/70">パスワード（確認） <span className="text-red-400">*</span></h2>
                  <Input type="password" value={passwordConfirm} onChange={(e) => setPasswordConfirm(e.target.value)} placeholder="パスワードを再入力" required minLength={8} className="h-12 text-base md:text-base bg-white/[0.04] border-white/15 text-white placeholder:text-white/30 focus-visible:ring-white/30" />
                </div>
                <button
                  type="button"
                  onClick={handleStep1Next}
                  disabled={checkingDomain}
                  className="relative w-full h-12 rounded-full text-base font-semibold text-black bg-white overflow-hidden transition-transform hover:scale-[1.02] disabled:opacity-50 disabled:hover:scale-100"
                >
                  {checkingDomain ? '確認中...' : '次へ'}
                </button>
              </>
            )}

            {/* ステップ1.5: 企業マッチング画面 */}
            {step === 1.5 && (
              <>
                <div className="text-center mb-5">
                  <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-blue-500/15 mb-3">
                    <Building2 className="h-6 w-6 text-blue-400" />
                  </div>
                  <h2 className="text-lg font-bold text-white mb-1">
                    企業が見つかりました
                  </h2>
                  <p className="text-sm text-white/55 m-0">
                    同じメールドメインの企業が登録されています
                  </p>
                </div>

                <div className="space-y-3 mb-5">
                  {matchedCompanies.map((company) => (
                    <button
                      key={company.id}
                      type="button"
                      onClick={() => handleJoinCompany(company.id)}
                      className="w-full flex items-center gap-3 p-4 rounded-xl border border-white/10 bg-white/[0.04] hover:border-blue-400/40 hover:bg-blue-500/10 transition-colors text-left"
                    >
                      <div className="w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center shrink-0 overflow-hidden">
                        {company.logo_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={company.logo_url} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <Building2 className="h-5 w-5 text-white/40" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-white m-0 truncate">
                          {company.name}
                        </p>
                        <p className="text-xs text-white/55 m-0">
                          この企業に参加リクエストを送る
                        </p>
                      </div>
                    </button>
                  ))}
                </div>

                <div className="relative mb-5">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t border-white/10" />
                  </div>
                  <div className="relative flex justify-center text-xs">
                    <span className="bg-[#0c0c11] px-3 text-white/40">または</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleCreateNew}
                  className="flex w-full h-12 items-center justify-center gap-2 rounded-full border border-white/15 bg-white/5 font-semibold text-base text-white transition-all hover:bg-white/10"
                >
                  <Plus className="h-4 w-4" />
                  別の企業として新規登録
                </button>

                <div className="mt-4 text-center">
                  <button type="button" onClick={handleBack} className="text-xs text-white/40 hover:text-white/70 transition-colors bg-transparent border-0 cursor-pointer">
                    ← 戻る
                  </button>
                </div>
              </>
            )}

            {/* ステップ2: 企業情報（新規作成時のみ） */}
            {step === 2 && (
              <>
                <div className="mb-5">
                  <h2 className="mb-1.5 text-sm font-semibold text-white/70">企業名またはブランド名 <span className="text-red-400">*</span></h2>
                  <Input type="text" value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="株式会社○○ / ブランド名" required className="h-12 text-base md:text-base bg-white/[0.04] border-white/15 text-white placeholder:text-white/30 focus-visible:ring-white/30" />
                  <p className="text-xs text-white/40 mt-1.5 m-0">後から管理画面で詳細情報を追加できます</p>
                </div>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={handleBack}
                    className="flex-1 h-12 rounded-full text-base font-semibold border border-white/15 bg-white/5 text-white transition-all hover:bg-white/10"
                  >
                    戻る
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    className="relative flex-1 h-12 rounded-full text-base font-semibold text-black bg-white overflow-hidden transition-transform hover:scale-[1.02] disabled:opacity-50 disabled:hover:scale-100"
                  >
                    次へ
                  </button>
                </div>
              </>
            )}

            {/* ステップ3: 個人情報 */}
            {step === 3 && (
              <>
                {registrationMode === 'join' && selectedCompanyId && (
                  <div className="flex items-center gap-3 p-3 rounded-xl bg-blue-500/10 border border-blue-400/30 mb-5">
                    <Building2 className="h-5 w-5 text-blue-400 shrink-0" />
                    <div>
                      <p className="text-xs text-blue-400 m-0">参加先</p>
                      <p className="text-sm font-bold text-white m-0">
                        {matchedCompanies.find(c => c.id === selectedCompanyId)?.name}
                      </p>
                    </div>
                  </div>
                )}
                <div className="mb-5">
                  <h2 className="mb-1.5 text-sm font-semibold text-white/70">氏名 <span className="text-red-400">*</span></h2>
                  <Input type="text" value={userName} onChange={(e) => setUserName(e.target.value)} placeholder="山田太郎" required className="h-12 text-base md:text-base bg-white/[0.04] border-white/15 text-white placeholder:text-white/30 focus-visible:ring-white/30" />
                </div>
                <div className="mb-5">
                  <h2 className="mb-1.5 text-sm font-semibold text-white/70">役職</h2>
                  <Input type="text" value={position} onChange={(e) => setPosition(e.target.value)} placeholder="代表取締役（任意）" className="h-12 text-base md:text-base bg-white/[0.04] border-white/15 text-white placeholder:text-white/30 focus-visible:ring-white/30" />
                </div>
                <div className="mb-5">
                  <h2 className="mb-1.5 text-sm font-semibold text-white/70">部署</h2>
                  <Input type="text" value={department} onChange={(e) => setDepartment(e.target.value)} placeholder="経営企画部（任意）" className="h-12 text-base md:text-base bg-white/[0.04] border-white/15 text-white placeholder:text-white/30 focus-visible:ring-white/30" />
                </div>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={handleBack}
                    className="flex-1 h-12 rounded-full text-base font-semibold border border-white/15 bg-white/5 text-white transition-all hover:bg-white/10"
                  >
                    戻る
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="relative flex-1 h-12 rounded-full text-base font-semibold text-black bg-white overflow-hidden transition-transform hover:scale-[1.02] disabled:opacity-50 disabled:hover:scale-100"
                  >
                    {loading ? (slow ? '処理に時間がかかっています...' : '登録中...') : registrationMode === 'join' ? '参加リクエストを送信' : '登録する'}
                  </button>
                </div>
              </>
            )}

            {/* ステップ4: 承認待ち画面 */}
            {step === 4 && (
              <div className="text-center py-4">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-amber-500/15 mb-4">
                  <Clock className="h-8 w-8 text-amber-400" />
                </div>
                {/* 承認者: 新規企業の登録は ID INC.（superadmin）、既存企業への参加はその企業の管理者。本文は各APIの message */}
                <h2 className="text-lg font-bold text-white mb-2">
                  {registrationMode === 'join' ? '参加リクエストを送信しました' : '登録を受け付けました'}
                </h2>
                <p className="text-sm text-white/60 mb-6">
                  {fromVisionMap
                    ? `ビジョンマップの PDF は、いますぐ保存できます。${registrationMode === 'join' ? '会社のページは、企業の管理者が承認すると使えるようになります。' : 'ブランド方針への反映などの機能は、ご登録内容の審査が終わると使えるようになります。'}`
                    : success || '企業の管理者が承認するまでお待ちください。承認されるとログインできるようになります。'}
                </p>
                {fromVisionMap ? <BackToVisionMap email={email} password={password} /> : (
                <Link href="/portal/auth">
                  <button
                    type="button"
                    className="h-12 px-8 rounded-full text-base font-semibold border border-white/15 bg-white/5 text-white transition-all hover:bg-white/10"
                  >
                    ログインページへ
                  </button>
                </Link>
                )}
              </div>
            )}
          </form>

          {step !== 4 && (
            <p className="text-center text-xs text-white/55 mt-6 mb-0">
              既にアカウントをお持ちの方は{' '}
              <Link href={loginHref} className="text-white font-semibold no-underline hover:underline">
                ログイン
              </Link>
            </p>
          )}

          {/* ロゴ（カード最下部）。クリックでトップページへ */}
          <div className="mt-8 flex justify-center border-t border-white/10 pt-6">
            <Link href="/" className="inline-block transition-opacity hover:opacity-80">
              <img
                src="/logo.svg"
                alt="branding.bz"
                style={{ height: '24px', width: 'auto', filter: 'brightness(0) invert(1)' }}
              />
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

/** 登録したばかりのメールアドレスとパスワードでログインし、作りかけのビジョンマップへ戻す */
function BackToVisionMap({ email, password }: { email: string; password: string }) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const captcha = useTurnstile()
  const router = useRouter()

  const handleClick = async () => {
    if (!captcha.ready) { setError(CAPTCHA_WAIT_MESSAGE); return }
    setLoading(true)
    setError('')
    const { error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
      options: { captchaToken: captcha.token },
    })
    captcha.reset()
    if (authError) {
      setLoading(false)
      setError('ログインできませんでした。もう一度お試しいただくか、ログインページからお進みください。')
      return
    }
    router.replace(pathAfterLogin('vision-map'))
  }

  return (
    <>
      {error && <p role="alert" className="mb-4 text-sm text-red-300">{error}</p>}
      {captcha.widget}
      <button
        type="button"
        onClick={handleClick}
        disabled={loading}
        className="w-full h-12 rounded-full text-base font-semibold text-black bg-white transition-transform hover:scale-[1.02] disabled:opacity-50 disabled:hover:scale-100"
      >
        {loading ? '戻っています...' : 'ビジョンマップに戻って保存する'}
      </button>
      {error && (
        <Link href="/portal/auth?from=vision-map" className="mt-3 inline-flex min-h-11 items-center text-sm text-white/70 underline underline-offset-2">
          ログインページへ
        </Link>
      )}
    </>
  )
}
