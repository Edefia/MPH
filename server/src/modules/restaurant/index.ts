import { Router } from 'express';
import posRoutes from './restaurant.routes.js';
import publicRoutes from './public.routes.js';

const restaurantRoutes = Router();

// Mount public routes at /public
restaurantRoutes.use('/public', publicRoutes);

// Mount existing POS routes directly at /
restaurantRoutes.use('/', posRoutes);

export { restaurantRoutes };
export { restaurantService } from './restaurant.service.js';
export { MenuCategory, MenuItem, Order } from './restaurant.model.js';
export { Venue, Reservation } from './venue.model.js';
