import { create } from 'zustand';

interface ThemeState {
  theme: 'dark' | 'light';
  sidebarCollapsed: boolean;
  sidebarMobileOpen: boolean;

  toggleTheme: () => void;
  setTheme: (theme: 'dark' | 'light') => void;
  toggleSidebar: () => void;
  setSidebarMobileOpen: (open: boolean) => void;
}

export const useThemeStore = create<ThemeState>((set) => ({
  theme: (localStorage.getItem('metro-theme') as 'dark' | 'light') || 'light',
  sidebarCollapsed: localStorage.getItem('metro-sidebar') === 'collapsed',
  sidebarMobileOpen: false,

  toggleTheme: () =>
    set((state) => {
      const newTheme = state.theme === 'dark' ? 'light' : 'dark';
      localStorage.setItem('metro-theme', newTheme);
      document.documentElement.setAttribute('data-theme', newTheme);
      return { theme: newTheme };
    }),

  setTheme: (theme) => {
    localStorage.setItem('metro-theme', theme);
    document.documentElement.setAttribute('data-theme', theme);
    set({ theme });
  },

  toggleSidebar: () =>
    set((state) => {
      const collapsed = !state.sidebarCollapsed;
      localStorage.setItem('metro-sidebar', collapsed ? 'collapsed' : 'expanded');
      return { sidebarCollapsed: collapsed };
    }),

  setSidebarMobileOpen: (open) =>
    set({ sidebarMobileOpen: open }),
}));
