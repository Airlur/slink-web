import { useParams, Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { 
  Copy, Download, Edit, Loader2, ExternalLink, Calendar, 
  Clock, MousePointerClick, Trash2, Globe, Shield, Tag, Share2
} from 'lucide-react';
import QRCode from 'react-qr-code';
import { toast } from 'sonner';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useState, useEffect } from 'react';
import { CreateEditLinkDialog } from '@/components/CreateEditLinkDialog';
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
import http from '@/lib/http';
import type { ApiResponse, Shortlink, StatsTrendResponse, StatsLogsResponse, AccessLog } from '@/types/api';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#AF19FF'];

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
  const [link, setLink] = useState<Shortlink | null>(null);
  const [loading, setLoading] = useState(true);
  const [trendData, setTrendData] = useState<any[]>([]);
  const [logs, setLogs] = useState<AccessLog[]>([]);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  // 占位数据 (等待后端实现相关统计接口)
  const [geoData, setGeoData] = useState([
    { name: '暂无数据', value: 0 },
  ]);
  const [deviceData, setDeviceData] = useState([
    { name: '暂无数据', value: 0 },
  ]);

  useEffect(() => {
    if (!shortCode) return;

    const fetchData = async () => {
      setLoading(true);
      try {
        const linkRes = await http.get<ApiResponse<Shortlink>>(`/shortlinks/${shortCode}`);
        if (linkRes.data.code === 200) {
          setLink(linkRes.data.data);
        }

        try {
          const trendRes = await http.get<ApiResponse<StatsTrendResponse>>(`/shortlinks/${shortCode}/stats/trend?granularity=day`);
          if (trendRes.data.code === 200 && trendRes.data.data?.trend) {
             setTrendData(trendRes.data.data.trend.map(t => ({ name: t.time, clicks: t.count })));
          }
        } catch (e) { console.warn('获取趋势失败或接口未就绪', e); }

        try {
          const logsRes = await http.get<ApiResponse<StatsLogsResponse>>(`/shortlinks/${shortCode}/stats/logs?page=1&page_size=50`);
          if (logsRes.data.code === 200 && logsRes.data.data?.data) {
            setLogs(logsRes.data.data.data);
          }
        } catch (e) { console.warn('获取日志失败或接口未就绪', e); }

      } catch (error) {
        console.error('加载详情失败:', error);
        toast.error('无法加载链接详情');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [shortCode]);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success('已复制到剪贴板！');
  };

  const downloadQRCode = () => {
    const svgElement = document.getElementById('qrcode-svg');
    if (svgElement) {
      const svgData = new XMLSerializer().serializeToString(svgElement);
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const img = new Image();
        img.onload = () => {
          canvas.width = img.width;
          canvas.height = img.height;
          ctx.drawImage(img, 0, 0);
          const pngFile = canvas.toDataURL('image/png');
          const downloadLink = document.createElement('a');
          downloadLink.href = pngFile;
          downloadLink.download = `${shortCode}-qrcode.png`;
          document.body.appendChild(downloadLink);
          downloadLink.click();
          document.body.removeChild(downloadLink);
          toast.success('二维码已下载！');
        };
        img.src = 'data:image/svg+xml;base64,' + btoa(svgData);
      }
    } else {
      toast.error('无法找到二维码进行下载。');
    }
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

  return (
    <div className="space-y-6">
      {/* 头部信息卡片 */}
      <Card className="overflow-hidden rounded-xl border-zinc-200/50 dark:border-zinc-800/50">
        <div className="flex flex-col lg:flex-row">
          {/* 左侧：主要信息 */}
          <div className="flex-1 p-6 space-y-6">
            {/* 1. 标题与操作栏 */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                  <Globe className="h-5 w-5" />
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

            {/* 2. 原始链接 */}
            <div>
              <h3 className="text-sm font-medium text-muted-foreground mb-1">原始链接</h3>
              <div className="flex items-center gap-2 bg-muted/50 p-3 rounded-md group">
                <p className="text-sm truncate flex-1 font-mono">{link.originalUrl}</p>
                <Button variant="ghost" size="icon" className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => handleCopy(link.originalUrl)}>
                  <Copy className="h-3 w-3" />
                </Button>
              </div>
            </div>

            {/* 3. 详细元数据 Grid */}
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

          {/* 右侧/下方：二维码与预览 (Desktop时在右侧，Mobile在下方) */}
          <div className="lg:w-80 border-t lg:border-t-0 lg:border-l bg-zinc-50/50 dark:bg-zinc-900/50 p-6 flex flex-col gap-6">
            {/* 二维码 */}
            <div className="flex flex-col items-center gap-3">
              <div className="bg-white p-2 rounded-lg border shadow-sm">
                <QRCode
                  id="qrcode-svg"
                  value={link.shortUrl}
                  size={140}
                  level="M"
                  bgColor="#ffffff"
                  fgColor="#000000"
                />
              </div>
              <Button variant="outline" size="sm" className="w-full" onClick={downloadQRCode}>
                <Download className="mr-2 h-4 w-4" /> 下载二维码
              </Button>
            </div>

            {/* OG Preview */}
            <div className="space-y-2">
              <h3 className="text-xs font-medium text-muted-foreground flex items-center gap-1">
                <Share2 className="h-3 w-3" /> 社交分享预览
              </h3>
              <div className="rounded-lg border bg-card text-card-foreground shadow-sm overflow-hidden">
                {link.share?.image ? (
                  <img src={link.share.image} alt="OG" className="w-full aspect-[1.91/1] object-cover" />
                ) : (
                  <div className="w-full aspect-[1.91/1] bg-muted flex items-center justify-center text-muted-foreground text-xs">
                    无预览图
                  </div>
                )}
                <div className="p-3 space-y-1">
                  <p className="text-xs font-semibold line-clamp-1">{link.share?.title || '未设置标题'}</p>
                  <p className="text-[10px] text-muted-foreground line-clamp-2">{link.share?.desc || '未设置描述信息...'}</p>
                  <p className="text-[10px] text-muted-foreground uppercase mt-1">{new URL(link.originalUrl).hostname}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* 可视化图表 */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* 主要趋势图 */}
        <Card className="lg:col-span-2 rounded-xl border-zinc-200/50 dark:border-zinc-800/50">
          <CardHeader>
            <CardTitle>流量趋势</CardTitle>
            <CardDescription>最近7天/30天点击量</CardDescription>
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
                    <XAxis dataKey="name" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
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

        {/* 地理分布 */}
        <Card className="rounded-xl border-zinc-200/50 dark:border-zinc-800/50">
          <CardHeader>
            <CardTitle>地理分布</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[250px] flex gap-4">
              {/* 地图占位符 */}
              <div className="flex-1 flex items-center justify-center bg-muted rounded-md text-muted-foreground text-sm">
                地图（需接入 /stats/geo 接口）
              </div>
              <div className="w-1/3 space-y-1">
                {geoData.map((data, index) => (
                  <div key={data.name || index} className="flex justify-between text-sm">
                    <span>{data.name}</span>
                    <span className="font-medium">{data.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 设备/来源分布 */}
        <Card className="rounded-xl border-zinc-200/50 dark:border-zinc-800/50">
          <CardHeader>
            <CardTitle>设备/来源分布</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[250px] flex items-center justify-center">
              {deviceData[0].name === '暂无数据' ? (
                 <div className="text-muted-foreground text-sm">暂无设备数据 (需接入 /stats/devices 接口)</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                    <Pie
                      data={deviceData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      fill="#8884d8"
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {deviceData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                    <Legend layout="vertical" align="right" verticalAlign="middle" />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 访问日志 */}
      <Card className="rounded-xl border-zinc-200/50 dark:border-zinc-800/50">
        <CardHeader>
          <CardTitle>访问日志</CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="recent" className="w-full">
            <TabsList>
              <TabsTrigger value="recent">最近50条</TabsTrigger>
              {/* <TabsTrigger value="all">所有日志</TabsTrigger> */}
            </TabsList>
            <TabsContent value="recent" className="mt-4">
              <div className="space-y-4">
                {logs.map((log, index) => (
                  <div key={index} className="rounded-md border p-3 text-sm">
                    <div className="flex items-center justify-between">
                      <p className="font-medium">{log.ip}</p>
                      <p className="text-muted-foreground">{log.timestamp ? new Date(log.timestamp).toLocaleString() : '-'}</p>
                    </div>
                    <p className="text-muted-foreground truncate">{log.userAgent}</p>
                  </div>
                ))}
                {logs.length === 0 && (
                  <p className="text-center text-muted-foreground">没有访问日志。</p>
                )}
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
      
      <CreateEditLinkDialog
        open={isEditDialogOpen}
        onOpenChange={setIsEditDialogOpen}
        editingLink={link}
        onSuccess={() => {
           // 刷新页面或重新获取数据
           window.location.reload(); 
        }}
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