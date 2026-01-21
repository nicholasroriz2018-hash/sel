'use client';

import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { LayoutGrid, Package, Users, Settings, LogOut, SquareStack } from 'lucide-react';

export default function AppSidebar() {
    const pathname = usePathname();

    const menuItems = [
        { name: 'Dashboard', icon: LayoutGrid, path: '/dashboard' },
        { name: 'Produtos', icon: Package, path: '/products' },
        { name: 'Fornecedores', icon: Users, path: '/suppliers' }, // Assuming route, or /dashboard if it's the same
        { name: 'Configurações', icon: Settings, path: '/settings' },
    ];

    const isActive = (path: string) => {
        if (path === '/dashboard' && pathname === '/dashboard') return true;
        if (path !== '/dashboard' && pathname.startsWith(path)) return true;
        return false;
    };

    return (
        <aside className="hidden md:flex flex-col w-64 h-screen bg-white dark:bg-card-dark border-r border-gray-100 dark:border-white/5 sticky top-0">
            {/* Logo Area */}
            <div className="p-8 pb-8 flex items-center gap-3">
                <div className="bg-[#122017] flex items-center justify-center p-2 rounded-lg">
                    <SquareStack className="text-[#1fdb64]" size={20} />
                </div>
                <span className="text-xl font-bold text-[#0f1a13] dark:text-white tracking-tight">ScrapSave</span>
            </div>

            {/* Navigation */}
            <nav className="flex-1 px-4 space-y-2">
                {menuItems.map((item) => (
                    <Link
                        key={item.path}
                        href={item.path}
                        className={`flex items-center gap-3 px-4 py-3.5 rounded-xl transition-all duration-200 group font-medium ${isActive(item.path)
                                ? 'bg-[#e0f7e9] dark:bg-[#1fdb64]/20 text-[#1fdb64]'
                                : 'text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-white/5 hover:text-[#0f1a13] dark:hover:text-white'
                            }`}
                    >
                        <item.icon
                            size={22}
                            className={isActive(item.path) ? 'text-[#1fdb64]' : 'text-gray-400 group-hover:text-current'}
                        />
                        <span>{item.name}</span>
                    </Link>
                ))}
            </nav>

            {/* Logout - Bottom */}
            <div className="p-4 mt-auto">
                <button className="flex w-full items-center gap-3 px-4 py-3 rounded-xl text-gray-500 dark:text-gray-400 hover:bg-red-50 hover:text-red-500 transition-colors">
                    <LogOut size={22} />
                    <span className="font-medium">Sair</span>
                </button>
            </div>
        </aside>
    );
}
