'use client'

import { useActionState } from 'react'
import { login, signup } from './actions'
import Link from 'next/link'

const initialState = {
    error: '',
}

import { useLanguage } from '@/providers/Providers'

export default function LoginPage() {
    const [loginState, loginAction, isLoginPending] = useActionState(login, initialState)
    const { t } = useLanguage()

    return (
        <div className="relative flex h-auto min-h-screen w-full flex-col bg-[#f6f8f7] dark:bg-[#112117] font-sans">
            <header className="flex items-center bg-[#f6f8f7] dark:bg-[#112117] p-4 pb-2 justify-between">
                <Link href="/" className="text-[#0e1b13] dark:text-white flex size-12 shrink-0 items-center justify-center">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                    </svg>
                </Link>
            </header>

            <main className="flex flex-1 flex-col px-4 max-w-md mx-auto w-full">
                <h1 className="text-[#0e1b13] dark:text-white tracking-tight text-[32px] font-bold leading-tight text-left pb-3 pt-6">
                    {t('auth.login')}
                </h1>

                <form className="flex flex-col gap-4 py-3">
                    <label className="flex flex-col flex-1">
                        <p className="text-[#0e1b13] dark:text-gray-300 text-base font-medium leading-normal pb-2">{t('auth.email')}</p>
                        <input
                            name="email"
                            type="email"
                            required
                            className="form-input flex w-full min-w-0 flex-1 resize-none overflow-hidden rounded-lg text-[#0e1b13] dark:text-white focus:outline-0 focus:ring-2 focus:ring-[#1fdb64]/50 border border-[#d1e6d8] dark:border-gray-700 bg-[#f6f8f7] dark:bg-[#112117] focus:border-[#1fdb64] h-14 placeholder:text-gray-400 dark:placeholder:text-gray-500 p-[15px] text-base font-normal leading-normal"
                            placeholder={t('auth.email_placeholder')}
                        />
                    </label>

                    <label className="flex flex-col flex-1">
                        <p className="text-[#0e1b13] dark:text-gray-300 text-base font-medium leading-normal pb-2">{t('auth.password')}</p>
                        <input
                            name="password"
                            type="password"
                            required
                            className="form-input flex w-full min-w-0 flex-1 resize-none overflow-hidden rounded-lg text-[#0e1b13] dark:text-white focus:outline-0 focus:ring-2 focus:ring-[#1fdb64]/50 border border-[#d1e6d8] dark:border-gray-700 bg-[#f6f8f7] dark:bg-[#112117] focus:border-[#1fdb64] h-14 placeholder:text-gray-400 dark:placeholder:text-gray-500 p-[15px] text-base font-normal leading-normal"
                            placeholder={t('auth.password_placeholder')}
                        />
                    </label>

                    {loginState?.error && (
                        <div className="text-red-500 text-sm bg-red-50 dark:bg-red-900/20 p-3 rounded-lg">
                            {loginState.error}
                        </div>
                    )}

                    <div className="mt-8">
                        <button
                            formAction={loginAction}
                            disabled={isLoginPending}
                            className="flex w-full items-center justify-center rounded-lg bg-[#1fdb64] h-14 text-center text-base font-bold leading-normal text-white hover:bg-[#1bc957] disabled:opacity-50 transition-colors"
                        >
                            {isLoginPending ? t('auth.logging_in') : t('auth.login')}
                        </button>
                    </div>
                </form>

                <div className="mt-6 text-center">
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                        {t('auth.no_account')} {' '}
                        <Link href="/signup" className="font-medium text-[#1fdb64] hover:underline">
                            {t('auth.create_account')}
                        </Link>
                    </p>
                </div>

                <div className="mt-auto pb-8 pt-12 text-center text-xs text-gray-500 dark:text-gray-400">
                    <p>
                        {t('auth.terms_agreement')}{' '}
                        <a className="font-medium text-[#1fdb64]" href="#">{t('common.terms')}</a>
                        {' '}e{' '}
                        <a className="font-medium text-[#1fdb64]" href="#">{t('common.privacy')}</a>.
                    </p>
                </div>
            </main>
        </div>
    )
}
