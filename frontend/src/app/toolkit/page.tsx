'use client';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';

export default function ToolkitPage() {
  return (
    <div className="flex min-h-screen bg-[#f5f5f5]">
      <Sidebar />
      <div className="flex-1 ml-[280px] flex flex-col">
        <Header title="AI Teacher's Toolkit" showBack={false} showDot={true} subtitle="AI-powered tools for teachers." />
        <main className="flex-1 flex items-center justify-center text-gray-400 text-sm">
          Coming soon
        </main>
      </div>
    </div>
  );
}
