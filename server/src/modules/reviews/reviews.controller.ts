import { Request, Response, NextFunction } from 'express';
import { reviewsService } from './reviews.service.js';

export const reviewsController = {
  // ─── Public ─────────────────────────────────────────────

  getPublicReviews: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const query = {
        page: req.query.page ? Number(req.query.page) : undefined,
        limit: req.query.limit ? Number(req.query.limit) : undefined,
        rating: req.query.rating ? Number(req.query.rating) : undefined,
        featured: req.query.featured === 'true',
        menuItemId: req.query.menuItemId as string,
        sort: req.query.sort as string,
      };
      const data = await reviewsService.getPublicReviews(query);
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  },

  getItemReviews: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const menuItemId = req.params.menuItemId as string;
      const data = await reviewsService.getItemReviews(menuItemId, {
        page: req.query.page ? Number(req.query.page) : undefined,
        limit: req.query.limit ? Number(req.query.limit) : undefined,
      });
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  },

  verifyToken: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const token = req.params.token as string;
      const data = await reviewsService.verifyToken(token);
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  },

  submitReview: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const {
        token, reviews, isAnonymous,
        menuItemId, rating, reviewText, photoUrl, photoPublicId,
      } = req.body;
      const data = await reviewsService.submitReview({
        token, reviews, isAnonymous,
        menuItemId, rating, reviewText, photoUrl, photoPublicId,
      });
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  },

  uploadPhoto: async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.file) {
        return res.status(400).json({ success: false, message: 'No photo provided' });
      }
      const data = await reviewsService.uploadReviewPhoto(req.file.buffer);
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  },

  // ─── Admin ──────────────────────────────────────────────

  getAdminReviews: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const query = {
        status: req.query.status as string,
        rating: req.query.rating ? Number(req.query.rating) : undefined,
        flagged: req.query.flagged === 'true',
        hasFlags: req.query.hasFlags === 'true',
        menuItemId: req.query.menuItemId as string,
        search: req.query.search as string,
        dateFrom: req.query.dateFrom as string,
        dateTo: req.query.dateTo as string,
        page: req.query.page ? Number(req.query.page) : undefined,
        limit: req.query.limit ? Number(req.query.limit) : undefined,
      };
      const data = await reviewsService.getAdminReviews(query);
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  },

  getAnalytics: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await reviewsService.getAnalytics();
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  },

  updateStatus: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = req.params.id as string;
      const status = req.body.status as 'approved' | 'rejected' | 'featured';
      const data = await reviewsService.updateReviewStatus(id, status);
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  },

  bulkUpdateStatus: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { ids, status } = req.body as { ids: string[]; status: 'approved' | 'rejected' | 'featured' };
      const data = await reviewsService.bulkUpdateStatus(ids, status);
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  },

  addReply: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = req.params.id as string;
      const { text, replierName } = req.body;
      const data = await reviewsService.addAdminReply(id, text, replierName || 'METRO Kitchen');
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  },

  deleteReply: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = req.params.id as string;
      const data = await reviewsService.deleteAdminReply(id);
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  },

  reorderFeatured: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { orderedIds } = req.body;
      const data = await reviewsService.reorderFeatured(orderedIds);
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  },

  deleteReview: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = req.params.id as string;
      const confirm = req.body?.confirm ?? req.query.confirm === 'true';
      if (!confirm) {
        return res.status(400).json({ success: false, message: 'Confirmation required' });
      }
      const data = await reviewsService.deleteReview(id);
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  },
};
