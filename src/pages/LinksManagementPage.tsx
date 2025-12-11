import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from '@/components/ui/dropdown-menu';
import {
  Card,
  CardContent,
  CardDescription,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Copy, Plus, Search, ChevronDown, Edit, QrCode, Trash2, 
  BarChart2, Loader2, Link as LinkIcon, ChevronLeft, ChevronRight, 
  X, Filter, ExternalLink 
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { CreateEditLinkDialog } from '@/components/CreateEditLinkDialog';
import { QRCodeDialog } from '@/components/QRCodeDialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import type { Shortlink, ApiResponse } from '@/types/api';
import { toast } from 'sonner';
import http from '@/lib/http';

export function LinksManagementPage() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingLink, setEditingLink] = useState<Shortlink | null>(null);
  
  // QR Code Dialog State
  const [isQRDialogOpen, setIsQRDialogOpen] = useState(false);
  const [qrLink, setQrLink] = useState({ url: '', shortCode: '' });

  // Delete Confirm State
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [linkToDelete, setLinkToDelete] = useState<string | null>(null);

  // Data State
  const [links, setLinks] = useState<Shortlink[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0 });
  
  // Filter & Sort State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [sortOption, setSortOption] = useState('created_at_desc');
  const [availableTags, setAvailableTags] = useState<string[]>([]);

  // Fetch Tags
  useEffect(() => {
    const fetchTags = async () => {
      try {
        const res = await http.get<ApiResponse<{ tags: string[] }>>('/tags');
        if (res.data.code === 200) {
           setAvailableTags(res.data.data.tags);
        }
      } catch (e) {
        console.warn('Failed to fetch tags', e);
      }
    };
    fetchTags();
  }, []);

  // Fetch Links
  const fetchLinks = async (page = 1) => {
    setIsLoading(true);
    try {
      const params: any = {
        page,
        limit: pagination.limit,
        sort_by: sortOption,
      };
      if (searchQuery) params.keyword = searchQuery;
      if (selectedTag) params.tag = selectedTag;

      const res = await http.get<ApiResponse<{ data: Shortlink[], pagination: { page: number, limit: number, total: number } }>>('/shortlinks/my', {
        params
      });
      
      if (res.data.code === 200 && res.data.data) {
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
    fetchLinks(1);
  }, [searchQuery, selectedTag, sortOption]);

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

  const openQRDialog = (link: Shortlink) => {
    setQrLink({ url: link.shortUrl, shortCode: link.shortCode });
    setIsQRDialogOpen(true);
  };

  const handleLinkCreatedOrUpdated = () => {
    fetchLinks(1);
  };

  const confirmDelete = (shortCode: string) => {
    setLinkToDelete(shortCode);
    setDeleteConfirmOpen(true);
  };

  const executeDelete = async () => {
    if (!linkToDelete) return;
    try {
      await http.delete(`/shortlinks/${linkToDelete}`);
      toast.success('删除成功');
      fetchLinks(pagination.page);
    } catch (error: any) {
      toast.error(error.response?.data?.message || '删除失败');
    } finally {
      setDeleteConfirmOpen(false);
      setLinkToDelete(null);
    }
  };

  // Pagination Component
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

  // Sort Label Helper
  const getSortLabel = () => {
    switch (sortOption) {
      case 'created_at_desc': return '创建时间 (最新)';
      case 'created_at_asc': return '创建时间 (最早)';
      case 'clicks_desc': return '点击量 (最高)';
      case 'clicks_asc': return '点击量 (最低)';
      default: return '排序';
    }
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between sticky top-0 z-10 bg-background/80 backdrop-blur-sm py-2 -mx-2 px-2 md:-mx-0 md:px-0">
        <div className="relative w-full md:max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input 
            placeholder="搜索短链接..." 
            className="pl-9 h-9" 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="flex justify-center md:absolute md:left-1/2 md:-translate-x-1/2">
           <PaginationControls />
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant={selectedTag ? "secondary" : "outline"} size="sm" className="gap-1 px-3 h-9">
                <Filter className="h-3 w-3" />
                {selectedTag || "标签"}
                <ChevronDown className="h-3 w-3" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuLabel>按标签筛选</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setSelectedTag(null)}>
                全部标签
              </DropdownMenuItem>
              {availableTags.map(tag => (
                <DropdownMenuItem key={tag} onClick={() => setSelectedTag(tag)}>
                  {tag}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          
          {selectedTag && (
             <Button variant="ghost" size="icon" className="h-9 w-9" onClick={() => setSelectedTag(null)}>
               <X className="h-4 w-4" />
             </Button>
          )}

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="gap-1 px-3 h-9">
                <span className="hidden sm:inline">{getSortLabel()}</span>
                <span className="sm:hidden">排序</span>
                <ChevronDown className="h-3 w-3" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuLabel>排序方式</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setSortOption('created_at_desc')}>
                创建时间 (最新)
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setSortOption('created_at_asc')}>
                创建时间 (最早)
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setSortOption('clicks_desc')}>
                点击量 (最高)
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setSortOption('clicks_asc')}>
                点击量 (最低)
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* List */}
      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : links.length === 0 ? (
        <Card className="flex flex-col items-center justify-center p-8 rounded-xl border-zinc-200/50 dark:border-zinc-800/50">
          <div className="mb-4 flex h-24 w-24 items-center justify-center rounded-full bg-zinc-100 dark:bg-zinc-800">
             <LinkIcon className="h-12 w-12 text-muted-foreground opacity-50" />
          </div>
          <CardTitle className="mb-2 text-xl">
             {searchQuery || selectedTag ? '未找到匹配的链接' : '还没有短链接？'}
          </CardTitle>
          <CardDescription className="mb-4 text-center">
             {searchQuery || selectedTag ? '请尝试调整搜索关键词或筛选条件。' : '点击上方“创建链接”按钮，开始您的分享之旅。'}
          </CardDescription>
          {!searchQuery && !selectedTag && (
             <Button onClick={openCreateDialog}>
               <Plus className="mr-2 h-4 w-4" />
               创建第一个链接
             </Button>
          )}
        </Card>
      ) : (
        <div className="grid gap-3">
          {links.map((link) => (
            <Card key={link.shortCode} className="rounded-xl border-zinc-200/50 dark:border-zinc-800/50 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors">
              <CardContent className="flex items-center space-x-4 p-2">
                <img
                  src={link.share?.image || `https://www.google.com/s2/favicons?domain=${new URL(link.originalUrl).hostname}&sz=32`}
                  alt="Favicon"
                  className="h-8 w-8 rounded-full bg-zinc-100 object-cover shrink-0"
                  onError={(e) => {
                    e.currentTarget.src = '/assets/favicon.svg';
                    e.currentTarget.className = 'h-8 w-8 rounded-full bg-zinc-100 p-1 shrink-0';
                  }}
                />
                
                {/* 链接主体信息 */}
                <div className="flex-1 overflow-hidden min-w-0">
                  <div className="flex items-center gap-2">
                    <Link to={`/links/${link.shortCode}`} className="font-bold text-primary hover:underline truncate text-sm sm:text-base">
                      {link.shortUrl}
                    </Link>
                    {/* 状态 Badge */}
                    {link.status === 1 ? (
                       <Badge variant="outline" className="text-green-600 border-green-200 bg-green-50 shrink-0 text-[10px] h-5 px-1.5">有效</Badge>
                    ) : (
                       <Badge variant="destructive" className="shrink-0 text-[10px] h-5 px-1.5">失效</Badge>
                    )}
                    
                    <div className="flex items-center">
                        <Button variant="ghost" size="icon" className="h-6 w-6 shrink-0 text-muted-foreground hover:text-foreground" onClick={() => handleCopy(link.shortUrl)} title="复制链接">
                        <Copy className="h-3 w-3" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-6 w-6 shrink-0 text-muted-foreground hover:text-foreground" onClick={() => window.open(link.shortUrl, '_blank')} title="访问链接">
                        <ExternalLink className="h-3 w-3" />
                        </Button>
                    </div>
                  </div>
                  <p className="truncate text-xs text-muted-foreground mt-0.5">{link.originalUrl}</p>
                </div>
                
                {/* 数据统计区 */}
                <div className="hidden md:flex flex-col items-end shrink-0 w-24 space-y-1">
                  <div className="text-right">
                    <p className="text-sm font-bold leading-none">{link.clickCount || 0}</p>
                    <p className="text-[10px] text-muted-foreground">总点击</p>
                  </div>
                </div>

                {/* 时间信息区 */}
                <div className="hidden lg:block text-right text-xs text-muted-foreground shrink-0 w-32 space-y-1">
                  <div>
                    <p className="scale-90 origin-right text-zinc-400">创建于</p>
                    <p>{link.createdAt || link.created_at ? new Date(link.createdAt || link.created_at!).toLocaleDateString() : '-'}</p>
                  </div>
                   {/* 过期时间 */}
                   {link.expireAt && (
                      <div>
                        <p className="scale-90 origin-right text-zinc-400">过期</p>
                        <p className={new Date(link.expireAt) < new Date() ? "text-red-500" : ""}>
                            {new Date(link.expireAt).toLocaleDateString()}
                        </p>
                      </div>
                   )}
                </div>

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
                    <DropdownMenuItem onClick={() => openQRDialog(link)}>
                      <QrCode className="mr-2 h-4 w-4" /> 二维码
                    </DropdownMenuItem>
                    <DropdownMenuItem className="text-destructive" onClick={() => confirmDelete(link.shortCode)}>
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
      <QRCodeDialog 
        open={isQRDialogOpen} 
        onOpenChange={setIsQRDialogOpen} 
        url={qrLink.url}
        shortCode={qrLink.shortCode}
      />

      <AlertDialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除？</AlertDialogTitle>
            <AlertDialogDescription>
              此操作将永久删除该短链接及其所有统计数据。此操作不可撤销。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={executeDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              确认删除
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}