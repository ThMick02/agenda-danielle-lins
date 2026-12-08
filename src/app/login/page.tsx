"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarCheck2, Lock, Mail, Stethoscope, UserCheck } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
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

      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Erro de conexão ao tentar entrar.");
    } finally {
      setLoading(false);
    }
  }

  function fillDemo(demoEmail: string, demoPassword: string) {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError(null);
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Painel institucional */}
      <div className="lg:w-1/2 bg-gradient-to-br from-teal-700 via-teal-800 to-slate-900 text-white p-8 lg:p-14 flex flex-col justify-between">
        <div>
          <div className="inline-flex items-center gap-2.5 bg-white/10 backdrop-blur px-3.5 py-2 rounded-full text-sm font-medium">
            <CalendarCheck2 className="w-4 h-4 text-teal-200" />
            <span>Instrumentação Cirúrgica</span>
          </div>

          <h1 className="mt-8 text-3xl lg:text-4xl font-bold tracking-tight leading-tight">
            Agenda Danielle Lins
          </h1>
          <p className="mt-4 text-teal-100/90 text-base lg:text-lg max-w-md leading-relaxed">
            Centralize solicitações de instrumentação cirúrgica, documentos
            hospitalares em PDF, disponibilidade de agenda e avaliações
            pós-cirurgia em um só lugar.
          </p>
        </div>

        <div className="mt-10 grid sm:grid-cols-2 gap-4">
          <div className="rounded-xl bg-white/10 border border-white/10 p-4">
            <Stethoscope className="w-5 h-5 text-teal-200 mb-2" />
            <h3 className="font-semibold text-sm">Para Médicas</h3>
            <p className="text-xs text-teal-100/80 mt-1">
              Consulte horários livres, anexe o PDF exigido pelo hospital e
              avalie o serviço após a cirurgia.
            </p>
          </div>
          <div className="rounded-xl bg-white/10 border border-white/10 p-4">
            <UserCheck className="w-5 h-5 text-teal-200 mb-2" />
            <h3 className="font-semibold text-sm">Para Instrumentadora</h3>
            <p className="text-xs text-teal-100/80 mt-1">
              Visualize a agenda por dia, semana ou mês e aceite ou recuse
              solicitações sem risco de conflito.
            </p>
          </div>
        </div>
      </div>

      {/* Formulário de login */}
      <div className="lg:w-1/2 flex items-center justify-center p-6 sm:p-10 bg-slate-50">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-slate-200 p-7 sm:p-8">
          <h2 className="text-2xl font-bold text-slate-900">Entrar</h2>
          <p className="text-sm text-slate-500 mt-1">
            Acesse com seu e-mail e senha cadastrados.
          </p>

          {error && (
            <div className="mt-4 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="email"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                E-mail
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="seu@email.com"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Senha
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-lg bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white font-medium text-sm transition cursor-pointer"
            >
              {loading ? "Entrando..." : "Acessar Plataforma"}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-slate-600">
            É médica e ainda não tem conta?{" "}
            <Link
              href="/register"
              className="font-semibold text-teal-700 hover:text-teal-800"
            >
              Cadastre-se
            </Link>
          </p>

          {/* Atalhos de demonstração */}
          <div className="mt-6 pt-5 border-t border-slate-200">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400 mb-2.5">
              Contas de demonstração (clique para preencher)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  fillDemo("danielle@instrumentacao.com", "123456")
                }
                className="text-left px-3 py-2 rounded-lg border border-slate-200 hover:border-teal-400 hover:bg-teal-50/50 transition cursor-pointer"
              >
                <div className="text-xs font-semibold text-slate-800">
                  Danielle Lins
                </div>
                <div className="text-[11px] text-teal-700">Instrumentadora</div>
              </button>
              <button
                type="button"
                onClick={() => fillDemo("camila@medica.com", "123456")}
                className="text-left px-3 py-2 rounded-lg border border-slate-200 hover:border-teal-400 hover:bg-teal-50/50 transition cursor-pointer"
              >
                <div className="text-xs font-semibold text-slate-800">
                  Dra. Camila Rocha
                </div>
                <div className="text-[11px] text-slate-500">Médica</div>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
