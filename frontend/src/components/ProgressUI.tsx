'use client';
import { JobStatus } from '@/types';

interface Props {
  job: JobStatus;
  onRetry?: () => void;
}

export default function ProgressUI({ job, onRetry }: Props) {
  const isFailed = job.status === 'failed';

  return (
    <div className="flex-1 flex flex-col items-center justify-center py-16 px-6">
      <div className="bg-white rounded-2xl p-8 w-full max-w-md shadow-sm border border-gray-100">
        {isFailed ? (
          <>
            <div className="flex items-center justify-center mb-6">
              <div className="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="15" y1="9" x2="9" y2="15" />
                  <line x1="9" y1="9" x2="15" y2="15" />
                </svg>
              </div>
            </div>
            <h3 className="text-lg font-bold text-center text-gray-900 mb-2">Generation Failed</h3>
            <p className="text-sm text-center text-gray-500 mb-6">{job.error || 'Something went wrong. Please try again.'}</p>
            {onRetry && (
              <button
                onClick={onRetry}
                className="w-full bg-gray-900 hover:bg-gray-800 text-white rounded-full py-3 font-medium text-sm transition-colors"
              >
                Try Again
              </button>
            )}
          </>
        ) : (
          <>
            <div className="flex items-center justify-center mb-6">
              <div className="w-16 h-16 rounded-full bg-orange-50 flex items-center justify-center">
                <svg className="animate-spin" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#E8471E" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 12a9 9 0 1 1-6.219-8.56" />
                </svg>
              </div>
            </div>
            <h3 className="text-lg font-bold text-center text-gray-900 mb-2">Generating Your Paper</h3>
            <p className="text-sm text-center text-gray-500 mb-6">{job.message || 'Please wait while AI creates your assignment...'}</p>
            <div className="w-full bg-gray-100 rounded-full h-2.5 mb-2">
              <div
                className="h-2.5 rounded-full transition-all duration-500"
                style={{ width: `${job.progress}%`, background: 'linear-gradient(90deg, #E8471E, #f97316)' }}
              />
            </div>
            <p className="text-xs text-right text-gray-400">{job.progress}%</p>
          </>
        )}
      </div>
    </div>
  );
}
