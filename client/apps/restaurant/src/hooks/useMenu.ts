import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import type { PublicMenuSection, PublicMenuItem } from '@/types/restaurant';

export function usePublicMenu() {
  return useQuery({
    queryKey: ['public-menu'],
    queryFn: async () => {
      const res = await api.get<{ data: { menu: PublicMenuSection[] } }>('/menu');
      return res.data.data.menu;
    },
    staleTime: 2 * 60 * 1000, // 2 min cache
  });
}

export function useFeaturedItems(limit = 6) {
  return useQuery({
    queryKey: ['featured-items', limit],
    queryFn: async () => {
      const res = await api.get<{ data: { items: PublicMenuItem[] } }>(`/menu/featured?limit=${limit}`);
      return res.data.data.items;
    },
    staleTime: 5 * 60 * 1000,
  });
}
