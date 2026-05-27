'use client';
import { useRouter } from 'next/navigation';

export default function EmptyState() {
  const router = useRouter();
  return (
    <div className="flex-1 flex flex-col items-center justify-center py-24 px-6">
      <div className="mb-8 relative">
        <svg width="180" height="160" viewBox="0 0 180 160" fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Document */}
          <rect x="40" y="20" width="90" height="110" rx="8" fill="white" stroke="#e5e7eb" strokeWidth="1.5" />
          <rect x="55" y="38" width="60" height="6" rx="3" fill="#1a1a1a" />
          <rect x="55" y="52" width="50" height="4" rx="2" fill="#e5e7eb" />
          <rect x="55" y="62" width="55" height="4" rx="2" fill="#e5e7eb" />
          <rect x="55" y="72" width="45" height="4" rx="2" fill="#e5e7eb" />
          <rect x="55" y="82" width="52" height="4" rx="2" fill="#e5e7eb" />
          {/* Small card top right */}
          <rect x="100" y="10" width="50" height="35" rx="6" fill="white" stroke="#e5e7eb" strokeWidth="1.5" />
          <circle cx="112" cy="25" r="5" fill="#e5e7eb" />
          <rect x="120" y="20" width="22" height="4" rx="2" fill="#e5e7eb" />
          <rect x="120" y="28" width="16" height="4" rx="2" fill="#e5e7eb" />
          {/* Magnifier */}
          <circle cx="92" cy="100" r="30" fill="#f0f0f5" />
          <circle cx="92" cy="100" r="22" fill="white" stroke="#d1d5db" strokeWidth="2" />
          {/* X inside magnifier */}
          <line x1="83" y1="91" x2="101" y2="109" stroke="#ef4444" strokeWidth="5" strokeLinecap="round" />
          <line x1="101" y1="91" x2="83" y2="109" stroke="#ef4444" strokeWidth="5" strokeLinecap="round" />
          {/* Magnifier handle */}
          <line x1="108" y1="116" x2="125" y2="133" stroke="#9ca3af" strokeWidth="4" strokeLinecap="round" />
          {/* Sparkle */}
          <path d="M30 110 L32 106 L34 110 L32 114 Z" fill="#60a5fa" />
          <path d="M155 45 L157 40 L159 45 L157 50 Z" fill="#1a1a1a" />
          {/* Pen */}
          <path d="M28 80 Q32 60 45 55" stroke="#1a1a1a" strokeWidth="2" fill="none" strokeLinecap="round" />
        </svg>
      </div>
      <h2 className="text-2xl font-bold text-gray-900 mb-3">No assignments yet</h2>
      <p className="text-gray-500 text-center max-w-sm mb-8 text-sm leading-relaxed">
        Create your first assignment to start collecting and grading student submissions. You can set up rubrics, define marking criteria, and let AI assist with grading.
      </p>
      <button
        onClick={() => router.push('/create')}
        className="flex items-center gap-2 bg-gray-900 hover:bg-gray-800 text-white rounded-full py-3 px-6 font-medium text-sm transition-colors"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <line x1="12" y1="5" x2="12" y2="19" />
          <line x1="5" y1="12" x2="19" y2="12" />
        </svg>
        Create Your First Assignment
      </button>
    </div>
  );
}
