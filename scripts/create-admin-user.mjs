#!/usr/bin/env node
// ============================================================================
// 初期管理者ユーザー作成スクリプト
//
// Supabase Auth Admin API (service_role キー) を使い、システム管理者を
// 1名作成する。作成すると public.profiles にもトリガー経由で自動反映される
// （on_auth_user_created トリガー、role は raw_user_meta_data.role を参照）。
//
// 使い方:
//   NEXT_PUBLIC_SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... \
//   node scripts/create-admin-user.mjs --email admin@example.com --name "管理者 太郎" --password 'Str0ngPassw0rd!'
//
// もしくは .env.local を読み込ませる場合:
//   node --env-file=.env.local scripts/create-admin-user.mjs --email ... --name ... --password ...
// ============================================================================

import { createClient } from "@supabase/supabase-js";

function parseArgs() {
  const args = process.argv.slice(2);
  const out = {};
  for (let i = 0; i < args.length; i += 2) {
    const key = args[i]?.replace(/^--/, "");
    out[key] = args[i + 1];
  }
  return out;
}

async function main() {
  const { email, name, password } = parseArgs();

  if (!email || !name || !password) {
    console.error(
      "使い方: node scripts/create-admin-user.mjs --email <メール> --name <氏名> --password <パスワード>"
    );
    process.exit(1);
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) {
    console.error(
      "環境変数 NEXT_PUBLIC_SUPABASE_URL と SUPABASE_SERVICE_ROLE_KEY を設定してください。"
    );
    process.exit(1);
  }

  if (password.length < 8) {
    console.error("パスワードは8文字以上で指定してください。");
    process.exit(1);
  }

  const admin = createClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // 既に同じメールアドレスのユーザーが存在するか確認（重複作成を避ける）
  const { data: existingList, error: listError } = await admin.auth.admin.listUsers();
  if (listError) {
    console.error("既存ユーザーの確認に失敗しました:", listError.message);
    process.exit(1);
  }
  const existing = existingList.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
  if (existing) {
    console.log(`既に ${email} は存在します（id: ${existing.id}）。role を admin に更新します。`);
    const { error: updateError } = await admin
      .from("profiles")
      .update({ role: "admin", full_name: name, is_active: true })
      .eq("id", existing.id);
    if (updateError) {
      console.error("profiles の更新に失敗しました:", updateError.message);
      process.exit(1);
    }
    console.log("更新が完了しました。");
    return;
  }

  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: name, role: "admin" },
  });

  if (error) {
    console.error("ユーザー作成に失敗しました:", error.message);
    process.exit(1);
  }

  console.log("システム管理者を作成しました:");
  console.log(`  id: ${data.user.id}`);
  console.log(`  email: ${data.user.email}`);
  console.log(`  full_name: ${name}`);
  console.log(`  role: admin`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
