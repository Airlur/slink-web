// src/components/layout/AuthLayout.tsx
import { Outlet } from 'react-router-dom';

export function AuthLayout() {
  return (
    <div className="lg:grid lg:grid-cols-2 min-h-screen">
      {/* Left side: Illustration */}
      <div className="hidden lg:flex flex-col justify-between p-10 bg-gradient-to-br from-zinc-900 to-zinc-700 text-white dark:from-zinc-950 dark:to-zinc-800">
        <h1 className="text-xl font-bold tracking-tight">SLINK</h1>
        <div className="text-center">
          {/* Placeholder for illustration */}
          <img
            src="https://via.placeholder.com/400x300/18181b/ffffff?text=Data+Flow" // Placeholder image
            alt="Abstract data flow"
            className="mx-auto my-8 opacity-75"
          />
          <blockquote className="text-lg font-semibold italic max-w-sm mx-auto mt-10">
            &ldquo;Simplify. Analyze. Grow.&rdquo;
          </blockquote>
        </div>
        <p className="text-sm text-center opacity-75">
          &copy; {new Date().getFullYear()} SLINK. All rights reserved.
        </p>
      </div>

      {/* Right side: Form Area */}
      <div className="flex items-center justify-center py-12">
        <div className="mx-auto grid w-[350px] gap-6">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
