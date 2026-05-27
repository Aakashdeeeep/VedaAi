import { Router, Request, Response } from 'express';
import Paper from '../models/Paper';
import { cacheMiddleware } from '../middleware/cache';

const router = Router();

// GET /api/papers/:id - get paper by id, cached 1hr
router.get('/:id', cacheMiddleware(3600), async (req: Request, res: Response) => {
  try {
    const paper = await Paper.findById(req.params.id).lean();
    if (!paper) {
      res.status(404).json({ success: false, error: 'Paper not found' });
      return;
    }
    res.json({ success: true, data: paper });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to fetch paper' });
  }
});

// GET /api/papers/by-assignment/:assignmentId - get paper by assignment
router.get('/by-assignment/:assignmentId', cacheMiddleware(3600), async (req: Request, res: Response) => {
  try {
    const paper = await Paper.findOne({ assignmentId: req.params.assignmentId }).lean();
    if (!paper) {
      res.status(404).json({ success: false, error: 'Paper not found' });
      return;
    }
    res.json({ success: true, data: paper });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to fetch paper' });
  }
});

export default router;
