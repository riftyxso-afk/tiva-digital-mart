"use client";

import { useActionState } from "react";
import { loginAction } from "@/lib/actions/admin";

type LoginState = { error: string };

export default function AdminLoginPage() {
  const [state, formAction, pending] = useActionState(async (_: LoginState, formData: FormData): Promise<LoginState> => await loginAction(formData) ?? { error: "" }, { error: "" });
  return (
    <section className="mx-auto flex min-h-[70vh] max-w-md items-center px-4 py-12">
      <form action={formAction} className="glass-card w-full rounded-3xl p-8">
        <h1 className="text-3xl font-black">Admin Login</h1>
        <p className="mt-2 text-slate-300">Masuk untuk kelola Tiva Digital Mart.</p>
        <div className="mt-6 grid gap-4"><input name="email" type="email" placeholder="Email" className="input" required /><input name="password" type="password" placeholder="Password" className="input" required /></div>
        {state.error && <p className="mt-4 rounded-2xl bg-red-500/15 p-3 text-red-200">{state.error}</p>}
        <button disabled={pending} className="mt-6 w-full rounded-full bg-sky-400 px-5 py-3 font-bold text-slate-950 disabled:opacity-50">{pending ? "Login..." : "Login"}</button>
      </form>
    </section>
  );
}
