import { useQuery } from '@tanstack/react-query';
import api from '../lib/api';
import type { Venue } from '../types/venue';

export function useVenue(slug: string) {
  return useQuery({
    queryKey: ['venue', slug],
    queryFn: async () => {
      const response = await api.get<{ data: { venue: Venue } }>(`/venues/${slug}`);
      return response.data.data.venue;
    },
  });
}

export function useActiveVenues() {
  return useQuery({
    queryKey: ['venues', 'active'],
    queryFn: async () => {
      const response = await api.get<{ data: { venues: Venue[] } }>('/venues');
      return response.data.data.venues;
    },
  });
}
