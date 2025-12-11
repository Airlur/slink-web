import { useParams, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { 
  Copy, Download, Edit, Loader2, ExternalLink, Calendar, 
  Clock, MousePointerClick, Trash2, Globe, Shield, Tag, Share2,
  ChevronLeft, ChevronRight, MapPin, Monitor, Smartphone, Globe2
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import QRCode from 'react-qr-code';
import { toast } from 'sonner';
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, PieChart, Pie, Cell, Legend
} from 'recharts';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useState, useEffect } from 'react';
import { CreateEditLinkDialog } from '@/components/CreateEditLinkDialog';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, 
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle
} from "@/components/ui/alert-dialog";
import http from '@/lib/http';
import type { 
  ApiResponse, Shortlink, StatsShortlinkTrendResponse, StatsLogsResponse, AccessLog,
  StatsGeoResponse, StatsDeviceResponse, StatsSourcesResponse, DeviceDimension
} from '@/types/api';
import html2canvas from 'html2canvas';

// Icons
const WechatIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4 text-green-600"><path d="M8.69 14.9c-4.3 0-7.8-3.1-7.8-7.1 0-3.9 3.5-7.1 7.8-7.1s7.8 3.2 7.8 7.1c0 3.9-3.5 7.1-7.8 7.1zM20.2 16c0-3.3-3.1-5.9-6.9-5.9s-6.9 2.6-6.9 5.9c0 3.3 3.1 5.9 6.9 5.9 0 0 .1 0 .1 0 .1 0 .2 0 .3 0 .4 0 .8 0 1.2-.1l2.5 1.4-.6-2.2c1.7-1.3 2.8-3.1 2.8-5z"/></svg>
);
const QQIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4 text-blue-500"><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10 10-4.5 10-10S17.5 2 12 2zm0 17.5c-4.1 0-7.5-3.4-7.5-7.5S7.9 4.5 12 4.5s7.5 3.4 7.5 7.5-3.4 7.5-7.5 7.5z"/></svg>
);
const TwitterIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4 text-sky-500"><path d="M22 4s-.7.5-1.5.7c.8-.5 1.5-1.2 1.5-2.2-.8.5-1.6.8-2.6 1-2.4-2.4-6.2-2.4-8.6 0-1.2 1.2-1.9 2.8-1.9 4.5 0 .4 0 .7.1 1.1-6.9-.4-11.5-3.6-13-8.6-.4 1.1-.6 2.3-.6 3.6 0 2.2 1.1 4.2 2.8 5.3-.9 0-1.9-.3-2.7-.8 0 3 2.1 5.6 5.1 6.3-.5.1-1.1.2-1.7.2-.4 0-.8 0-1.2-.1.8 2.6 3.3 4.5 6.2 4.6-2.2 1.7-5.1 2.7-8.2 2.7-.5 0-1.1 0-1.6-.1 2.9 1.9 6.4 2.9 10.1 2.9 12 0 18.6-9.9 18.6-18.6l-.1-.8c1.3-.9 2.4-2 3.3-3.2z"/></svg>
);
const FacebookIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4 text-blue-700"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>
);

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#AF19FF', '#8884d8'];

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="rounded-md border border-zinc-700 bg-zinc-900 p-2 text-sm text-white shadow-lg">
        <p className="font-bold">{label}</p>
        <p className="text-muted-foreground">{`${payload[0].name}: ${payload[0].value}`}</p>
      </div>
    );
  }
  return null;
};

export function LinkDetailsPage() {
  const { shortCode } = useParams<{ shortCode: string }>();
  const navigate = useNavigate();
  
  // Data States
  const [link, setLink] = useState<Shortlink | null>(null);
  const [loading, setLoading] = useState(true);
  const [trendData, setTrendData] = useState<any[]>([]);
  const [geoData, setGeoData] = useState<{name: string, value: number}[]>([]);
  const [deviceData, setDeviceData] = useState<{name: string, value: number}[]>([]);
  const [sourceData, setSourceData] = useState<{name: string, value: number}[]>([]);

  // Logs State
  const [logs, setLogs] = useState<AccessLog[]>([]);
  const [logPagination, setLogPagination] = useState({ page: 1, limit: 10, total: 0 });
  const [logsLoading, setLogsLoading] = useState(false);

  // UI States
  const [deviceDimension, setDeviceDimension] = useState<DeviceDimension>('device_type');
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  // Initial Fetch (Link Info & All Stats)
  useEffect(() => {
    if (!shortCode) return;

    const fetchDetails = async () => {
      setLoading(true);
      try {
        // 1. Link Info
        const linkRes = await http.get<ApiResponse<Shortlink>>(`/shortlinks/${shortCode}`);
        if (linkRes.data.code === 200) {
          setLink(linkRes.data.data);
        }

        // 2. Parallel Stats Fetching
        const [trendRes, geoRes, sourceRes] = await Promise.allSettled([
          http.get<ApiResponse<StatsShortlinkTrendResponse>>(`/shortlinks/${shortCode}/stats/trend?granularity=day`),
          http.get<ApiResponse<StatsGeoResponse>>(`/shortlinks/${shortCode}/stats/provinces`),
          http.get<ApiResponse<StatsSourcesResponse>>(`/shortlinks/${shortCode}/stats/sources`)
        ]);

        // Trend
        if (trendRes.status === 'fulfilled' && trendRes.value.data.data) {
           const rawTrend = trendRes.value.data.data; 
           setTrendData(rawTrend.map((t: any) => ({ 
             name: t.date || t.time, 
             clicks: t.count || t.clicks || t.value || 0 
           })));
        }

        // Geo
        if (geoRes.status === 'fulfilled' && geoRes.value.data.data) {
           setGeoData(geoRes.value.data.data);
        }

        // Sources
        if (sourceRes.status === 'fulfilled' && sourceRes.value.data.data) {
           setSourceData(sourceRes.value.data.data);
        }

      } catch (error) {
        console.error('Details load failed:', error);
        toast.error('无法加载链接详情');
      } finally {
        setLoading(false);
      }
    };

    fetchDetails();
  }, [shortCode]);

  // Fetch Device Data when dimension changes
  useEffect(() => {
    if (!shortCode) return;
    const fetchDeviceData = async () => {
      try {
        const res = await http.get<ApiResponse<StatsDeviceResponse>>(`/shortlinks/${shortCode}/stats/devices?dimension=${deviceDimension}`);
        if (res.data.code === 200 && res.data.data) {
          setDeviceData(res.data.data);
        }
      } catch (e) {
        console.warn('Device fetch failed', e);
      }
    };
    fetchDeviceData();
  }, [shortCode, deviceDimension]);

  // Logs Fetch
  const fetchLogs = async (page: number) => {
    if (!shortCode) return;
    setLogsLoading(true);
    try {
      const res = await http.get<ApiResponse<StatsLogsResponse>>(`/shortlinks/${shortCode}/stats/logs`, {
        params: { page, limit: logPagination.limit }
      });
      
      if (res.data.code === 200 && res.data.data) {
        setLogs(res.data.data.data || []);
        if (res.data.data.pagination) {
          setLogPagination(prev => ({ ...prev, page, total: res.data.data.pagination.total }));
        }
      }
    } catch (e) {
      console.warn('Logs fetch failed', e);
    } finally {
      setLogsLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs(1);
  }, [shortCode]);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success('已复制到剪贴板！');
  };

  // 下载卡片 (html2canvas)
  const handleDownloadCard = async () => {
    const element = document.getElementById('poster-canvas'); // Target the hidden fixed-size poster
    if (!element) {
      toast.error('找不到预览卡片');
      return;
    }
    
    try {
      const canvas = await html2canvas(element, {
        useCORS: true,
        scale: 2, // 高清
        backgroundColor: '#ffffff',
      });
      
      const dataUrl = canvas.toDataURL('image/png');
      const downloadLink = document.createElement('a');
      downloadLink.href = dataUrl;
      downloadLink.download = `${shortCode}-card.png`;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      document.body.removeChild(downloadLink);
      toast.success('卡片已下载！');
    } catch (err) {
      console.error('Download failed:', err);
      toast.error('下载失败，可能是由于图片跨域限制');
    }
  };

  const handleSocialShare = (platform: 'twitter' | 'facebook' | 'qq' | 'wechat') => {
    if (!link) return;
    const text = link.share?.title || link.shortUrl;
    const url = encodeURIComponent(link.shortUrl);
    const summary = encodeURIComponent(link.share?.desc || '');
    const pics = encodeURIComponent(link.share?.image || '');
    let shareUrl = '';

    switch (platform) {
      case 'twitter':
        shareUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${url}`;
        break;
      case 'facebook':
        shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${url}`;
        break;
      case 'qq':
        // QQ PC 分享链接
        shareUrl = `http://connect.qq.com/widget/shareqq/index.html?url=${url}&title=${encodeURIComponent(text)}&summary=${summary}&pics=${pics}`;
        break;
      case 'wechat':
        // 微信通常无法直接唤起，提示扫码
        toast('请使用微信“扫一扫”扫描右侧二维码分享');
        return;
    }
    window.open(shareUrl, '_blank', 'width=800,height=600');
  };

  const handleDelete = async () => {
    if (!shortCode) return;
    try {
      await http.delete(`/shortlinks/${shortCode}`);
      toast.success('删除成功');
      navigate('/links');
    } catch (error: any) {
      toast.error(error.response?.data?.message || '删除失败');
    } finally {
      setDeleteConfirmOpen(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!link) {
    return <div>找不到该短链接信息。</div>;
  }

  const totalPages = Math.ceil(logPagination.total / logPagination.limit);

  return (
    <div className="space-y-6 pb-10">
      {/* 头部信息卡片 */}
      <Card className="overflow-hidden rounded-xl border-zinc-200/50 dark:border-zinc-800/50">
        <div className="flex flex-col xl:flex-row">
          {/* 左侧：主要信息 */}
          <div className="flex-1 p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                {/* 网站图标 */}
                <div className="h-10 w-10 rounded-full bg-zinc-100 flex items-center justify-center overflow-hidden border">
                   <img
                      src={`https://www.google.com/s2/favicons?domain=${new URL(link.originalUrl).hostname}&sz=64`}
                      alt="Icon"
                      className="h-6 w-6 object-cover"
                      onError={(e) => { e.currentTarget.src = '/assets/favicon.svg'; }}
                    />
                </div>
                <div>
                  <h1 className="text-2xl font-bold tracking-tight">{link.shortUrl.split('/').pop()}</h1>
                  <div className="flex items-center gap-2 mt-1">
                    {link.status === 1 ? (
                      <Badge variant="outline" className="text-green-600 border-green-200 bg-green-50">有效</Badge>
                    ) : (
                      <Badge variant="destructive">失效</Badge>
                    )}
                    <span className="text-xs text-muted-foreground flex items-center gap-1">
                      <Shield className="h-3 w-3" /> 公开访问
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => window.open(link.shortUrl, '_blank')}>
                  <ExternalLink className="mr-2 h-4 w-4" /> 访问
                </Button>
                <Button variant="outline" size="sm" onClick={() => handleCopy(link.shortUrl)}>
                  <Copy className="mr-2 h-4 w-4" /> 复制
                </Button>
                <Button variant="outline" size="sm" onClick={() => setIsEditDialogOpen(true)}>
                  <Edit className="mr-2 h-4 w-4" /> 编辑
                </Button>
                <Button variant="outline" size="sm" className="text-destructive hover:bg-destructive/10" onClick={() => setDeleteConfirmOpen(true)}>
                  <Trash2 className="mr-2 h-4 w-4" /> 删除
                </Button>
              </div>
            </div>

            <Separator />

            <div>
              <h3 className="text-sm font-medium text-muted-foreground mb-1">原始链接</h3>
              <div className="flex items-center gap-2 bg-muted/50 p-3 rounded-md group">
                <p className="text-sm truncate flex-1 font-mono">{link.originalUrl}</p>
                <Button variant="ghost" size="icon" className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => handleCopy(link.originalUrl)}>
                  <Copy className="h-3 w-3" />
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground flex items-center gap-1"><Calendar className="h-3 w-3" /> 创建时间</p>
                <p className="text-sm font-medium">
                  {link.createdAt || link.created_at ? new Date(link.createdAt || link.created_at!).toLocaleDateString() : '-'}
                </p>
              </div>
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground flex items-center gap-1"><Clock className="h-3 w-3" /> 过期时间</p>
                <p className={`text-sm font-medium ${link.expireAt && new Date(link.expireAt) < new Date() ? "text-red-500" : ""}`}>
                  {link.expireAt ? new Date(link.expireAt).toLocaleDateString() : '永久有效'}
                </p>
              </div>
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground flex items-center gap-1"><MousePointerClick className="h-3 w-3" /> 总点击数</p>
                <p className="text-sm font-medium">{link.clickCount || 0}</p>
              </div>
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground flex items-center gap-1"><Tag className="h-3 w-3" /> 标签</p>
                <div className="flex flex-wrap gap-1">
                  {link.tags && link.tags.length > 0 ? (
                    link.tags.map(tag => <Badge key={tag} variant="secondary" className="text-[10px] px-1 h-5">{tag}</Badge>)
                  ) : (
                    <span className="text-sm text-muted-foreground">-</span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* 右侧：分享海报与二维码 */}
          <div className="xl:w-96 border-t xl:border-t-0 xl:border-l bg-zinc-50/50 dark:bg-zinc-900/50 p-6 flex flex-col gap-4">
            <h3 className="text-sm font-medium flex items-center gap-2">
              <Share2 className="h-4 w-4" /> 分享卡片
            </h3>
            
            {/* UI 预览卡片 (响应式) */}
            <div className="relative rounded-xl border bg-card text-card-foreground shadow-sm overflow-hidden group bg-white dark:bg-zinc-950">
              <div className="aspect-[1.91/1] w-full bg-muted relative flex items-center justify-center overflow-hidden">
                {link.share?.image ? (
                  <img src={link.share.image} alt="OG" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" crossOrigin="anonymous" />
                ) : (
                  <div className="text-muted-foreground text-xs flex flex-col items-center gap-1">
                    <Globe className="h-8 w-8 opacity-20" />
                    <span>无预览图</span>
                  </div>
                )}
              </div>
              
              <div className="p-4 pr-24 min-h-[100px]">
                <h4 className="font-bold text-sm line-clamp-2 leading-tight mb-1">
                  {link.share?.title || '未设置分享标题'}
                </h4>
                <p className="text-xs text-muted-foreground line-clamp-2 mb-2">
                  {link.share?.desc || '未设置描述信息...'}
                </p>
                <div className="flex items-center gap-1.5 mt-2 opacity-70">
                  <img 
                    src={`https://www.google.com/s2/favicons?domain=${new URL(link.originalUrl).hostname}&sz=32`} 
                    alt="Favicon"
                    className="w-3.5 h-3.5 rounded-sm"
                    crossOrigin="anonymous"
                    onError={(e) => { e.currentTarget.style.display = 'none'; }}
                  />
                  <p className="text-[10px] text-muted-foreground uppercase font-medium">
                    {new URL(link.originalUrl).hostname}
                  </p>
                </div>
              </div>

              {/* QR Code Overlay */}
              <div className="absolute bottom-3 right-3 bg-white p-1.5 rounded-lg border shadow-sm z-10">
                <QRCode
                  value={link.shortUrl}
                  size={72}
                  level="M"
                  bgColor="#ffffff"
                  fgColor="#000000"
                />
              </div>
            </div>

            {/* 隐藏的截图专用 DOM (固定尺寸 600x400，确保下载样式完美，移出视口但保持可见性) */}
            <div style={{ position: 'fixed', top: 0, left: 0, zIndex: -50, opacity: 0, pointerEvents: 'none' }}>
              <div id="poster-canvas" className="w-[600px] h-[400px] bg-white relative flex flex-col overflow-hidden border">
                 {/* 图片区域 (240px) */}
                 <div className="h-[240px] w-full bg-zinc-100 relative overflow-hidden flex items-center justify-center">
                    {link.share?.image ? (
                      <img src={link.share.image} className="w-full h-full object-cover" crossOrigin="anonymous" />
                    ) : (
                      <div className="text-zinc-300 flex flex-col items-center">
                        <Globe className="h-16 w-16" />
                      </div>
                    )}
                 </div>
                 {/* 内容区域 (160px) */}
                 <div className="flex-1 p-6 flex flex-row items-end justify-between bg-white">
                    <div className="flex-1 pr-6 flex flex-col h-full justify-center">
                       <h3 className="text-xl font-bold text-black line-clamp-2 leading-tight mb-2">
                         {link.share?.title || '未设置分享标题'}
                       </h3>
                       <p className="text-sm text-zinc-500 line-clamp-2 leading-snug">
                         {link.share?.desc || '未设置描述信息...'}
                       </p>
                       <div className="flex items-center gap-2 mt-auto pt-3">
                          <img 
                            src={`https://www.google.com/s2/favicons?domain=${new URL(link.originalUrl).hostname}&sz=32`} 
                            className="w-4 h-4 rounded-sm"
                            crossOrigin="anonymous"
                          />
                          <span className="text-xs text-zinc-400 uppercase font-bold tracking-wide">
                            {new URL(link.originalUrl).hostname}
                          </span>
                       </div>
                    </div>
                    {/* 二维码 */}
                    <div className="bg-white p-2 border border-zinc-100 rounded-xl shadow-sm shrink-0">
                       <QRCode
                          value={link.shortUrl}
                          size={96}
                          level="Q"
                          bgColor="#ffffff"
                          fgColor="#000000"
                       />
                    </div>
                 </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <Button variant="outline" size="sm" onClick={handleDownloadCard}>
                <Download className="mr-2 h-4 w-4" /> 下载卡片
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="default" size="sm">
                    <Share2 className="mr-2 h-4 w-4" /> 分享卡片
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => handleSocialShare('twitter')} className="gap-2">
                    <TwitterIcon /> Twitter / X
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleSocialShare('facebook')} className="gap-2">
                    <FacebookIcon /> Facebook
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleSocialShare('qq')} className="gap-2">
                    <QQIcon /> QQ 分享
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleSocialShare('wechat')} className="gap-2">
                    <WechatIcon /> 微信 (扫码)
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>
      </Card>

      {/* 可视化图表 */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* 流量趋势 */}
        <Card className="lg:col-span-2 rounded-xl border-zinc-200/50 dark:border-zinc-800/50">
          <CardHeader>
            <CardTitle>流量趋势</CardTitle>
            <CardDescription>最近30天点击量</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              {trendData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trendData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorClicks" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#8884d8" stopOpacity={0.8} />
                        <stop offset="95%" stopColor="#8884d8" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <XAxis 
                      dataKey="name" 
                      stroke="#888888" 
                      fontSize={12} 
                      tickLine={false} 
                      axisLine={false}
                      tickFormatter={(val) => {
                         const d = new Date(val);
                         return !isNaN(d.getTime()) ? `${d.getMonth()+1}-${d.getDate()}` : val;
                      }}
                    />
                    <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                    <CartesianGrid vertical={false} strokeDasharray="3 3" />
                    <Tooltip content={<CustomTooltip />} />
                    <Area type="monotone" dataKey="clicks" stroke="#8884d8" fillOpacity={1} fill="url(#colorClicks)" />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center text-muted-foreground">暂无趋势数据</div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* 左列：地理分布 & 来源 */}
        <div className="space-y-6">
          <Card className="rounded-xl border-zinc-200/50 dark:border-zinc-800/50">
            <CardHeader>
              <CardTitle>地理分布 (Top Province)</CardTitle>
            </CardHeader>
            <CardContent>
              {geoData.length > 0 ? (
                <div className="space-y-3">
                  {geoData.slice(0, 5).map((item, index) => (
                    <div key={item.name} className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <span className="flex h-5 w-5 items-center justify-center rounded bg-muted text-[10px] font-medium text-muted-foreground">
                          {index + 1}
                        </span>
                        <span>{item.name || 'Unknown'}</span>
                      </div>
                      <span className="font-mono text-muted-foreground">{item.value}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="h-[200px] flex items-center justify-center text-muted-foreground text-sm bg-muted/20 rounded-md">
                  <MapPin className="mr-2 h-4 w-4" /> 暂无地理数据
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="rounded-xl border-zinc-200/50 dark:border-zinc-800/50">
            <CardHeader>
              <CardTitle>来源分析 (Top Sources)</CardTitle>
            </CardHeader>
            <CardContent>
               {sourceData.length > 0 ? (
                <div className="space-y-3">
                  {sourceData.slice(0, 5).map((item, index) => (
                    <div key={item.name} className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <span className="flex h-5 w-5 items-center justify-center rounded bg-muted text-[10px] font-medium text-muted-foreground">
                          {index + 1}
                        </span>
                        <span className="truncate max-w-[180px]" title={item.name}>{item.name === 'direct' ? '直接访问' : item.name}</span>
                      </div>
                      <span className="font-mono text-muted-foreground">{item.value}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="h-[200px] flex items-center justify-center text-muted-foreground text-sm bg-muted/20 rounded-md">
                  <Globe2 className="mr-2 h-4 w-4" /> 暂无来源数据
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* 右列：设备/环境分布 */}
        <Card className="rounded-xl border-zinc-200/50 dark:border-zinc-800/50 flex flex-col">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle>环境分布</CardTitle>
            <Tabs 
              value={deviceDimension} 
              onValueChange={(v) => setDeviceDimension(v as DeviceDimension)} 
              className="w-[180px]"
            >
              <TabsList className="grid w-full grid-cols-3 h-8">
                <TabsTrigger value="device_type" className="text-xs px-1" title="设备类型"><Smartphone className="h-3 w-3" /></TabsTrigger>
                <TabsTrigger value="os" className="text-xs px-1" title="操作系统"><Monitor className="h-3 w-3" /></TabsTrigger>
                <TabsTrigger value="browser" className="text-xs px-1" title="浏览器"><Globe className="h-3 w-3" /></TabsTrigger>
              </TabsList>
            </Tabs>
          </CardHeader>
          <CardContent className="flex-1 min-h-[300px]">
            {deviceData.length > 0 ? (
               <div className="h-[300px] w-full">
                 <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={deviceData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {deviceData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} strokeWidth={0} />
                        ))}
                      </Pie>
                      <Tooltip content={<CustomTooltip />} />
                      <Legend verticalAlign="bottom" height={36} iconType="circle" />
                    </PieChart>
                 </ResponsiveContainer>
               </div>
            ) : (
              <div className="h-full flex items-center justify-center text-muted-foreground text-sm bg-muted/20 rounded-md">
                <Monitor className="mr-2 h-4 w-4" /> 暂无设备数据
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* 访问日志 (严格独立列) */}
      <Card className="rounded-xl border-zinc-200/50 dark:border-zinc-800/50">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>访问日志</CardTitle>
          <div className="text-xs text-muted-foreground">共 {logPagination.total} 条记录</div>
        </CardHeader>
        <CardContent>
          {logsLoading ? (
             <div className="py-8 flex justify-center"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
          ) : logs.length === 0 ? (
             <div className="py-8 text-center text-muted-foreground text-sm">暂无访问日志</div>
          ) : (
            <div className="rounded-md border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>IP</TableHead>
                    <TableHead>UserAgent</TableHead>
                    <TableHead>设备类型</TableHead>
                    <TableHead>操作系统</TableHead>
                    <TableHead>浏览器</TableHead>
                    <TableHead>省份</TableHead>
                    <TableHead>城市</TableHead>
                    <TableHead>渠道</TableHead>
                    <TableHead>访问时间</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {logs.map((log) => (
                    <TableRow key={log.id || log.ID}>
                      <TableCell className="font-mono text-xs whitespace-nowrap">{log.ip || log.IP}</TableCell>
                      <TableCell className="max-w-[200px] truncate text-xs" title={log.userAgent || log.UserAgent}>
                        {log.userAgent || log.UserAgent || '-'}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">{log.deviceType || log.DeviceType}</TableCell>
                      <TableCell className="whitespace-nowrap">{log.osVersion || log.OsVersion}</TableCell>
                      <TableCell className="whitespace-nowrap">{log.browser || log.Browser}</TableCell>
                      <TableCell className="whitespace-nowrap">{log.province || log.Province || 'Unknown'}</TableCell>
                      <TableCell className="whitespace-nowrap">{log.city || log.City || 'Unknown'}</TableCell>
                      <TableCell className="whitespace-nowrap">{log.channel || log.Channel || 'Direct'}</TableCell>
                      <TableCell className="font-mono text-xs whitespace-nowrap">
                        {(log.accessedAt || log.AccessedAt) ? new Date(log.accessedAt || log.AccessedAt!).toLocaleString() : '-'}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}

          {/* 分页组件 */}
          {totalPages > 1 && (
            <div className="flex items-center justify-end space-x-2 mt-4 pt-4">
              <Button
                variant="outline"
                size="sm"
                onClick={() => fetchLogs(logPagination.page - 1)}
                disabled={logPagination.page <= 1 || logsLoading}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="text-sm text-muted-foreground">
                {logPagination.page} / {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => fetchLogs(logPagination.page + 1)}
                disabled={logPagination.page >= totalPages || logsLoading}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
      
      <CreateEditLinkDialog
        open={isEditDialogOpen}
        onOpenChange={setIsEditDialogOpen}
        editingLink={link}
        onSuccess={() => window.location.reload()}
      />

      <AlertDialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除？</AlertDialogTitle>
            <AlertDialogDescription>
              此操作将永久删除该短链接 "{link.shortCode}" 及其所有统计数据。此操作不可撤销。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              确认删除
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}