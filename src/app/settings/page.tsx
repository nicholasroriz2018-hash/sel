'use client';

import { useState, useEffect, useMemo } from 'react';
import { createClient } from '@/utils/supabase/client';
import { useRouter } from 'next/navigation';
import { useTheme, useLanguage } from '@/providers/Providers';
import {
    User, Lock, Bell, Megaphone, Globe, FileText,
    Shield, LogOut, Moon, Sun, ChevronRight, ArrowLeft, X, Loader2
} from 'lucide-react';

export default function SettingsPage() {
    const router = useRouter();
    const supabase = useMemo(() => createClient(), []);
    const { theme, toggleTheme } = useTheme();
    const { language, setLanguage, t } = useLanguage();

    // States
    const [user, setUser] = useState<any>(null);
    const [loading, setLoading] = useState(false);

    // Modals
    const [activeModal, setActiveModal] = useState<'profile' | 'password' | 'language' | null>(null);

    // Form Inputs
    const [fullName, setFullName] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');

    useEffect(() => {
        // Fetch user
        const getUser = async () => {
            const { data: { user } } = await supabase.auth.getUser();
            if (user) {
                setUser(user);
                setFullName(user.user_metadata?.full_name || '');
            } else {
                router.push('/login');
            }
        };
        getUser();
    }, [router, supabase]);

    const handleLogout = async () => {
        await supabase.auth.signOut();
        router.push('/login');
    };

    const handleUpdateProfile = async () => {
        setLoading(true);
        const { error } = await supabase.auth.updateUser({
            data: { full_name: fullName }
        });
        if (error) alert('Erro ao atualizar perfil');
        else {
            alert('Perfil atualizado!');
            setActiveModal(null);
        }
        setLoading(false);
    };

    const handleUpdatePassword = async () => {
        if (newPassword !== confirmPassword) {
            alert('As senhas não coincidem');
            return;
        }
        setLoading(true);
        const { error } = await supabase.auth.updateUser({
            password: newPassword
        });
        if (error) alert('Erro ao atualizar senha: ' + error.message);
        else {
            alert('Senha atualizada com sucesso!');
            setActiveModal(null);
            setNewPassword('');
            setConfirmPassword('');
        }
        setLoading(false);
    };

    const MenuItem = ({ icon: Icon, label, action, toggle, isToggleOn, isRed, value }: any) => (
        <div
            onClick={action && !toggle ? action : undefined}
            className={`flex items-center justify-between p-4 bg-white dark:bg-[#1c2c22] border-b border-gray-50 dark:border-white/5 last:border-none cursor-pointer hover:bg-gray-50 dark:hover:bg-white/5 transition-colors ${isRed ? 'text-red-500' : 'text-[#111714] dark:text-[#f6f8f7]'
                }`}
        >
            <div className="flex items-center gap-4">
                <div className={`h-10 w-10 rounded-full flex items-center justify-center ${isRed
                    ? 'bg-red-50 dark:bg-red-500/10 text-red-500'
                    : 'bg-[#f0f2f1] dark:bg-white/10 text-[#111714] dark:text-[#f6f8f7]'
                    }`}>
                    <Icon size={20} />
                </div>
                <span className="font-medium text-base">{label}</span>
            </div>

            <div className="flex items-center gap-2">
                {value && <span className="text-sm text-gray-500 dark:text-gray-400">{value}</span>}
                {toggle ? (
                    <div
                        onClick={(e) => { e.stopPropagation(); action(); }}
                        className={`w-12 h-7 rounded-full p-1 transition-colors duration-300 relative ${isToggleOn ? 'bg-[#1fdb64]' : 'bg-gray-200 dark:bg-gray-600'
                            }`}
                    >
                        <div className={`h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-300 ${isToggleOn ? 'translate-x-5' : 'translate-x-0'
                            }`} />
                    </div>
                ) : (
                    !isRed && <ChevronRight className="text-gray-400" size={20} />
                )}
            </div>
        </div>
    );

    return (
        <div className="min-h-screen bg-[#f6f8f7] dark:bg-[#112117] font-display text-[#111714] dark:text-[#f6f8f7]">
            {/* Header */}
            <div className="sticky top-0 z-10 bg-[#f6f8f7]/90 dark:bg-[#112117]/90 backdrop-blur-md px-6 py-6 border-b border-transparent">
                <div className="flex items-center gap-4">
                    <button
                        onClick={() => router.back()}
                        className="p-2 -ml-2 hover:bg-black/5 dark:hover:bg-white/10 rounded-full transition-colors"
                    >
                        <ArrowLeft size={24} />
                    </button>
                    <h1 className="text-3xl font-bold tracking-tight">{t('settings.title')}</h1>
                </div>
            </div>

            <div className="px-6 pb-24 max-w-3xl mx-auto space-y-8">

                {/* Minha Conta */}
                <section>
                    <h2 className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3 ml-2">
                        {t('settings.account')}
                    </h2>
                    <div className="rounded-3xl overflow-hidden shadow-sm dark:shadow-none border border-transparent dark:border-white/5 bg-white dark:bg-[#1c2c22]">
                        <MenuItem
                            icon={User}
                            label={t('settings.edit_profile')}
                            action={() => setActiveModal('profile')}
                        />
                        <MenuItem
                            icon={Lock}
                            label={t('settings.change_password')}
                            action={() => setActiveModal('password')}
                        />
                    </div>
                </section>

                {/* Notificações */}
                <section>
                    <h2 className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3 ml-2">
                        {t('settings.notifications')}
                    </h2>
                    <div className="rounded-3xl overflow-hidden shadow-sm dark:shadow-none border border-transparent dark:border-white/5 bg-white dark:bg-[#1c2c22]">
                        <MenuItem
                            icon={Bell}
                            label={t('settings.new_extractions')}
                            toggle
                            isToggleOn={true}
                            action={() => { }}
                        />
                        <MenuItem
                            icon={Megaphone}
                            label={t('settings.promotions')}
                            toggle
                            isToggleOn={false}
                            action={() => { }}
                        />
                    </div>
                </section>

                {/* Geral */}
                <section>
                    <h2 className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3 ml-2">
                        {t('settings.general')}
                    </h2>
                    <div className="rounded-3xl overflow-hidden shadow-sm dark:shadow-none border border-transparent dark:border-white/5 bg-white dark:bg-[#1c2c22]">
                        <MenuItem
                            icon={Globe}
                            label={t('settings.language')}
                            value={language === 'pt' ? 'Português' : language === 'en' ? 'English' : 'Español'}
                            action={() => setActiveModal('language')}
                        />

                        <MenuItem
                            icon={theme === 'dark' ? Moon : Sun}
                            label={t('settings.dark_mode')}
                            toggle
                            isToggleOn={theme === 'dark'}
                            action={toggleTheme}
                        />

                        <MenuItem icon={FileText} label={t('settings.terms')} action={() => { }} />
                        <MenuItem icon={Shield} label={t('settings.privacy')} action={() => { }} />
                    </div>
                </section>

                {/* Logout */}
                <section>
                    <div className="rounded-3xl overflow-hidden shadow-sm dark:shadow-none bg-white dark:bg-[#1c2c22]">
                        <MenuItem
                            icon={LogOut}
                            label={t('settings.logout')}
                            isRed
                            action={handleLogout}
                        />
                    </div>
                </section>

                <p className="text-center text-xs text-gray-400 mt-8">
                    Versão 1.0.2 • Micro SaaS App
                </p>
            </div>

            {/* Modals */}
            {activeModal && (
                <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-white dark:bg-[#1c2c22] w-full max-w-sm rounded-2xl p-6 shadow-2xl animate-in zoom-in-95 duration-200">
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="font-bold text-xl text-[#111714] dark:text-[#f6f8f7]">
                                {activeModal === 'profile' && 'Editar Perfil'}
                                {activeModal === 'password' && 'Alterar Senha'}
                                {activeModal === 'language' && 'Selecionar Idioma'}
                            </h3>
                            <button onClick={() => setActiveModal(null)} className="p-1 hover:bg-gray-100 dark:hover:bg-white/10 rounded-full text-gray-500">
                                <X size={20} />
                            </button>
                        </div>

                        {activeModal === 'profile' && (
                            <div className="space-y-4">
                                <div>
                                    <label className="text-sm text-gray-500 dark:text-gray-400 mb-1 block">Nome Completo</label>
                                    <input
                                        type="text"
                                        value={fullName}
                                        onChange={(e) => setFullName(e.target.value)}
                                        className="w-full bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-xl p-3 text-[#111714] dark:text-white focus:ring-2 focus:ring-[#1fdb64] outline-none"
                                    />
                                </div>
                                <div className="opacity-50 pointer-events-none">
                                    <label className="text-sm text-gray-500 dark:text-gray-400 mb-1 block">Email</label>
                                    <input
                                        type="text"
                                        value={user?.email || ''}
                                        readOnly
                                        className="w-full bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-xl p-3 text-[#111714] dark:text-white"
                                    />
                                    <p className="text-xs text-gray-400 mt-1">O email não pode ser alterado.</p>
                                </div>
                                <button
                                    onClick={handleUpdateProfile}
                                    disabled={loading}
                                    className="w-full bg-[#1fdb64] text-white font-bold py-3 rounded-xl hover:opacity-90 flex items-center justify-center gap-2"
                                >
                                    {loading && <Loader2 className="animate-spin" size={20} />}
                                    Salvar Alterações
                                </button>
                            </div>
                        )}

                        {activeModal === 'password' && (
                            <div className="space-y-4">
                                <div>
                                    <label className="text-sm text-gray-500 dark:text-gray-400 mb-1 block">Nova Senha</label>
                                    <input
                                        type="password"
                                        value={newPassword}
                                        onChange={(e) => setNewPassword(e.target.value)}
                                        className="w-full bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-xl p-3 text-[#111714] dark:text-white focus:ring-2 focus:ring-[#1fdb64] outline-none"
                                    />
                                </div>
                                <div>
                                    <label className="text-sm text-gray-500 dark:text-gray-400 mb-1 block">Confirmar Nova Senha</label>
                                    <input
                                        type="password"
                                        value={confirmPassword}
                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                        className="w-full bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-xl p-3 text-[#111714] dark:text-white focus:ring-2 focus:ring-[#1fdb64] outline-none"
                                    />
                                </div>
                                <button
                                    onClick={handleUpdatePassword}
                                    disabled={loading || !newPassword}
                                    className="w-full bg-[#1fdb64] text-white font-bold py-3 rounded-xl hover:opacity-90 flex items-center justify-center gap-2"
                                >
                                    {loading && <Loader2 className="animate-spin" size={20} />}
                                    Atualizar Senha
                                </button>
                            </div>
                        )}

                        {activeModal === 'language' && (
                            <div className="space-y-2">
                                {['Português', 'English', 'Español'].map((lang) => (
                                    <button
                                        key={lang}
                                        onClick={() => { setLanguage(lang); setActiveModal(null); }}
                                        className={`w-full text-left p-4 rounded-xl transition-colors flex justify-between items-center ${language === lang
                                            ? 'bg-[#1fdb64]/10 text-[#1fdb64] font-bold'
                                            : 'text-[#111714] dark:text-white hover:bg-gray-50 dark:hover:bg-white/5'
                                            }`}
                                    >
                                        {lang}
                                        {language === lang && <ChevronRight size={20} />}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            )}

        </div>
    );
}
