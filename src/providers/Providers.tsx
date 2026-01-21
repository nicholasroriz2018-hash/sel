'use client';

import { createContext, useContext, useEffect, useState } from 'react';

type Theme = 'dark' | 'light';
type Language = 'pt' | 'en' | 'es';

interface ThemeContextType {
    theme: Theme;
    toggleTheme: () => void;
}

interface LanguageContextType {
    language: Language;
    setLanguage: (lang: Language) => void;
    t: (key: string) => string;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);
const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

// Simple Translation Dictionary
const translations: Record<Language, Record<string, string>> = {
    pt: {
        'settings.title': 'Configurações',
        'settings.account': 'MINHA CONTA',
        'settings.edit_profile': 'Editar Perfil',
        'settings.change_password': 'Alterar Senha',
        'settings.notifications': 'NOTIFICAÇÕES',
        'settings.new_extractions': 'Novas Extrações',
        'settings.promotions': 'Promoções',
        'settings.general': 'GERAL',
        'settings.language': 'Idioma',
        'settings.dark_mode': 'Modo Escuro',
        'settings.terms': 'Termos de Serviço',
        'settings.privacy': 'Política de Privacidade',
        'settings.logout': 'Sair',
        'settings.save': 'Salvar Alterações',
        'settings.update_password': 'Atualizar Senha',
        'dashboard.title': 'Fornecedores',
        'dashboard.search_placeholder': 'Buscar fornecedores',
        'dashboard.add_supplier': 'Adicionar Fornecedor',
        'dashboard.no_suppliers': 'Nenhum fornecedor',
        'dashboard.importing': 'Importando...',
        'products.title': 'Produtos',
        'products.search_placeholder': 'Buscar produtos...',
        'products.add_product': 'Adicionar Produto',
        'products.no_products': 'Nenhum produto',
        'products.processing': 'Processando...',
        'sidebar.dashboard': 'Dashboard',
        'sidebar.products': 'Produtos',
        'sidebar.suppliers': 'Fornecedores',
        'sidebar.settings': 'Configurações',
        'common.back': 'Voltar',
        'common.loading': 'Carregando...',
        'common.terms': 'Termos de Serviço',
        'common.privacy': 'Política de Privacidade',
        'product_detail.details': 'Detalhes',
        'product_detail.no_images': 'Sem imagens',
        'product_detail.supplier': 'Fornecedor',
        'product_detail.estimated_price': 'Preço Estimado',
        'product_detail.price_on_request': 'Sob Consulta',
        'product_detail.view_yupoo': 'Ver no Yupoo',
        'product_detail.opens_new_tab': 'Abre o link original em nova aba.',
        'product_detail.not_found': 'Produto não encontrado',
        'product_detail.ai_description': 'Descrição IA',
        'product_detail.freight_cost': 'Frete Estimado',
        'product_detail.estimated_weight': 'Peso Estimado',
        'auth.login': 'Entrar',
        'auth.email': 'Email',
        'auth.email_placeholder': 'Digite seu email',
        'auth.password': 'Senha',
        'auth.password_placeholder': 'Digite sua senha',
        'auth.no_account': 'Não tem uma conta?',
        'auth.create_account': 'Criar Conta',
        'auth.logging_in': 'Entrando...',
        'auth.terms_agreement': 'Ao entrar, você concorda com nossos',
        'auth.signup_agreement': 'Ao se cadastrar, você concorda com nossos',
        'auth.create_account_title': 'Criar Conta',
        'auth.signup_button': 'Cadastrar',
        'auth.signing_up': 'Criando conta...',
        'auth.has_account': 'Já tem uma conta?',
        'auth.login_link': 'Entrar',
    },
    en: {
        'settings.title': 'Settings',
        'settings.account': 'MY ACCOUNT',
        'settings.edit_profile': 'Edit Profile',
        'settings.change_password': 'Change Password',
        'settings.notifications': 'NOTIFICATIONS',
        'settings.new_extractions': 'New Extractions',
        'settings.promotions': 'Promotions',
        'settings.general': 'GENERAL',
        'settings.language': 'Language',
        'settings.dark_mode': 'Dark Mode',
        'settings.terms': 'Terms of Service',
        'settings.privacy': 'Privacy Policy',
        'settings.logout': 'Logout',
        'settings.save': 'Save Changes',
        'settings.update_password': 'Update Password',
        'dashboard.title': 'Suppliers',
        'dashboard.search_placeholder': 'Search suppliers',
        'dashboard.add_supplier': 'Add Supplier',
        'dashboard.no_suppliers': 'No suppliers',
        'dashboard.importing': 'Importing...',
        'products.title': 'Products',
        'products.search_placeholder': 'Search products...',
        'products.add_product': 'Add Product',
        'products.no_products': 'No products',
        'products.processing': 'Processing...',
        'sidebar.dashboard': 'Dashboard',
        'sidebar.products': 'Products',
        'sidebar.suppliers': 'Suppliers',
        'sidebar.settings': 'Settings',
        'common.back': 'Back',
        'common.loading': 'Loading...',
        'common.terms': 'Terms of Service',
        'common.privacy': 'Privacy Policy',
        'product_detail.details': 'Details',
        'product_detail.no_images': 'No images',
        'product_detail.supplier': 'Supplier',
        'product_detail.estimated_price': 'Estimated Price',
        'product_detail.price_on_request': 'On Request',
        'product_detail.view_yupoo': 'View on Yupoo',
        'product_detail.opens_new_tab': 'Opens original link in new tab.',
        'product_detail.not_found': 'Product not found',
        'product_detail.ai_description': 'AI Description',
        'product_detail.freight_cost': 'Estimated Freight',
        'product_detail.estimated_weight': 'Estimated Weight',
        'auth.login': 'Login',
        'auth.email': 'Email',
        'auth.email_placeholder': 'Enter your email',
        'auth.password': 'Password',
        'auth.password_placeholder': 'Enter your password',
        'auth.no_account': 'Don\'t have an account?',
        'auth.create_account': 'Create Account',
        'auth.logging_in': 'Logging in...',
        'auth.terms_agreement': 'By logging in, you agree to our',
        'auth.signup_agreement': 'By signing up, you agree to our',
        'auth.create_account_title': 'Create Account',
        'auth.signup_button': 'Sign Up',
        'auth.signing_up': 'Signing up...',
        'auth.has_account': 'Already have an account?',
        'auth.login_link': 'Login',
    },
    es: {
        'settings.title': 'Configuraciones',
        'settings.account': 'MI CUENTA',
        'settings.edit_profile': 'Editar Perfil',
        'settings.change_password': 'Cambiar Contraseña',
        'settings.notifications': 'NOTIFICACIONES',
        'settings.new_extractions': 'Nuevas Extracciones',
        'settings.promotions': 'Promociones',
        'settings.general': 'GENERAL',
        'settings.language': 'Idioma',
        'settings.dark_mode': 'Modo Oscuro',
        'settings.terms': 'Términos de Servicio',
        'settings.privacy': 'Política de Privacidad',
        'settings.logout': 'Cerrar Sesión',
        'settings.save': 'Guardar Cambios',
        'settings.update_password': 'Actualizar Contraseña',
        'dashboard.title': 'Proveedores',
        'dashboard.search_placeholder': 'Buscar proveedores',
        'dashboard.add_supplier': 'Añadir Proveedor',
        'dashboard.no_suppliers': 'Ningún proveedor',
        'dashboard.importing': 'Importando...',
        'products.title': 'Productos',
        'products.search_placeholder': 'Buscar productos...',
        'products.add_product': 'Añadir Producto',
        'products.no_products': 'Ningún producto',
        'products.processing': 'Procesando...',
        'sidebar.dashboard': 'Dashboard',
        'sidebar.products': 'Productos',
        'sidebar.suppliers': 'Proveedores',
        'sidebar.settings': 'Configuraciones',
        'common.back': 'Volver',
        'common.loading': 'Cargando...',
        'common.terms': 'Términos de Servicio',
        'common.privacy': 'Política de Privacidad',
        'product_detail.details': 'Detalles',
        'product_detail.no_images': 'Sin imágenes',
        'product_detail.supplier': 'Proveedor',
        'product_detail.estimated_price': 'Precio Estimado',
        'product_detail.price_on_request': 'A Consultar',
        'product_detail.view_yupoo': 'Ver en Yupoo',
        'product_detail.opens_new_tab': 'Abre el enlace original en una nueva pestaña.',
        'product_detail.not_found': 'Producto no encontrado',
        'product_detail.ai_description': 'Descripción IA',
        'product_detail.freight_cost': 'Flete Estimado',
        'product_detail.estimated_weight': 'Peso Estimado',
        'auth.login': 'Iniciar Sesión',
        'auth.email': 'Correo Electrónico',
        'auth.email_placeholder': 'Ingrese su correo',
        'auth.password': 'Contraseña',
        'auth.password_placeholder': 'Ingrese su contraseña',
        'auth.no_account': '¿No tienes una cuenta?',
        'auth.create_account': 'Crear Cuenta',
        'auth.logging_in': 'Iniciando sesión...',
        'auth.terms_agreement': 'Al iniciar sesión, aceptas nuestros',
        'auth.signup_agreement': 'Al registrarte, aceptas nuestros',
        'auth.create_account_title': 'Crear Cuenta',
        'auth.signup_button': 'Registrarse',
        'auth.signing_up': 'Creando cuenta...',
        'auth.has_account': '¿Ya tienes una cuenta?',
        'auth.login_link': 'Iniciar Sesión',
    }
};

export function Providers({ children }: { children: React.ReactNode }) {
    const [theme, setTheme] = useState<Theme>('dark');
    const [language, setLanguageState] = useState<Language>('pt');

    // Initialize state from local storage on mount
    useEffect(() => {
        // Theme
        const savedTheme = localStorage.getItem('theme') as Theme;
        if (savedTheme) {
            setTheme(savedTheme);
            if (savedTheme === 'dark') {
                document.documentElement.classList.add('dark');
            } else {
                document.documentElement.classList.remove('dark');
            }
        } else {
            // Default to dark
            setTheme('dark');
            document.documentElement.classList.add('dark');
        }

        // Language
        const savedLang = localStorage.getItem('language') as Language;
        if (savedLang && ['pt', 'en', 'es'].includes(savedLang)) {
            setLanguageState(savedLang);
        }
    }, []);

    const toggleTheme = () => {
        const newTheme = theme === 'dark' ? 'light' : 'dark';
        setTheme(newTheme);
        localStorage.setItem('theme', newTheme);
        if (newTheme === 'dark') {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
    };

    const setLanguage = (lang: Language) => {
        setLanguageState(lang);
        localStorage.setItem('language', lang);
    };

    const t = (key: string): string => {
        return translations[language][key] || key;
    };

    return (
        <ThemeContext.Provider value={{ theme, toggleTheme }}>
            <LanguageContext.Provider value={{ language, setLanguage, t }}>
                {children}
            </LanguageContext.Provider>
        </ThemeContext.Provider>
    );
}

export const useTheme = () => {
    const context = useContext(ThemeContext);
    if (!context) throw new Error('useTheme must be used within a Providers');
    return context;
};

export const useLanguage = () => {
    const context = useContext(LanguageContext);
    if (!context) throw new Error('useLanguage must be used within a Providers');
    return context;
};
