'use client';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';

export default function LibraryPage() {
  return (
    <div className="flex min-h-screen bg-[#f5f5f5]">
      <Sidebar />
      <div className="flex-1 ml-[280px] flex flex-col">
        <Header title="My Library" showBack={false} showDot={true} subtitle="Your saved content and resources." />
        <main className="flex-1 flex items-center justify-center text-gray-400 text-sm">
          Coming soon
        </main>
      </div>
    </div>
  );
}
