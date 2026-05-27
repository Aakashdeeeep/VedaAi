'use client';
import { useEffect, useState } from 'react';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import AssignmentCard from '@/components/AssignmentCard';
import EmptyState from '@/components/EmptyState';
import { useAppStore } from '@/store/useAppStore';
import { useWebSocket } from '@/hooks/useWebSocket';
import { api } from '@/lib/api';
import { useRouter } from 'next/navigation';

export default function DashboardPage() {
  const { assignments, setAssignments } = useAppStore();
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const router = useRouter();
  useWebSocket();

  useEffect(() => {
    api.assignments
      .list()
      .then(setAssignments)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [setAssignments]);

  const filtered = assignments.filter(
    (a) =>
      a.title.toLowerCase().includes(search.toLowerCase()) ||
      a.subject.toLowerCase().includes(search.toLowerCase())
  );

  const hasAssignments = assignments.length > 0;

  return (
    <div className="flex min-h-screen bg-[#f5f5f5]">
      <Sidebar />
      <div className="flex-1 ml-[280px] flex flex-col min-h-screen">
        {hasAssignments ? (
          <>
            <Header
              title="Assignments"
              subtitle="Manage and create assignments for your classes."
              showBack={false}
              showDot={true}
            />
            <main className="flex-1 p-6">
              {/* Filter & Search */}
              <div className="flex items-center gap-4 mb-6">
                <button className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 transition-colors">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
                  </svg>
                  Filter By
                </button>
                <div className="flex-1 relative">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                    <circle cx="11" cy="11" r="8" />
                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                  </svg>
                  <input
                    type="text"
                    placeholder="Search Assignment"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-colors"
                  />
                </div>
              </div>

              {loading ? (
                <div className="grid grid-cols-2 gap-4">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="bg-white rounded-2xl p-5 h-28 animate-pulse" />
                  ))}
                </div>
              ) : filtered.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  No assignments match your search.
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-4">
                  {filtered.map((a) => (
                    <AssignmentCard key={a._id} assignment={a} />
                  ))}
                </div>
              )}
            </main>

            {/* Floating Create Button */}
            <div className="fixed bottom-6 left-1/2 -translate-x-1/2 translate-x-[140px]">
              <button
                onClick={() => router.push('/create')}
                className="flex items-center gap-2 bg-gray-900 hover:bg-gray-800 text-white rounded-full py-3 px-6 font-medium text-sm shadow-lg transition-colors"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="12" y1="5" x2="12" y2="19" />
                  <line x1="5" y1="12" x2="19" y2="12" />
                </svg>
                Create Assignment
              </button>
            </div>
          </>
        ) : (
          <>
            <Header title="Assignment" showBack={false} />
            <EmptyState />
          </>
        )}
      </div>
    </div>
  );
}
