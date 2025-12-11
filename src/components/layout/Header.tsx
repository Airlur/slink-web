// src/components/layout/Header.tsx
import { Link, useLocation } from 'react-router-dom';
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbSeparator, BreadcrumbPage } from '@/components/ui/breadcrumb';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import { useUIStore } from '@/store/ui';

const breadcrumbNameMap: Record<string, string> = {
  '/dashboard': '概览',
  '/links': '我的链接',
  '/analytics': '数据统计',
  '/settings': '设置',
  '/profile': '个人资料',
};

export function Header() {
  const location = useLocation();
  const pathnames = location.pathname.split('/').filter((x) => x);
  const openCreateLinkDialog = useUIStore((state) => state.openCreateLinkDialog);

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b border-zinc-200 bg-white px-4 dark:border-zinc-800 dark:bg-zinc-950 lg:h-[60px] lg:px-6">
      <div className="flex-1">
        {/* 左侧: 动态面包屑导航 */}
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link to="/dashboard">首页</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            {pathnames.length > 0 && <BreadcrumbSeparator />}
            
            {pathnames.map((value, index) => {
              const last = index === pathnames.length - 1;
              const to = `/${pathnames.slice(0, index + 1).join('/')}`;
              // 尝试匹配中文名，如果匹配不到（如ID或短码），则显示原值
              // 特殊处理: 如果上一级是 /links 且当前不是 create/edit，则可能是短码，显示"详情"
              let displayName = breadcrumbNameMap[to];
              if (!displayName) {
                 // 简单的启发式处理
                 if (pathnames[index - 1] === 'links') displayName = '链接详情';
                 else displayName = value;
              }

              return (
                <div key={to} className="flex items-center">
                  <BreadcrumbItem>
                    {last ? (
                      <BreadcrumbPage>{displayName}</BreadcrumbPage>
                    ) : (
                      <BreadcrumbLink asChild>
                        <Link to={to}>{displayName}</Link>
                      </BreadcrumbLink>
                    )}
                  </BreadcrumbItem>
                  {!last && <BreadcrumbSeparator className="ml-2" />}
                </div>
              );
            })}
          </BreadcrumbList>
        </Breadcrumb>
      </div>
      {/* 右侧: 全局 "创建链接" 按钮 */}
      <Button onClick={openCreateLinkDialog} className="gap-1">
        <Plus className="h-4 w-4" />
        <span className="hidden sm:inline">创建链接</span>
      </Button>
    </header>
  );
}