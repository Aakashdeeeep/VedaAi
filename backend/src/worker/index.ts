import 'dotenv/config';
import mongoose from 'mongoose';
import { Worker, Job } from 'bullmq';
import Redis from 'ioredis';
import Assignment from '../models/Assignment';
import Paper from '../models/Paper';
import { generatePaper } from './generator';

const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
const redisHost = redisUrl.includes('://') ? new URL(redisUrl).hostname : 'localhost';
const redisPort = redisUrl.includes('://') ? parseInt(new URL(redisUrl).port || '6379') : 6379;

const publishClient = new Redis(redisUrl, { maxRetriesPerRequest: null });

async function broadcast(assignmentId: string, data: object) {
  await publishClient.publish('ws:broadcast', JSON.stringify({ assignmentId, ...data }));
}

async function main() {
  const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/vedaai';
  await mongoose.connect(mongoUri);
  console.log('Worker: MongoDB connected');

  const worker = new Worker(
    'generation',
    async (job: Job) => {
      const { assignmentId } = job.data;
      console.log(`Processing job ${job.id} for assignment ${assignmentId}`);

      const assignment = await Assignment.findById(assignmentId);
      if (!assignment) throw new Error(`Assignment ${assignmentId} not found`);

      const broadcastProgress = async (progress: number, message: string) => {
        await job.updateProgress(progress);
        await broadcast(assignmentId, {
          type: 'job:progress',
          jobId: job.id,
          assignmentId,
          status: 'processing',
          progress,
          message,
        });
      };

      try {
        await assignment.updateOne({ status: 'processing' });

        await broadcast(assignmentId, {
          type: 'job:progress',
          jobId: job.id,
          assignmentId,
          status: 'processing',
          progress: 10,
          message: 'Job started...',
        });

        const paperData = await generatePaper(assignment, broadcastProgress);

        const paper = await Paper.create({
          assignmentId: assignment._id,
          title: paperData.title,
          subject: assignment.subject,
          grade: assignment.grade,
          topic: assignment.topic,
          duration: assignment.duration,
          totalMarks: assignment.totalMarks,
          sections: paperData.sections,
          generatedAt: new Date(),
        });

        await assignment.updateOne({
          status: 'completed',
          paperId: paper._id,
        });

        await broadcastProgress(100, 'Question paper generated successfully!');

        await broadcast(assignmentId, {
          type: 'job:completed',
          jobId: job.id,
          assignmentId,
          status: 'completed',
          progress: 100,
          message: 'Done!',
          paperId: paper._id.toString(),
        });

        console.log(`Job ${job.id} completed, paper: ${paper._id}`);
        return { paperId: paper._id.toString() };
      } catch (err: any) {
        console.error(`Job ${job.id} failed:`, err);
        await assignment.updateOne({ status: 'failed' });

        await broadcast(assignmentId, {
          type: 'job:failed',
          jobId: job.id,
          assignmentId,
          status: 'failed',
          progress: 0,
          message: 'Generation failed',
          error: err.message,
        });

        throw err;
      }
    },
    {
      connection: { host: redisHost, port: redisPort },
      concurrency: 2,
    }
  );

  worker.on('completed', (job) => console.log(`Job ${job.id} completed`));
  worker.on('failed', (job, err) => console.error(`Job ${job?.id} failed:`, err));

  console.log('Worker started, waiting for jobs...');
}

main().catch((err) => {
  console.error('Worker failed to start:', err);
  process.exit(1);
});
