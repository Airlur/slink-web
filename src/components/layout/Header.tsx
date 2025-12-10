// src/components/layout/Header.tsx
import { Link } from 'react-router-dom';
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbSeparator } from '@/components/ui/breadcrumb';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';

// 这是一个动态面包屑组件的占位符
// 在真实应用中，你应该根据当前路由动态计算面包屑
const dummyBreadcrumbs = [
  { name: '首页', href: '/dashboard' },
  { name: '我的链接', href: '/links' },
  // { name: '详情', href: '/links/abc' },
];

export function Header() {
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b border-zinc-200 bg-white px-4 dark:border-zinc-800 dark:bg-zinc-950 lg:h-[60px] lg:px-6">
      <div className="flex-1">
        {/* 左侧: 面包屑导航 */}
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
      {/* 右侧: 全局 "创建链接" 按钮 */}
      <Button asChild className="gap-1">
        <Link to="/links?action=create"> {/* 或者触发一个全局的创建弹窗 */}
          <Plus className="h-4 w-4" />
          <span className="hidden sm:inline">创建链接</span>
        </Link>
      </Button>
    </header>
  );
}