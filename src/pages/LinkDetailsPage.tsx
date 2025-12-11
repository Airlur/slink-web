// src/pages/LinkDetailsPage.tsx
import { useParams, Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Copy, Download, Edit, Loader2 } from 'lucide-react';
import QRCode from 'react-qr-code'; // 假设已安装 react-qr-code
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
import http from '@/lib/http';
import type { ApiResponse, Shortlink, StatsTrendResponse, StatsLogsResponse, AccessLog } from '@/types/api';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#AF19FF'];

// Recharts 自定义 Tooltip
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
  const [link, setLink] = useState<Shortlink | null>(null);
  const [loading, setLoading] = useState(true);
  const [trendData, setTrendData] = useState<any[]>([]);
  const [logs, setLogs] = useState<AccessLog[]>([]);

  // 占位数据 (等待后端实现相关统计接口)
  const [geoData, setGeoData] = useState([
    { name: '暂无数据', value: 0 },
  ]);
  const [deviceData, setDeviceData] = useState([
    { name: '暂无数据', value: 0 },
  ]);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);

  useEffect(() => {
    if (!shortCode) return;

    const fetchData = async () => {
      setLoading(true);
      try {
        // 1. 获取链接基础详情
        const linkRes = await http.get<ApiResponse<Shortlink>>(`/shortlinks/${shortCode}`);
        if (linkRes.data.code === 200) {
          setLink(linkRes.data.data);
        }

        // 2. 获取趋势数据
        try {
          // 假设后端接口支持 query 参数
          const trendRes = await http.get<ApiResponse<StatsTrendResponse>>(`/shortlinks/${shortCode}/stats/trend?granularity=day`);
          if (trendRes.data.code === 200 && trendRes.data.data?.trend) {
             setTrendData(trendRes.data.data.trend.map(t => ({ name: t.time, clicks: t.count })));
          }
        } catch (e) { console.warn('获取趋势失败或接口未就绪', e); }

        // 3. 获取访问日志
        try {
          const logsRes = await http.get<ApiResponse<StatsLogsResponse>>(`/shortlinks/${shortCode}/stats/logs?page=1&page_size=50`);
          if (logsRes.data.code === 200 && logsRes.data.data?.data) {
            setLogs(logsRes.data.data.data);
          }
        } catch (e) { console.warn('获取日志失败或接口未就绪', e); }

        // TODO: 获取地理分布和设备分布 (接口待确认)
        // const geoRes = await http.get(...)
        // const deviceRes = await http.get(...)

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
      {/* 头部信息 */}
      <Card className="rounded-xl border-zinc-200/50 dark:border-zinc-800/50">
        <CardContent className="flex flex-col gap-6 p-6 lg:flex-row lg:items-center lg:justify-between">
          {/* 左侧: 二维码 */}
          <div className="flex flex-col items-center gap-2 lg:w-1/4">
            <div className="rounded-lg border p-2 bg-white">
              <QRCode
                id="qrcode-svg"
                value={link.shortUrl}
                size={128}
                level="H"
                bgColor="#ffffff"
                fgColor="#000000"
              />
            </div>
            <Button variant="outline" size="sm" onClick={downloadQRCode}>
              <Download className="mr-2 h-4 w-4" /> 下载二维码
            </Button>
          </div>

          {/* 中间: 短链接信息 */}
          <div className="flex-1 space-y-2 text-center lg:text-left lg:w-1/2">
            <h2 className="text-4xl font-bold text-primary lg:text-5xl">{link.shortUrl.split('/').pop()}</h2>
            <p className="truncate text-lg text-muted-foreground">{link.originalUrl}</p>
            <div className="flex items-center justify-center gap-2 lg:justify-start">
              <Button size="sm" onClick={() => handleCopy(link.shortUrl)}>
                <Copy className="mr-2 h-4 w-4" /> 复制短链接
              </Button>
              <Button variant="outline" size="sm" onClick={() => setIsEditDialogOpen(true)}>
                <Edit className="mr-2 h-4 w-4" /> 编辑
              </Button>
            </div>
          </div>

          {/* 右侧: OG 卡片预览 */}
          <div className="lg:w-1/4">
            <Card className="overflow-hidden rounded-lg border-zinc-200/50 dark:border-zinc-800/50">
              <CardHeader className="p-3 pb-0">
                <CardDescription className="text-center text-xs">社交分享预览</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                {link.share?.image ? (
                  <img src={link.share.image} alt="OG Image" className="aspect-video w-full object-cover" />
                ) : (
                   <div className="aspect-video w-full bg-zinc-100 flex items-center justify-center text-muted-foreground text-xs">暂无预览图</div>
                )}
                <div className="p-3">
                  <p className="line-clamp-1 text-sm font-semibold">{link.share?.title || '未设置标题'}</p>
                  <p className="line-clamp-2 text-xs text-muted-foreground">{link.share?.desc || '未设置描述'}</p>
                  <p className="text-xs text-muted-foreground">{new URL(link.originalUrl).hostname}</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </CardContent>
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
    </div>
  );
}
