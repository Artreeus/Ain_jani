"use client";

import { signIn } from "next-auth/react";
import { useState } from "react";

export function LoginForm() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    const result = await signIn("credentials", {
      email: form.get("email"),
      password: form.get("password"),
      redirect: false,
    });
    if (result?.ok && !result.error) {
      window.location.assign("/review");
    } else {
      setError(result?.error === "TOO_MANY" ? "অনেকবার ভুল হয়েছে। ১৫ মিনিট পর চেষ্টা করুন।" : "ইমেইল বা পাসওয়ার্ড মেলেনি।");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="login">
      <label>ইমেইল<input name="email" type="email" autoComplete="username" required /></label>
      <label>পাসওয়ার্ড<input name="password" type="password" autoComplete="current-password" required /></label>
      <button type="submit" className="primary" disabled={busy}>{busy ? "দেখছি…" : "লগইন"}</button>
      <p className="need" role="alert">{error}</p>
    </form>
  );
}
