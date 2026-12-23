"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LogOut, Menu, User, X } from "lucide-react";

interface SessionUser {
  userId: string;
  name: string;
  email: string;
  role: "CLIENT" | "BARBER" | "ADMIN";
}

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadSession() {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        if (!active) return;
        if (res.ok) {
          const data = await res.json();
          setUser(data.user ?? null);
        } else {
          setUser(null);
        }
      } catch {
        if (active) setUser(null);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadSession();
    setMenuOpen(false);

    return () => {
      active = false;
    };
  }, [pathname]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    router.push("/");
    router.refresh();
  }

  const isBarber = user?.role === "BARBER" || user?.role === "ADMIN";
  const firstName = user?.name.trim().split(/\s+/)[0] ?? "";

  const navLinkClass = (href: string) =>
    `text-sm font-medium transition-colors ${
      pathname === href
        ? "text-amber-400"
        : "text-zinc-300 hover:text-zinc-100"
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center">
            <img
              src="/barba.png"
              alt="Barba"
              className="h-7 w-7 object-contain"
            />
          </span>
          <span className="text-lg font-bold tracking-tight text-zinc-100">
            Barber<span className="text-amber-400"> Shop</span>
          </span>
        </Link>

        {/* Navegação Desktop */}
        <nav className="hidden items-center gap-6 md:flex">
          <Link href="/" className={navLinkClass("/")}>
            Início
          </Link>
          <Link href="/agendar" className={navLinkClass("/agendar")}>
            Agendar
          </Link>
          {user && !isBarber && (
            <Link
              href="/meus-agendamentos"
              className={navLinkClass("/meus-agendamentos")}
            >
              Meus Agendamentos
            </Link>
          )}
          {isBarber && (
            <Link href="/barbeiro" className={navLinkClass("/barbeiro")}>
              Painel do Barbeiro
            </Link>
          )}
        </nav>

        {/* Ações do usuário (Desktop) */}
        <div className="hidden items-center gap-3 md:flex">
          {loading ? (
            <div className="h-9 w-28 animate-pulse rounded-lg bg-zinc-800" />
          ) : user ? (
            <>
              <div className="flex items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-sm">
                <User className="h-4 w-4 text-amber-400" />
                <span className="max-w-[140px] truncate text-zinc-200">
                  {firstName ? `Olá, ${firstName}` : "Olá"}
                </span>
                <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[11px] font-medium text-amber-400">
                  {isBarber ? "Barbeiro" : "Cliente"}
                </span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-800 px-3 py-2 text-sm text-zinc-300 transition hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-300"
              >
                <LogOut className="h-4 w-4" />
                Sair
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-lg px-3.5 py-2 text-sm font-medium text-zinc-300 transition hover:text-zinc-100"
              >
                Entrar
              </Link>
              <Link
                href="/cadastro"
                className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-zinc-950 transition hover:bg-amber-400"
              >
                Criar conta
              </Link>
            </>
          )}
        </div>

        {/* Botão Menu Mobile */}
        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-label="Abrir menu"
          className="flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-800 text-zinc-200 md:hidden"
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Menu Mobile */}
      {menuOpen && (
        <div className="border-t border-zinc-800 bg-zinc-950 px-4 py-4 md:hidden">
          <div className="flex flex-col gap-3">
            <Link href="/" className={navLinkClass("/")}>
              Início
            </Link>
            <Link href="/agendar" className={navLinkClass("/agendar")}>
              Agendar
            </Link>
            {user && !isBarber && (
              <Link
                href="/meus-agendamentos"
                className={navLinkClass("/meus-agendamentos")}
              >
                Meus Agendamentos
              </Link>
            )}
            {isBarber && (
              <Link href="/barbeiro" className={navLinkClass("/barbeiro")}>
                Painel do Barbeiro
              </Link>
            )}

            <div className="mt-2 border-t border-zinc-800 pt-3">
              {user ? (
                <div className="flex items-center justify-between">
                  <div className="text-sm text-zinc-300">
                    <p className="font-medium text-zinc-100">
                      {firstName ? `Olá, ${firstName}` : "Olá"}
                    </p>
                    <p className="text-xs text-zinc-400">{user.email}</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/40 px-3 py-1.5 text-sm text-red-300"
                  >
                    <LogOut className="h-4 w-4" />
                    Sair
                  </button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <Link
                    href="/login"
                    className="flex-1 rounded-lg border border-zinc-700 py-2 text-center text-sm font-medium text-zinc-200"
                  >
                    Entrar
                  </Link>
                  <Link
                    href="/cadastro"
                    className="flex-1 rounded-lg bg-amber-500 py-2 text-center text-sm font-semibold text-zinc-950"
                  >
                    Criar conta
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
