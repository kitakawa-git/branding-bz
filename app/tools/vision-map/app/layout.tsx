'use client'

// ビジョンマップ 本体の画面。ログインしなくても作れる（登録が要るのは PDF の保存から）
import { AppAuthProvider, useAppAuth } from '@/components/providers/AppAuthProvider'
import { clearVisionMapDraft } from '@/lib/vision-map/draft'
import { VisionMapHeader } from '../components/VisionMapHeader'
import Footer from '@/components/Footer'

export default function VisionMapAppLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppAuthProvider redirectOnSignOutTo="/tools/vision-map">
      <VisionMapAppLayoutInner>{children}</VisionMapAppLayoutInner>
    </AppAuthProvider>
  )
}

function VisionMapAppLayoutInner({ children }: { children: React.ReactNode }) {
  const { user, loading, signOut } = useAppAuth()
  const handleSignOut = () => {
    // 共用のパソコンに、会社の言葉を残さない
    clearVisionMapDraft()
    void signOut()
  }
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <VisionMapHeader showSignOut={!!user} showSignIn={!loading && !user} onSignOut={handleSignOut} />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  )
}
