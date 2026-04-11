import { Request, Response, NextFunction } from 'express';
import { restaurantService } from './restaurant.service.js';
import { apiResponse } from '../../shared/utils/apiResponse.js';
import { parsePagination } from '../../shared/utils/pagination.js';

class RestaurantController {
  // Categories
  async createCategory(req: Request, res: Response, next: NextFunction) {
    try { const cat = await restaurantService.createCategory(req.body); apiResponse({ res, statusCode: 201, message: 'Category created', data: { category: cat } }); } catch (e) { next(e); }
  }
  async getCategories(_req: Request, res: Response, next: NextFunction) {
    try { const cats = await restaurantService.getCategories(); apiResponse({ res, message: 'Categories retrieved', data: { categories: cats } }); } catch (e) { next(e); }
  }
  async updateCategory(req: Request, res: Response, next: NextFunction) {
    try { const cat = await restaurantService.updateCategory(req.params.id as string, req.body); apiResponse({ res, message: 'Category updated', data: { category: cat } }); } catch (e) { next(e); }
  }
  // Menu Items
  async createMenuItem(req: Request, res: Response, next: NextFunction) {
    try { const item = await restaurantService.createMenuItem(req.body); apiResponse({ res, statusCode: 201, message: 'Menu item created', data: { item } }); } catch (e) { next(e); }
  }
  async getMenuItems(req: Request, res: Response, next: NextFunction) {
    try { const pagination = parsePagination(req); const result = await restaurantService.getMenuItems(pagination, req.query as any); apiResponse({ res, message: 'Menu items retrieved', data: { items: result.items }, meta: result.meta }); } catch (e) { next(e); }
  }
  async updateMenuItem(req: Request, res: Response, next: NextFunction) {
    try { const item = await restaurantService.updateMenuItem(req.params.id as string, req.body); apiResponse({ res, message: 'Menu item updated', data: { item } }); } catch (e) { next(e); }
  }
  async toggleAvailability(req: Request, res: Response, next: NextFunction) {
    try { const item = await restaurantService.toggleAvailability(req.params.id as string); apiResponse({ res, message: `Item ${item.isAvailable ? 'available' : 'unavailable'}`, data: { item } }); } catch (e) { next(e); }
  }
  async deleteMenuItem(req: Request, res: Response, next: NextFunction) {
    try { await restaurantService.deleteMenuItem(req.params.id as string); apiResponse({ res, message: 'Menu item deleted' }); } catch (e) { next(e); }
  }
  // Orders
  async createOrder(req: Request, res: Response, next: NextFunction) {
    try { const order = await restaurantService.createOrder(req.body, req.user!.userId); apiResponse({ res, statusCode: 201, message: 'Order placed', data: { order } }); } catch (e) { next(e); }
  }
  async getOrders(req: Request, res: Response, next: NextFunction) {
    try {
      const pagination = parsePagination(req);
      const customerId = req.user!.role === 'tenant' ? req.user!.userId : undefined;
      const result = await restaurantService.getOrders(pagination, req.query as any, customerId);
      apiResponse({ res, message: 'Orders retrieved', data: { orders: result.orders }, meta: result.meta });
    } catch (e) { next(e); }
  }
  async getOrderById(req: Request, res: Response, next: NextFunction) {
    try { const order = await restaurantService.getOrderById(req.params.id as string); apiResponse({ res, message: 'Order retrieved', data: { order } }); } catch (e) { next(e); }
  }
  async updateOrderStatus(req: Request, res: Response, next: NextFunction) {
    try { const order = await restaurantService.updateOrderStatus(req.params.id as string, req.body.status, req.user!.userId); apiResponse({ res, message: 'Order status updated', data: { order } }); } catch (e) { next(e); }
  }
  async getKitchenQueue(_req: Request, res: Response, next: NextFunction) {
    try { const queue = await restaurantService.getKitchenQueue(); apiResponse({ res, message: 'Kitchen queue', data: { queue } }); } catch (e) { next(e); }
  }
  async getStats(_req: Request, res: Response, next: NextFunction) {
    try { const stats = await restaurantService.getStats(); apiResponse({ res, message: 'Restaurant stats', data: { stats } }); } catch (e) { next(e); }
  }
}

export const restaurantController = new RestaurantController();
