// src/pages/LinksManagementPage.tsx
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Card,
  CardContent,
  CardDescription,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Copy, Plus, Search, ChevronDown, Edit, QrCode, Trash2, BarChart2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { CreateEditLinkDialog } from '@/components/CreateEditLinkDialog';
import { Shortlink } from '@/types/api';
import { toast } from 'sonner';

// 模拟数据 (将在对接后端后移除)
const mockLinks: Shortlink[] = [
  {
    shortCode: 'myblog',
    shortUrl: 'slink.me/myblog',
    originalUrl: 'https://myblog.com/latest-post-about-web-dev-and-gemini',
    status: 1,
    clickCount: 1234,
    tags: ['技术', '博客'],
    createdAt: '2023-01-15T10:00:00Z',
    share: { title: '我的博客', desc: '最新技术文章', image: 'https://myblog.com/favicon.ico' },
  },
  {
    shortCode: 'company-promo',
    shortUrl: 'slink.me/company-promo',
    originalUrl: 'https://company.com/promotions/summer-sale-2024-limited-time-offer',
    status: 1,
    clickCount: 56789,
    tags: ['推广', '活动'],
    createdAt: '2023-02-20T14:30:00Z',
    share: { title: '夏日大促', desc: '不容错过的优惠', image: 'https://company.com/promo.jpg' },
  },
  {
    shortCode: 'inactive-link',
    shortUrl: 'slink.me/inactive-link',
    originalUrl: 'https://old-campaign.com/expired-offer',
    status: 0,
    clickCount: 120,
    tags: ['旧活动'],
    createdAt: '2022-11-01T08:00:00Z',
    share: { title: '过期链接', desc: '该链接已失效', image: '' },
  },
  {
    shortCode: 'product-info',
    shortUrl: 'slink.me/product-info',
    originalUrl: 'https://product.com/details/new-product-launch-specifications',
    status: 1,
    clickCount: 4500,
    tags: ['产品', '文档'],
    createdAt: '2023-03-10T16:00:00Z',
    share: { title: '新品发布', desc: '产品详情页', image: 'https://product.com/product.png' },
  },
];

export function LinksManagementPage() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingLink, setEditingLink] = useState<Shortlink | null>(null);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success('已复制到剪贴板！');
  };

  const openCreateDialog = () => {
    setEditingLink(null);
    setIsDialogOpen(true);
  };

  const openEditDialog = (link: Shortlink) => {
    setEditingLink(link);
    setIsDialogOpen(true);
  };

  const handleLinkCreatedOrUpdated = () => {
    // 在真实应用中，你应该在这里重新获取链接列表
    console.log('链接已创建或更新，正在刷新列表...');
  };

  const handleDelete = (shortCode: string) => {
    // TODO: 实现实际的删除逻辑
    toast.info(`删除链接 ${shortCode}`);
    console.log(`正在删除短码为 ${shortCode} 的链接`);
  };

  return (
    <div className="space-y-6">
      {/* 工具栏 */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="搜索短链接..." className="pl-9" />
        </div>
        <div className="flex items-center gap-2">
          {/* 按标签筛选 (占位符) */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="gap-1">
                标签 <ChevronDown className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem>技术</DropdownMenuItem>
              <DropdownMenuItem>推广</DropdownMenuItem>
              <DropdownMenuItem>活动</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* 排序方式 */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="gap-1">
                排序方式 <ChevronDown className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem>创建时间 (最新)</DropdownMenuItem>
              <DropdownMenuItem>点击量 (最高)</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Button onClick={openCreateDialog} className="gap-1">
            <Plus className="h-4 w-4" />
            创建链接
          </Button>
        </div>
      </div>

      {/* 链接数据表格 (行式卡片风格) */}
      {mockLinks.length === 0 ? (
        // 空状态
        <Card className="flex flex-col items-center justify-center p-8 rounded-xl border-zinc-200/50 dark:border-zinc-800/50">
          <img
            src="https://via.placeholder.com/150x150/f0f0f0/cccccc?text=No+Links" // 占位图
            alt="暂无链接"
            className="mb-4 opacity-75"
          />
          <CardTitle className="mb-2 text-xl">还没有短链接？</CardTitle>
          <CardDescription className="mb-4 text-center">
            点击下方按钮，创建您的第一个短链接，让分享更高效。
          </CardDescription>
          <Button onClick={openCreateDialog}>
            <Plus className="mr-2 h-4 w-4" />
            创建第一个链接
          </Button>
        </Card>
      ) : (
        <div className="grid gap-4">
          {mockLinks.map((link) => (
            <Card key={link.shortCode} className="rounded-xl border-zinc-200/50 dark:border-zinc-800/50">
              <CardContent className="flex items-center space-x-4 p-4">
                {/* Favicon */}
                <img
                  src={link.share?.image || `https://www.google.com/s2/favicons?domain=${new URL(link.originalUrl).hostname}&sz=32`}
                  alt="Favicon"
                  className="h-8 w-8 rounded-full"
                />
                {/* 短链接信息 */}
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <Link to={`/links/${link.shortCode}`} className="font-bold text-primary hover:underline">
                      {link.shortUrl}
                    </Link>
                    <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => handleCopy(link.shortUrl)}>
                      <Copy className="h-3 w-3" />
                    </Button>
                    {link.status === 0 && <Badge variant="destructive">已失效</Badge>}
                  </div>
                  <p className="truncate text-sm text-muted-foreground">{link.originalUrl}</p>
                </div>
                {/* 流量数据 */}
                <div className="flex flex-col items-end">
                  <p className="text-lg font-bold">{link.clickCount || 0}</p>
                  <p className="text-xs text-muted-foreground">总点击</p>
                </div>
                {/* 创建时间 */}
                <div className="hidden text-right text-sm text-muted-foreground md:block">
                  <p>创建时间</p>
                  <p>{new Date(link.createdAt || '').toLocaleDateString()}</p>
                </div>
                {/* 操作 */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon">
                      <span className="sr-only">打开菜单</span>
                      <ChevronDown className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem asChild>
                      <Link to={`/links/${link.shortCode}`} className="flex items-center">
                        <BarChart2 className="mr-2 h-4 w-4" /> 详情分析
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => openEditDialog(link)}>
                      <Edit className="mr-2 h-4 w-4" /> 编辑
                    </DropdownMenuItem>
                    <DropdownMenuItem>
                      <QrCode className="mr-2 h-4 w-4" /> 二维码
                    </DropdownMenuItem>
                    <DropdownMenuItem className="text-destructive" onClick={() => handleDelete(link.shortCode)}>
                      <Trash2 className="mr-2 h-4 w-4" /> 删除
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <CreateEditLinkDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        onSuccess={handleLinkCreatedOrUpdated}
        editingLink={editingLink}
      />
    </div>
  );
}