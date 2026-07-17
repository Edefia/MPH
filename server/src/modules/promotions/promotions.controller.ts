import { Request, Response, NextFunction } from 'express';
import { promotionsService } from './promotions.service.js';
import { parsePagination } from '../../shared/utils/pagination.js';

export const promotionsController = {
  // ─── Public ─────────────────────────────────────────────
  
  validatePromotion: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { code, cartTotal, itemIds } = req.body;
      const data = await promotionsService.validatePromotion({ code, cartTotal, itemIds });
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  },

  // ─── Admin ──────────────────────────────────────────────

  createPromotion: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await promotionsService.createPromotion(req.body);
      res.status(201).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  },

  getPromotions: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const pagination = parsePagination(req);
      const query = {
        ...pagination,
        status: req.query.status as string,
        search: req.query.search as string,
      };
      const data = await promotionsService.getPromotions(query);
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  },

  getPromotionById: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = req.params.id as string;
      const data = await promotionsService.getPromotionById(id);
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  },

  updatePromotion: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = req.params.id as string;
      const data = await promotionsService.updatePromotion(id, req.body);
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  },

  deletePromotion: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = req.params.id as string;
      const data = await promotionsService.deletePromotion(id);
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  },
};
