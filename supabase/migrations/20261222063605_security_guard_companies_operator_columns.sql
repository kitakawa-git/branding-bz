-- 会社の管理者が、自社のプランや承認状態を自分で変えられないようにする（2026-12-22）
--
-- 背景: companies_update_superadmin_or_own_admin は「自社の管理者なら自社の行を UPDATE できる」方針で、
-- 列の制限がない。画面にボタンが無くても、公開 API を直接呼べば plan を enterprise に、
-- approval_status を active にできた（登録直後の承認待ちでも admin_users の行は先に付くため、承認も飛ばせた）。
--
-- 方針は行しか絞れないので、運営だけが変える列をトリガーで守る。
--   止める: ブラウザから直接（authenticated / anon）の UPDATE で、superadmin でない人が下の列を変えるとき
--   通す:   service_role（運営用 API・登録 API）、superadmin の画面、それ以外の列（KPI の goal_period など）
--
-- 運営だけが変える列:
--   plan / plan_started_at / plan_expires_at / is_demo … 契約（/api/superadmin/company-plan・plan-change-requests）
--   approval_status / competitor_flag                  … 登録審査（/api/signup・/api/superadmin/signup-requests）
--   email_domain … 「同じドメインの会社に参加する」候補の照合に使う（/api/signup）。他社のドメインを名乗らせない
--   id / created_at … 変える用途がない
CREATE FUNCTION public.guard_companies_operator_columns()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO ''
AS $function$
BEGIN
  -- SECURITY INVOKER なので current_user は呼び出し元のロール
  IF current_user NOT IN ('authenticated', 'anon') THEN
    RETURN NEW;
  END IF;
  IF public.is_current_user_superadmin() THEN
    RETURN NEW;
  END IF;
  IF (NEW.id, NEW.created_at, NEW.plan, NEW.plan_started_at, NEW.plan_expires_at, NEW.is_demo,
      NEW.approval_status, NEW.competitor_flag, NEW.email_domain)
     IS DISTINCT FROM
     (OLD.id, OLD.created_at, OLD.plan, OLD.plan_started_at, OLD.plan_expires_at, OLD.is_demo,
      OLD.approval_status, OLD.competitor_flag, OLD.email_domain)
  THEN
    RAISE EXCEPTION 'forbidden: operator-only company column'
      USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION public.guard_companies_operator_columns() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER guard_companies_operator_columns
  BEFORE UPDATE ON public.companies
  FOR EACH ROW EXECUTE FUNCTION public.guard_companies_operator_columns();

-- 戻すとき:
--   DROP TRIGGER guard_companies_operator_columns ON public.companies;
--   DROP FUNCTION public.guard_companies_operator_columns();
