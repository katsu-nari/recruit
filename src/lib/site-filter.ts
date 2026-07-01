import { cookies } from "next/headers";
import { SITE_COOKIE_NAME } from "./site-filter-constants";

export { SITE_COOKIE_NAME };

/** 画面上部の拠点プルダウンで選択された拠点ID（null = 全拠点）をCookieから取得 */
export async function getSelectedSiteId(): Promise<string | null> {
  const cookieStore = await cookies();
  const value = cookieStore.get(SITE_COOKIE_NAME)?.value;
  return value && value !== "all" ? value : null;
}
