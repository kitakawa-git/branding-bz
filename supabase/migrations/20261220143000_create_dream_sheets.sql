-- 夢実現シート（ポータルの社員向け機能）
-- 社員が自分の夢を中心に置き、8つの柱と64の行動に展開する 9×9 のシート。
--
-- 1人が複数枚持てる。いまは本人だけが読み書きする（管理者・他の社員には見せない）。
-- 読み書きはすべて service_role の API Route（/api/dream/*）経由。
-- RLS は有効・ポリシー0＝anon / authenticated からは直接読めない（learning_* と同じ方式）。
--
-- pillars は 8柱 × 8行動 の jsonb:
--   [{ "title": "柱", "actions": ["行動", ...8], "done": [false, ...8] }, ...8]
--   形はアプリ側（lib/dream/sheet.ts の normalizePillars）で必ずそろえてから保存する。

create table if not exists public.dream_sheets (
  id          uuid primary key default gen_random_uuid(),
  company_id  uuid not null references public.companies(id) on delete cascade,
  profile_id  uuid not null references public.profiles(id) on delete cascade,
  title       text not null default '',   -- 中心の夢
  why         text not null default '',   -- なぜ叶えたいか
  deadline    text not null default '',   -- いつまでに（自由記述）
  pillars     jsonb not null default '[]'::jsonb,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- 本人の一覧（新しい順）と、FK のインデックス
create index if not exists idx_dream_sheets_profile_updated on public.dream_sheets (profile_id, updated_at desc);
create index if not exists idx_dream_sheets_company on public.dream_sheets (company_id);

alter table public.dream_sheets enable row level security;
revoke all on public.dream_sheets from anon, authenticated;
