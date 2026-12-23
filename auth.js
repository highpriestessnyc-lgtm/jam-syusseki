/* 管理者ログイン（Supabase Auth）。mail.html と calendar.html で共用 */
"use strict";
const JamAuth = (() => {
  const URL_ = "https://gebjrhwfaoyjgmysplhb.supabase.co";
  const KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdlYmpyaHdmYW95amdteXNwbGhiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODAyOTM0MjAsImV4cCI6MjA5NTg2OTQyMH0.uvRUg94EYo5bKCFJFLjf_bEqA4607gToTDje4HjgauA"; // 公開用(anon)キー
  const STORE = "jam-auth";
  localStorage.removeItem("mm-pass");  // 旧パスコードを端末から消す
  localStorage.removeItem("mm-queue"); // 端末に残った登録情報を消す

  const read = () => { try { return JSON.parse(localStorage.getItem(STORE)); } catch (e) { return null; } };
  const logout = () => localStorage.removeItem(STORE);

  async function token(grant, body) {
    const res = await fetch(URL_ + "/auth/v1/token?grant_type=" + grant, {
      method: "POST",
      headers: { apikey: KEY, "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
    const d = await res.json().catch(() => null);
    if (!res.ok) throw new Error((d && (d.error_description || d.msg)) || "ログインできませんでした");
    const s = { access: d.access_token, refresh: d.refresh_token, exp: Date.now() + d.expires_in * 1000 };
    localStorage.setItem(STORE, JSON.stringify(s));
    return s;
  }

  async function rpc(fn, args) {
    let s = read();
    if (!s) throw new Error("ログインしてください");
    if (Date.now() > s.exp - 60000) {
      try { s = await token("refresh_token", { refresh_token: s.refresh }); }
      catch (e) { logout(); throw new Error("もう一度ログインしてください"); }
    }
    const res = await fetch(URL_ + "/rest/v1/rpc/" + fn, {
      method: "POST",
      headers: { apikey: KEY, Authorization: "Bearer " + s.access, "Content-Type": "application/json" },
      body: JSON.stringify(args || {})
    });
    const d = await res.json().catch(() => null);
    if (!res.ok) throw new Error((d && d.message) || "エラー " + res.status);
    return d;
  }

  return { login: (email, password) => token("password", { email, password }), logout, rpc, loggedIn: () => !!read() };
})();
