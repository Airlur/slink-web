// src/pages/LinkDetailsPage.tsx
import { useParams, Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Copy, Download, Edit } from 'lucide-react';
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
import { Separator } from '@/components/ui/separator';

// 模拟数据
const dummyLinkDetails = {
  shortCode: 'slink-abc',
  shortUrl: 'https://slink.me/slink-abc',
  originalUrl: 'https://example.com/a/very/long/original/url/for/testing',
  createdAt: '2023-11-20T10:00:00Z',
  totalClicks: 12345,
  share: {
    title: '示例短链接',
    desc: '这是一个示例短链接的描述。',
    image: 'https://via.placeholder.com/1200x630/2563eb/ffffff?text=SLINK+OG+Image',
  },
};

const trendData = [
  { name: '11/20', clicks: 120 },
  { name: '11/21', clicks: 200 },
  { name: '11/22', clicks: 150 },
  { name: '11/23', clicks: 300 },
  { name: '11/24', clicks: 250 },
  { name: '11/25', clicks: 400 },
  { name: '11/26', clicks: 350 },
];

const geoData = [
  { name: '广东', value: 300 },
  { name: '北京', value: 200 },
  { name: '上海', value: 150 },
  { name: '浙江', value: 100 },
  { name: '四川', value: 80 },
];

const deviceData = [
  { name: 'Desktop', value: 500 },
  { name: 'Mobile', value: 300 },
  { name: 'Tablet', value: 100 },
];

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#AF19FF'];

const accessLogs = [
  { id: 1, ip: '192.168.1.1', time: '2023-12-09 14:23:00', userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/108.0.0.0' },
  { id: 2, ip: '192.168.1.2', time: '2023-12-09 14:23:15', userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/537.36' },
  { id: 3, ip: '192.168.1.3', time: '2023-12-09 14:23:30', userAgent: 'Mozilla/5.0 (Linux; Android 10) Firefox/107.0' },
  { id: 4, ip: '192.168.1.4', time: '2023-12-09 14:23:45', userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 13_5 like Mac OS X) Chrome/83.0.4103.88' },
  { id: 5, ip: '192.168.1.5', time: '2023-12-09 14:24:00', userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Edge/108.0.0.0' },
];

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

  if (!shortCode) {
    return <div>找不到短链接。</div>;
  }

  const { shortUrl, originalUrl, totalClicks, share } = dummyLinkDetails;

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


  return (
    <div className="space-y-6">
      {/* 头部信息 */}
      <Card className="rounded-xl border-zinc-200/50 dark:border-zinc-800/50">
        <CardContent className="flex flex-col gap-6 p-6 lg:flex-row lg:items-center lg:justify-between">
          {/* 左侧: 二维码 */}
          <div className="flex flex-col items-center gap-2 lg:w-1/4">
            <div className="rounded-lg border p-2">
              <QRCode
                id="qrcode-svg"
                value={shortUrl}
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
            <h2 className="text-4xl font-bold text-primary lg:text-5xl">{shortUrl.replace('https://slink.me/', '')}</h2>
            <p className="truncate text-lg text-muted-foreground">{originalUrl}</p>
            <div className="flex items-center justify-center gap-2 lg:justify-start">
              <Button size="sm" onClick={() => handleCopy(shortUrl)}>
                <Copy className="mr-2 h-4 w-4" /> 复制短链接
              </Button>
              <Button variant="outline" size="sm" asChild>
                <Link to={`/links/${shortCode}/edit`}>
                  <Edit className="mr-2 h-4 w-4" /> 编辑
                </Link>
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
                {share?.image && (
                  <img src={share.image} alt="OG Image" className="aspect-video w-full object-cover" />
                )}
                <div className="p-3">
                  <p className="line-clamp-1 text-sm font-semibold">{share?.title || '未设置标题'}</p>
                  <p className="line-clamp-2 text-xs text-muted-foreground">{share?.desc || '未设置描述'}</p>
                  <p className="text-xs text-muted-foreground">{new URL(originalUrl).hostname}</p>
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
                地图（待实现）
              </div>
              <div className="w-1/3 space-y-1">
                {geoData.map((data, index) => (
                  <div key={data.name} className="flex justify-between text-sm">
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
                {accessLogs.map((log) => (
                  <div key={log.id} className="rounded-md border p-3 text-sm">
                    <div className="flex items-center justify-between">
                      <p className="font-medium">{log.ip}</p>
                      <p className="text-muted-foreground">{log.time}</p>
                    </div>
                    <p className="text-muted-foreground truncate">{log.userAgent}</p>
                  </div>
                ))}
                {accessLogs.length === 0 && (
                  <p className="text-center text-muted-foreground">没有访问日志。</p>
                )}
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}