// ログインのあとに開く画面。/portal/auth と、Google ログインの戻り先（/portal/auth/callback）で共通に使う。
export function pathAfterLogin(from: string | null): string {
  // ビジョンマップは登録なしで作り、PDF を保存するときに初めてログインする。
  // 作りかけの続きに戻すので、ツール選択の画面は挟まない（下書きが無ければ、画面側が最初の手順を開く）
  if (from === 'vision-map') return '/tools/vision-map/app?step=3'
  return from ? `/portal/auth/select?from=${from}` : '/portal'
}
