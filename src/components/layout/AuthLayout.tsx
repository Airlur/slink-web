// src/components/layout/AuthLayout.tsx
import { Outlet } from 'react-router-dom';
import { Link } from 'lucide-react';

export function AuthLayout() {
  return (
    <div className="lg:grid lg:grid-cols-2 min-h-screen">
      {/* 左侧: 品牌区域 */}
      <div className="hidden lg:flex flex-col justify-between p-10 bg-zinc-950 text-white relative overflow-hidden">
        {/* 背景装饰 - 极简几何风格 */}
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=2072&auto=format&fit=crop')] bg-cover bg-center opacity-30 mix-blend-overlay"></div>
        <div className="absolute inset-0 bg-gradient-to-tr from-black/80 via-zinc-900/50 to-transparent"></div>

        <div className="relative z-10">
          <div className="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <Link className="h-8 w-8" /> SLINK
          </div>
        </div>
        
        <div className="relative z-10 max-w-md space-y-4">
          <h2 className="text-3xl font-bold leading-tight">
            连接数据，驱动增长。
          </h2>
          <p className="text-lg text-zinc-300">
            新一代短链接管理平台，提供极致的跳转体验与深度的数据洞察，让每一次点击都更有价值。
          </p>
        </div>
        
        <div className="relative z-10 text-sm text-zinc-500">
          &copy; {new Date().getFullYear()} SLINK. All rights reserved.
        </div>
      </div>

      {/* 右侧: 表单区域 */}
      <div className="flex items-center justify-center py-12 bg-background">
        <div className="mx-auto w-full max-w-[480px] px-6">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
