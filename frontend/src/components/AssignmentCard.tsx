'use client';
import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Assignment } from '@/types';
import { api } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';
import { format, parseISO } from 'date-fns';

interface Props {
  assignment: Assignment;
}

function formatDate(dateStr: string) {
  try {
    return format(parseISO(dateStr), 'dd-MM-yyyy');
  } catch {
    return dateStr;
  }
}

export default function AssignmentCard({ assignment }: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const removeAssignment = useAppStore((s) => s.removeAssignment);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleDelete = async () => {
    if (!confirm('Delete this assignment?')) return;
    setDeleting(true);
    try {
      await api.assignments.delete(assignment._id);
      removeAssignment(assignment._id);
    } catch {
      alert('Failed to delete assignment');
    } finally {
      setDeleting(false);
    }
  };

  const statusColor = {
    completed: 'text-green-600 bg-green-50',
    processing: 'text-orange-600 bg-orange-50',
    failed: 'text-red-600 bg-red-50',
    draft: 'text-gray-600 bg-gray-50',
  }[assignment.status];

  return (
    <div className="bg-white rounded-2xl p-5 border border-gray-100 hover:shadow-md transition-shadow relative">
      <div className="flex items-start justify-between mb-3">
        <button
          onClick={() => router.push(`/assignments/${assignment._id}`)}
          className="text-base font-bold text-gray-900 underline underline-offset-2 hover:text-[#E8471E] transition-colors text-left"
        >
          {assignment.title}
        </button>
        <div className="relative" ref={menuRef}>
          <button
            onClick={() => setMenuOpen((v) => !v)}
            className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors text-gray-400 ml-2"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="5" r="1" />
              <circle cx="12" cy="12" r="1" />
              <circle cx="12" cy="19" r="1" />
            </svg>
          </button>
          {menuOpen && (
            <div className="absolute right-0 top-9 w-44 bg-white rounded-xl shadow-lg border border-gray-100 py-1 z-20">
              <button
                onClick={() => { setMenuOpen(false); router.push(`/assignments/${assignment._id}`); }}
                className="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
              >
                View Assignment
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="w-full text-left px-4 py-2.5 text-sm text-red-500 hover:bg-red-50 transition-colors"
              >
                {deleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1 mb-3">
        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusColor}`}>
          {assignment.status.charAt(0).toUpperCase() + assignment.status.slice(1)}
        </span>
      </div>

      <div className="flex items-center justify-between text-sm text-gray-500">
        <div>
          <span className="font-medium text-gray-700">Assigned on</span>
          <span className="text-gray-500"> : {formatDate(assignment.createdAt)}</span>
        </div>
        {assignment.dueDate && (
          <div>
            <span className="font-medium text-gray-700">Due</span>
            <span className="text-gray-500"> : {formatDate(assignment.dueDate)}</span>
          </div>
        )}
      </div>
    </div>
  );
}
