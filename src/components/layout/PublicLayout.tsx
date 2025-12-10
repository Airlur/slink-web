// src/components/layout/PublicLayout.tsx
import { Outlet } from 'react-router-dom';
import { Navbar } from './Navbar';

export function PublicLayout() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <main className="flex-grow">
        <Outlet />
      </main>
      {/* TODO: Add a footer here if needed */}
    </div>
  );
}
