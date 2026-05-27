'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import OutputPage from '@/components/OutputPage';
import ProgressUI from '@/components/ProgressUI';
import { useAppStore } from '@/store/useAppStore';
import { useWebSocket } from '@/hooks/useWebSocket';
import { api } from '@/lib/api';
import { Assignment, Paper, JobStatus } from '@/types';

export default function AssignmentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { subscribe, unsubscribe } = useWebSocket();

  const { currentAssignment, setCurrentAssignment, papers, setPaper, jobs, upsertJob, getJobForAssignment } = useAppStore();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isRegenerating, setIsRegenerating] = useState(false);

  const assignment = currentAssignment;
  const paper = assignment?.paperId ? papers[assignment.paperId] : undefined;
  const job = assignment ? getJobForAssignment(assignment._id) : undefined;

  useEffect(() => {
    if (!id) return;

    const load = async () => {
      try {
        setLoading(true);
        const a: Assignment = await api.assignments.get(id);
        setCurrentAssignment(a);

        if (a.jobId) {
          subscribe(id);
        }

        if (a.status === 'completed' && a.paperId) {
          if (!papers[a.paperId]) {
            const p: Paper = await api.papers.get(a.paperId);
            setPaper(p);
          }
        }

        if (a.status === 'processing' && a.jobId) {
          const jobData = await api.jobs.get(a.jobId);
          upsertJob({
            jobId: a.jobId,
            assignmentId: id,
            status: jobData.state === 'active' ? 'processing' : jobData.state,
            progress: typeof jobData.progress === 'number' ? jobData.progress : 0,
            message: 'Generating...',
          } as JobStatus);
        }
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    load();

    return () => {
      unsubscribe(id);
      setCurrentAssignment(null);
    };
  }, [id]);

  // Watch for job completion and load paper
  useEffect(() => {
    if (job?.status === 'completed' && job.paperId && !papers[job.paperId]) {
      api.papers.get(job.paperId).then(setPaper).catch(() => {});
    }
  }, [job?.status, job?.paperId]);

  const handleRegenerate = async () => {
    if (!id || isRegenerating) return;
    setIsRegenerating(true);
    try {
      const { jobId } = await api.assignments.regenerate(id);
      upsertJob({ jobId, assignmentId: id, status: 'queued', progress: 0, message: 'Job queued' });
      subscribe(id);
    } catch (err: any) {
      alert('Failed to regenerate: ' + err.message);
    } finally {
      setIsRegenerating(false);
    }
  };

  const effectiveStatus = (job?.status === 'completed' || assignment?.status === 'completed') ? 'completed'
    : (job?.status === 'failed' || assignment?.status === 'failed') ? 'failed'
    : (job?.status === 'processing' || job?.status === 'queued' || assignment?.status === 'processing') ? 'processing'
    : 'draft';
  const resolvedPaper = job?.paperId ? papers[job.paperId] : (assignment?.paperId ? papers[assignment.paperId] : undefined);

  return (
    <div className="flex min-h-screen bg-[#f5f5f5]">
      <Sidebar />
      <div className="flex-1 ml-[280px] flex flex-col min-h-screen">
        <Header title="Assignment" />

        {loading ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="w-8 h-8 border-2 border-[#E8471E] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : error ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-4">
            <p className="text-red-500">{error}</p>
            <button onClick={() => router.push('/')} className="text-sm underline text-gray-500">
              Go back
            </button>
          </div>
        ) : effectiveStatus === 'completed' && resolvedPaper ? (
          <OutputPage
            paper={resolvedPaper}
            onRegenerate={handleRegenerate}
            isRegenerating={isRegenerating}
          />
        ) : effectiveStatus === 'processing' && job ? (
          <ProgressUI job={job} />
        ) : effectiveStatus === 'failed' ? (
          <ProgressUI
            job={job || { jobId: '', assignmentId: id, status: 'failed', progress: 0, message: 'Generation failed' }}
            onRetry={handleRegenerate}
          />
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center gap-4 text-gray-500">
            <p>Assignment is being set up...</p>
            <div className="w-6 h-6 border-2 border-[#E8471E] border-t-transparent rounded-full animate-spin" />
          </div>
        )}
      </div>
    </div>
  );
}
