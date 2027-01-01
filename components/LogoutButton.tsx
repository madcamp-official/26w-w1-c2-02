"use client";

import { createClient } from "@/lib/supabase/client";

export default function LogoutButton() {
  async function logout() {
    await createClient().auth.signOut({ scope: "local" });
    window.location.assign("/login");
  }
  return (
    <button type="button" onClick={logout}>
      로그아웃
    </button>
  );
}
