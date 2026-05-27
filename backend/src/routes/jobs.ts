import { Router, Request, Response } from 'express';
import { generationQueue } from '../queue';

const router = Router();

// GET /api/jobs/:jobId - check BullMQ job state
router.get('/:jobId', async (req: Request, res: Response) => {
  try {
    const job = await generationQueue.getJob(req.params.jobId);
    if (!job) {
      res.status(404).json({ success: false, error: 'Job not found' });
      return;
    }

    const state = await job.getState();
    const progress = job.progress;

    res.json({
      success: true,
      data: {
        jobId: job.id,
        state,
        progress,
        data: job.data,
        returnValue: job.returnvalue,
        failedReason: job.failedReason,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to fetch job' });
  }
});

export default router;
