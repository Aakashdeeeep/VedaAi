'use client';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';

export default function SettingsPage() {
  return (
    <div className="flex min-h-screen bg-[#f5f5f5]">
      <Sidebar />
      <div className="flex-1 ml-[280px] flex flex-col">
        <Header title="Settings" showBack={false} showDot={true} subtitle="Manage your account and preferences." />
        <main className="flex-1 flex items-center justify-center text-gray-400 text-sm">
          Coming soon
        </main>
      </div>
    </div>
  );
}
