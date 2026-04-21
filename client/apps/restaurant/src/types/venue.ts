export interface VenueContact {
  phone: string;
  email: string;
}

export interface VenueHighlight {
  title: string;
  description: string;
  image: string;
}

export interface VenueImages {
  hero: string;
  gallery: string[];
  featured: string[];
}

export interface Venue {
  id: string;
  name: string;
  slug: string;
  tagline: string;
  description: string;
  cuisine: string;
  style?: string;
  dressCode?: string;
  experience: string;
  specialty: string;
  hours: string;
  contact: VenueContact;
  images: VenueImages;
  menuUrl: string;
  reservationLink: string;
  highlights: VenueHighlight[];
  isActive: boolean;
}

export interface Reservation {
  venue: string;
  name: string;
  email: string;
  phone: string;
  date: string;
  time: string;
  guests: number;
  specialRequests?: string;
}

export interface MenuItem {
  id: string;
  name: string;
  category: { id: string; name: string };
  description: string;
  price: number;
  image: string;
  isAvailable: boolean;
  tags: string[];
}

export interface MenuCategory {
  id: string;
  name: string;
  description: string;
  image: string;
}
