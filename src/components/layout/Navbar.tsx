// src/components/layout/Navbar.tsx
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';

export function Navbar() {
  return (
    <nav className="fixed inset-x-0 top-0 z-50 border-b border-zinc-200/50 bg-white/50 backdrop-blur-md dark:border-zinc-800/50 dark:bg-black/50">
      <div className="container mx-auto flex h-14 items-center justify-between px-4">
        {/* Left: Logo + SLINK */}
        <Link to="/" className="flex items-center space-x-2 text-lg font-bold">
          {/* Placeholder for actual Logo component */}
          <span>SLINK</span>
        </Link>

        {/* Right: Auth Buttons */}
        <div className="flex items-center space-x-4">
          <Button asChild variant="ghost" className="rounded-full px-4 py-2 text-sm font-medium transition-colors hover:bg-zinc-100 dark:hover:bg-zinc-800">
            <Link to="/register">注册</Link>
          </Button>
          <Button asChild className="rounded-full px-4 py-2 text-sm font-medium">
            <Link to="/login">登录</Link>
          </Button>
        </div>
      </div>
    </nav>
  );
}
