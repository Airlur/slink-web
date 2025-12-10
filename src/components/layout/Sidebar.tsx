// src/components/layout/Sidebar.tsx
import { Link, NavLink } from 'react-router-dom';
import { LayoutDashboard, Link as LinkIcon, BarChart3, Settings, User } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAuthStore } from '@/store/auth';
import { Button } from '@/components/ui/button';

const navigation = [
  { name: '概览', href: '/dashboard', icon: LayoutDashboard },
  { name: '我的链接', href: '/links', icon: LinkIcon },
  { name: '数据统计', href: '/analytics', icon: BarChart3 },
  { name: '设置', href: '/settings', icon: Settings },
];

export function Sidebar() {
  const { user, logout } = useAuthStore();

  return (
    <aside className="fixed inset-y-0 left-0 z-40 w-60 flex-col border-r border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950 lg:flex">
      <div className="flex h-14 items-center border-b border-zinc-200 px-4 dark:border-zinc-800">
        {/* 顶部: Logo + 项目名称 */}
        <Link to="/dashboard" className="flex items-center space-x-2 text-lg font-bold">
          {/* 这里可以放置实际的 Logo 组件 */}
          <span>SLINK</span>
        </Link>
      </div>
      <nav className="flex-1 overflow-y-auto py-4">
        {/* 中间: 导航菜单 */}
        <ul className="space-y-1 px-2">
          {navigation.map((item) => (
            <li key={item.name}>
              <NavLink
                to={item.href}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                      : 'text-muted-foreground hover:bg-zinc-100 dark:hover:bg-zinc-800'
                  }`
                }
                style={{ strokeWidth: 1.5 }} // 按照规范设置 stroke-width
              >
                <item.icon className="h-4 w-4" />
                <span>{item.name}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <div className="mt-auto border-t border-zinc-200 p-4 dark:border-zinc-800">
        {/* 底部: 用户头像 + 下拉菜单 */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="relative h-9 w-full justify-start space-x-2">
              <Avatar className="h-7 w-7">
                <AvatarImage src={user?.avatar || undefined} alt={user?.nickname || user?.username || 'User'} />
                <AvatarFallback>{user?.nickname?.charAt(0) || user?.username?.charAt(0) || <User className="h-4 w-4" />}</AvatarFallback>
              </Avatar>
              <span className="truncate">{user?.nickname || user?.username || '访客'}</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-56" align="end" forceMount>
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col space-y-1">
                <p className="text-sm font-medium leading-none">{user?.nickname || user?.username || '访客'}</p>
                {user?.email && <p className="text-xs leading-none text-muted-foreground">{user.email}</p>}
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
                <Link to="/profile">个人资料</Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={logout}>
              退出登录
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </aside>
  );
}