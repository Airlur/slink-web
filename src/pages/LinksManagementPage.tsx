// src/pages/LinksManagementPage.tsx
import { useState, useEffect } from 'react';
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
import { Copy, Plus, Search, ChevronDown, Edit, QrCode, Trash2, BarChart2, Loader2, Link as LinkIcon, ChevronLeft, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { CreateEditLinkDialog } from '@/components/CreateEditLinkDialog';
import type { Shortlink, ApiResponse } from '@/types/api';
import { toast } from 'sonner';
import http from '@/lib/http';

export function LinksManagementPage() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingLink, setEditingLink] = useState<Shortlink | null>(null);
  
  // 数据状态
  const [links, setLinks] = useState<Shortlink[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0 }); // 每页 10 条
  const [searchQuery, setSearchQuery] = useState('');

  // 获取短链接列表
  const fetchLinks = async (page = 1) => {
    setIsLoading(true);
    try {
      // 这里的 API 调用参数根据后端实际支持情况调整
      const res = await http.get<ApiResponse<{ data: Shortlink[], pagination: { page: number, limit: number, total: number } }>>('/shortlinks/my', {
        params: {
          page,
          limit: pagination.limit,
          // 如果后端支持搜索，可以在这里传递参数，例如 keyword: searchQuery
        }
      });
      
      if (res.data.code === 200 && res.data.data) {
        // 尝试适配两种可能的结构：
        // 1. 文档结构: data.data 是数组
        // 2. 扁平结构: data 本身是数组
        const linksData = Array.isArray(res.data.data) ? res.data.data : res.data.data.data;
        const paginationData = res.data.data.pagination || { page: 1, limit: 10, total: 0 };

        if (Array.isArray(linksData)) {
          setLinks(linksData);
          setPagination({
            page: paginationData.page,
            limit: paginationData.limit,
            total: paginationData.total
          });
        } else {
          console.warn('API 返回的数据格式不符合预期:', res.data);
          setLinks([]);
        }
      }
    } catch (error) {
      console.error('获取链接列表失败:', error);
      toast.error('无法加载链接列表');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchLinks(1); // 搜索条件变化时重置页码
  }, [searchQuery]); // 监听搜索变化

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
    fetchLinks(1); // 重新加载第一页
  };

  const handleDelete = async (shortCode: string) => {
    if (!confirm('确定要删除这个短链接吗？此操作不可撤销。')) return;

    try {
      await http.delete(`/shortlinks/${shortCode}`);
      toast.success('删除成功');
      fetchLinks(pagination.page); // 刷新当前页
    } catch (error: any) {
      toast.error(error.response?.data?.message || '删除失败');
    }
  };

  // 分页组件
  const PaginationControls = () => {
    const totalPages = Math.ceil(pagination.total / pagination.limit);
    const hasNext = pagination.page < totalPages;
    const hasPrev = pagination.page > 1;

    if (pagination.total === 0) return null;

    return (
      <div className="flex items-center gap-2 bg-zinc-100/50 dark:bg-zinc-800/50 px-3 py-1 rounded-full border border-zinc-200/50 dark:border-zinc-800">
         <span className="text-xs text-muted-foreground whitespace-nowrap hidden sm:inline-block mr-2">
           共 {pagination.total} 条
         </span>
         <Button 
            variant="ghost" 
            size="icon" 
            className="h-6 w-6 rounded-full" 
            onClick={() => fetchLinks(pagination.page - 1)} 
            disabled={!hasPrev}
          >
            <ChevronLeft className="h-3 w-3" />
         </Button>
         <span className="text-xs font-medium tabular-nums min-w-[3ch] text-center">
            {pagination.page} <span className="text-muted-foreground">/</span> {totalPages || 1}
         </span>
         <Button 
            variant="ghost" 
            size="icon" 
            className="h-6 w-6 rounded-full" 
            onClick={() => fetchLinks(pagination.page + 1)} 
            disabled={!hasNext}
          >
            <ChevronRight className="h-3 w-3" />
         </Button>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* 工具栏 - 包含搜索、分页、操作 */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between sticky top-0 z-10 bg-background/80 backdrop-blur-sm py-2 -mx-2 px-2 md:-mx-0 md:px-0">
        
        {/* 左侧：搜索 */}
        <div className="relative w-full md:max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input 
            placeholder="搜索短链接..." 
            className="pl-9 h-9" 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {/* 中间：分页组件 (在移动端会换行显示) */}
        <div className="flex justify-center md:absolute md:left-1/2 md:-translate-x-1/2">
           <PaginationControls />
        </div>

        {/* 右侧：筛选和操作 */}
        <div className="flex flex-wrap items-center justify-end gap-2">
          {/* 按标签筛选 (占位符) */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="gap-1 px-3 h-9">
                标签 <ChevronDown className="h-3 w-3" />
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
              <Button variant="outline" size="sm" className="gap-1 px-3 h-9">
                <span className="hidden sm:inline">排序</span>
                <ChevronDown className="h-3 w-3" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem>创建时间 (最新)</DropdownMenuItem>
              <DropdownMenuItem>点击量 (最高)</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Button size="sm" onClick={openCreateDialog} className="gap-1 h-9">
            <Plus className="h-3 w-3" />
            <span className="hidden sm:inline">创建链接</span>
            <span className="sm:hidden">新建</span>
          </Button>
        </div>
      </div>

      {/* 链接数据表格 (行式卡片风格) */}
      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : links.length === 0 ? (
        // 空状态
        <Card className="flex flex-col items-center justify-center p-8 rounded-xl border-zinc-200/50 dark:border-zinc-800/50">
          <div className="mb-4 flex h-24 w-24 items-center justify-center rounded-full bg-zinc-100 dark:bg-zinc-800">
             <LinkIcon className="h-12 w-12 text-muted-foreground opacity-50" />
          </div>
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
        <div className="grid gap-3">
          {links.map((link) => (
            <Card key={link.shortCode} className="rounded-xl border-zinc-200/50 dark:border-zinc-800/50 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors">
              <CardContent className="flex items-center space-x-4 p-2">
                {/* Favicon - 尝试获取网站图标 */}
                <img
                  src={link.share?.image || `https://www.google.com/s2/favicons?domain=${new URL(link.originalUrl).hostname}&sz=32`}
                  alt="Favicon"
                  className="h-8 w-8 rounded-full bg-zinc-100 object-cover shrink-0"
                  onError={(e) => {
                    e.currentTarget.src = '/assets/favicon.svg'; // 使用本地图标作为回退
                    e.currentTarget.className = 'h-8 w-8 rounded-full bg-zinc-100 p-1 shrink-0'; // 调整样式以适应默认图标
                  }}
                />
                {/* 短链接信息 */}
                <div className="flex-1 overflow-hidden min-w-0">
                  <div className="flex items-center gap-2">
                    <Link to={`/links/${link.shortCode}`} className="font-bold text-primary hover:underline truncate text-sm sm:text-base">
                      {link.shortUrl}
                    </Link>
                    <Button variant="ghost" size="icon" className="h-6 w-6 shrink-0 text-muted-foreground hover:text-foreground" onClick={() => handleCopy(link.shortUrl)}>
                      <Copy className="h-3 w-3" />
                    </Button>
                    {link.status === 0 && <Badge variant="destructive" className="shrink-0 text-[10px] h-5 px-1.5">失效</Badge>}
                  </div>
                  <p className="truncate text-xs text-muted-foreground">{link.originalUrl}</p>
                </div>
                
                {/* 桌面端显示的额外信息 */}
                <div className="hidden md:flex flex-col items-end shrink-0 w-20">
                  <p className="text-base font-bold">{link.clickCount || 0}</p>
                  <p className="text-[10px] text-muted-foreground">总点击</p>
                </div>
                
                <div className="hidden md:block text-right text-xs text-muted-foreground shrink-0 w-24">
                  <p>创建时间</p>
                  <p>{link.createdAt ? new Date(link.createdAt).toLocaleDateString() : '-'}</p>
                </div>

                {/* 操作 */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="shrink-0 h-8 w-8">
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
      
      {/* 移除了底部的分页，改为顶部统一控制 */}
      <CreateEditLinkDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        onSuccess={handleLinkCreatedOrUpdated}
        editingLink={editingLink}
      />
    </div>
  );
}