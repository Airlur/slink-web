// src/components/layout/AuthLayout.tsx
import { Outlet } from 'react-router-dom';
import { Link } from 'lucide-react'; // 引入图标

export function AuthLayout() {
  return (
    <div className="lg:grid lg:grid-cols-2 min-h-screen">
      {/* 左侧: 艺术区域 */}
      <div className="hidden lg:flex flex-col justify-between p-10 bg-zinc-900 text-white relative overflow-hidden">
        {/* 背景装饰 */}
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1557683316-973673baf926?q=80&w=2029&auto=format&fit=crop')] bg-cover bg-center opacity-20"></div>
        <div className="absolute inset-0 bg-gradient-to-b from-zinc-900/50 to-zinc-900/90"></div>

        <div className="relative z-10">
          <div className="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <Link className="h-8 w-8" /> SLINK
          </div>
        </div>
        
        <div className="relative z-10 max-w-md">
          <blockquote className="space-y-2">
            <p className="text-xl font-medium leading-relaxed">
              &ldquo;SLINK 帮助我们将繁琐的长链接转化为简洁、可追踪的短链接，极大地提升了我们的社交媒体营销效率。&rdquo;
            </p>
            <footer className="text-sm opacity-80">
              — 某知名科技博主
            </footer>
          </blockquote>
        </div>
        
        <div className="relative z-10 text-sm opacity-60">
          &copy; {new Date().getFullYear()} SLINK. All rights reserved.
        </div>
      </div>

      {/* 右侧: 表单区域 */}
      <div className="flex items-center justify-center py-12 bg-background">
        <div className="mx-auto w-full max-w-[480px] px-6"> {/* 加宽表单容器 */}
          <Outlet />
        </div>
      </div>
    </div>
  );
}
