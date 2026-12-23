"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { Scissors } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Não foi possível entrar.");
        return;
      }

      const role = data.user?.role;
      if (role === "BARBER" || role === "ADMIN") {
        router.push("/barbeiro");
      } else {
        router.push("/agendar");
      }
      router.refresh();
    } catch {
      setError("Erro de conexão com o servidor.");
    } finally {
      setLoading(false);
    }
  }

  function fillDemoAccount(type: "client" | "barber") {
    if (type === "barber") {
      setEmail("barbeiro@barbershop.com");
      setPassword("123456");
    } else {
      setEmail("cliente@barbershop.com");
      setPassword("123456");
    }
    setError(null);
  }

  return (
    <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-14">
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-6 sm:p-8">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
            <Scissors className="h-5 w-5" />
          </div>
          <h1 className="text-2xl font-bold text-zinc-100">Entrar</h1>
          <p className="mt-1 text-sm text-zinc-400">
            Acesse sua conta para agendar ou gerenciar horários.
          </p>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="email"
              className="mb-1.5 block text-sm font-medium text-zinc-300"
            >
              E-mail
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="seuemail@exemplo.com"
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-amber-500 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-1.5 block text-sm font-medium text-zinc-300"
            >
              Senha
            </label>
            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••"
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-amber-500 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full cursor-pointer rounded-xl bg-amber-500 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Entrando..." : "Entrar"}
          </button>
        </form>

        {/* Atalho para recrutadores testarem rapidamente */}
        <div className="mt-6 rounded-xl border border-zinc-800 bg-zinc-950/70 p-4">
          <p className="text-xs font-medium text-zinc-400">
            Contas de demonstração (preenchimento rápido):
          </p>
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => fillDemoAccount("client")}
              className="cursor-pointer rounded-lg border border-zinc-700 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-amber-500/50 hover:text-amber-300"
            >
              Testar como Cliente
            </button>
            <button
              type="button"
              onClick={() => fillDemoAccount("barber")}
              className="cursor-pointer rounded-lg border border-zinc-700 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-amber-500/50 hover:text-amber-300"
            >
              Testar como Barbeiro
            </button>
          </div>
        </div>

        <p className="mt-6 text-center text-sm text-zinc-400">
          Ainda não tem conta?{" "}
          <Link
            href="/cadastro"
            className="font-medium text-amber-400 hover:text-amber-300"
          >
            Cadastre-se
          </Link>
        </p>
      </div>
    </div>
  );
}
