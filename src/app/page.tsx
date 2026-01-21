import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#f6f8f7] dark:bg-[#122017] text-[#0f1a13] dark:text-[#f6f8f7] p-4 font-sans">
      <div className="w-full max-w-md p-8 rounded-2xl bg-white dark:bg-[#1c3024] shadow-sm border border-[#d1e6d8] dark:border-[#2a4535] text-center">
        <div className="flex justify-center mb-6">
          <div className="w-16 h-16 bg-[#e0f7e9] dark:bg-[#1fdb64]/20 rounded-full flex items-center justify-center text-[#1fdb64]">
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
        </div>

        <h1 className="text-3xl font-bold mb-3 tracking-tight">Micro SaaS Yupoo</h1>

        <p className="text-gray-500 dark:text-gray-400 mb-8 leading-relaxed">
          Importe produtos do Yupoo automaticamente. Baixe imagens, organize catálogos e ganhe tempo.
        </p>

        <div className="flex flex-col gap-3">
          <Link
            href="/dashboard"
            className="w-full py-4 bg-[#1fdb64] text-white font-bold rounded-xl hover:bg-[#1bc957] transition-all transform hover:scale-[1.02] active:scale-[0.98] shadow-lg shadow-[#1fdb64]/20 flex items-center justify-center gap-2"
          >
            <span suppressHydrationWarning>Acessar Dashboard</span> <ArrowRight size={20} />
          </Link>

          <Link
            href="/login"
            className="w-full py-4 bg-transparent text-[#0f1a13] dark:text-white font-semibold rounded-xl border border-[#d1e6d8] dark:border-[#2a4535] hover:bg-gray-50 dark:hover:bg-[#2a4535]/50 transition-colors"
          >
            Já tenho conta
          </Link>
        </div>
      </div>

      <p className="mt-8 text-xs text-gray-400 dark:text-gray-600">
        © 2024 Micro SaaS Yupoo. Todos os direitos reservados.
      </p>
    </div>
  );
}
