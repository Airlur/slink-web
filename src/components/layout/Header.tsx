// src/components/layout/Header.tsx
import { Link } from 'react-router-dom';
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbSeparator } from '@/components/ui/breadcrumb';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';

// This is a placeholder for a dynamic breadcrumb component
// In a real app, you'd likely compute this based on the current route
const dummyBreadcrumbs = [
  { name: '首页', href: '/dashboard' },
  { name: '我的链接', href: '/links' },
  { name: '详情', href: '/links/abc' },
];

export function Header() {
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b border-zinc-200 bg-white px-4 dark:border-zinc-800 dark:bg-zinc-950 lg:h-[60px] lg:px-6">
      <div className="flex-1">
        {/* Left: Breadcrumbs */}
        <Breadcrumb>
          <BreadcrumbList>
            {dummyBreadcrumbs.map((item, index) => (
              <BreadcrumbItem key={item.name}>
                <BreadcrumbLink asChild>
                    <Link to={item.href}>{item.name}</Link>
                </BreadcrumbLink>
                {index < dummyBreadcrumbs.length - 1 && <BreadcrumbSeparator />}
              </BreadcrumbItem>
            ))}
          </BreadcrumbList>
        </Breadcrumb>
      </div>
      {/* Right: Global "创建链接" Button */}
      <Button asChild className="gap-1">
        <Link to="/create-link">
          <Plus className="h-4 w-4" />
          <span className="hidden sm:inline">创建链接</span>
        </Link>
      </Button>
    </header>
  );
}
