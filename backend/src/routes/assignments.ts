import { Router, Request, Response } from 'express';
import multer from 'multer';
import Assignment from '../models/Assignment';
import Paper from '../models/Paper';
import { generationQueue } from '../queue';
import { invalidateCache, cacheMiddleware } from '../middleware/cache';

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

// GET /api/assignments - list all, cached 60s
router.get('/', cacheMiddleware(60), async (req: Request, res: Response) => {
  try {
    const assignments = await Assignment.find().sort({ createdAt: -1 }).lean();
    res.json({ success: true, data: assignments });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to fetch assignments' });
  }
});

// POST /api/assignments - create, enqueue job
router.post('/', upload.single('file'), async (req: Request, res: Response) => {
  try {
    const { title, subject, grade, topic, dueDate, questionConfigs, additionalInstructions, duration } = req.body;

    const configs = typeof questionConfigs === 'string' ? JSON.parse(questionConfigs) : questionConfigs;

    const totalMarks = configs.reduce(
      (sum: number, c: any) => sum + c.count * c.marksPerQuestion,
      0
    );

    const fileContent = req.file ? req.file.buffer.toString('base64') : undefined;

    const assignment = await Assignment.create({
      title,
      subject,
      grade,
      topic,
      dueDate: new Date(dueDate),
      questionConfigs: configs,
      additionalInstructions,
      fileContent,
      totalMarks,
      duration: duration ? parseInt(duration) : undefined,
      status: 'draft',
    });

    const job = await generationQueue.add('generate', {
      assignmentId: assignment._id.toString(),
    });

    assignment.jobId = job.id;
    assignment.status = 'processing';
    await assignment.save();

    await invalidateCache('/api/assignments');

    res.status(201).json({
      success: true,
      data: { assignment, jobId: job.id },
    });
  } catch (err) {
    console.error('Create assignment error:', err);
    res.status(500).json({ success: false, error: 'Failed to create assignment' });
  }
});

// GET /api/assignments/:id - get one, cached
router.get('/:id', cacheMiddleware(60), async (req: Request, res: Response) => {
  try {
    const assignment = await Assignment.findById(req.params.id).lean();
    if (!assignment) {
      res.status(404).json({ success: false, error: 'Assignment not found' });
      return;
    }
    res.json({ success: true, data: assignment });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to fetch assignment' });
  }
});

// DELETE /api/assignments/:id
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) {
      res.status(404).json({ success: false, error: 'Assignment not found' });
      return;
    }

    if (assignment.paperId) {
      await Paper.findByIdAndDelete(assignment.paperId);
    }

    await Assignment.findByIdAndDelete(req.params.id);
    await invalidateCache('/api/assignments');
    await invalidateCache(`/api/assignments/${req.params.id}`);

    res.json({ success: true, message: 'Assignment deleted' });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to delete assignment' });
  }
});

// POST /api/assignments/:id/regenerate
router.post('/:id/regenerate', async (req: Request, res: Response) => {
  try {
    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) {
      res.status(404).json({ success: false, error: 'Assignment not found' });
      return;
    }

    if (assignment.paperId) {
      await Paper.findByIdAndDelete(assignment.paperId);
      assignment.paperId = undefined;
    }

    assignment.status = 'processing';
    assignment.jobId = undefined;
    await assignment.save();

    const job = await generationQueue.add('generate', {
      assignmentId: assignment._id.toString(),
    });

    assignment.jobId = job.id;
    await assignment.save();

    await invalidateCache(`/api/assignments/${req.params.id}`);
    await invalidateCache(`/api/papers/by-assignment/${req.params.id}`);

    res.json({ success: true, data: { jobId: job.id } });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to regenerate' });
  }
});

export default router;
