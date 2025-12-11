// src/pages/DashboardPage.tsx
import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { ChevronDown, ArrowUpRight, ArrowDownRight, Copy } from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import http from '@/lib/http';
import type { ApiResponse, Shortlink } from '@/types/api';

// 临时定义仪表盘统计数据的接口（等待后端提供聚合接口）
interface DashboardMetrics {
  totalLinks: number;
  totalClicks: number;
  todayClicks: number;
  recentLinks: Shortlink[];
}

// Recharts 自定义 Tooltip 组件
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

export function DashboardPage() {
  const [timeRange, setTimeRange] = useState('30d');
  const [loading, setLoading] = useState(true);
  const [metrics, setMetrics] = useState<DashboardMetrics>({
    totalLinks: 0,
    totalClicks: 0,
    todayClicks: 0,
    recentLinks: [],
  });

  // 获取仪表盘数据
  useEffect(() => {
    const fetchDashboardData = async () => {
      setLoading(true);
      try {
        // 1. 获取最近的短链接 (用于快捷入口和计算总数)
        // 注意：这里假设 /shortlinks/my 接口存在并支持分页
        const linksRes = await http.get<ApiResponse<{ data: Shortlink[], pagination: { total: number } }>>('/shortlinks/my?page=1&limit=4&sort_by=created_at_desc');
        
        if (linksRes.data.code === 200 && linksRes.data.data) {
          const responseData = linksRes.data.data;
          // 适配 data.data 是数组的情况
          const recentLinksList = Array.isArray(responseData.data) ? responseData.data : [];
          const totalCount = responseData.pagination ? responseData.pagination.total : 0;

          setMetrics(prev => ({
            ...prev,
            totalLinks: totalCount,
            recentLinks: recentLinksList,
          }));
        }

        // 2. 获取聚合统计数据 (点击量等)
        // 注意：目前 API 文档未提供用户级聚合统计接口 (GET /stats/user/overview)，
        // 此处仅为演示代码结构，实际需后端支持。暂不发起请求以免报错。
        // const statsRes = await http.get('/stats/user/overview'); 
        
      } catch (error) {
        console.error('获取仪表盘数据失败:', error);
        // 不在这里弹出 toast 以免打扰用户，静默失败或显示空状态
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success('已复制到剪贴板！');
  };

  // 模拟的趋势数据 (等待后端接口)
  const trendData = [
    { name: '1日', visits: 0 }, { name: '2日', visits: 0 }, { name: '3日', visits: 0 },
  ];

  return (
    <div className="space-y-6">
      {/* 指标卡片区域 */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="rounded-xl border-zinc-200/50 dark:border-zinc-800/50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">总链接数</CardTitle>
            <ArrowUpRight className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{loading ? '-' : metrics.totalLinks}</div>
            <p className="text-xs text-muted-foreground">当前生效的链接</p>
          </CardContent>
        </Card>
        
        <Card className="rounded-xl border-zinc-200/50 dark:border-zinc-800/50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">今日点击</CardTitle>
             {/* 暂无数据 */}
             <div className="h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">-</div>
            <p className="text-xs text-muted-foreground">需接入聚合统计接口</p>
          </CardContent>
        </Card>

        <Card className="rounded-xl border-zinc-200/50 dark:border-zinc-800/50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">总点击数</CardTitle>
            <div className="h-4 w-4" />
          </CardHeader>
          <CardContent>
             <div className="text-2xl font-bold">-</div>
             <p className="text-xs text-muted-foreground">需接入聚合统计接口</p>
          </CardContent>
        </Card>
      </div>

      {/* 流量趋势概览图表 */}
      <Card className="rounded-xl border-zinc-200/50 dark:border-zinc-800/50">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-lg">近30天流量趋势 (暂无数据)</CardTitle>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="h-8 gap-1">
                <ChevronDown className="h-4 w-4" />
                <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
                  {timeRange === '7d' ? '最近7天' : '最近30天'}
                </span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => setTimeRange('7d')}>最近7天</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setTimeRange('30d')}>最近30天</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </CardHeader>
        <CardContent>
          <div className="h-[300px] flex items-center justify-center text-muted-foreground bg-zinc-50 dark:bg-zinc-900/50 rounded-lg">
             {/* 占位，等待后端提供聚合趋势接口 */}
             <p>等待后端提供 /stats/user/trend 接口</p>
          </div>
        </CardContent>
      </Card>

      {/* 最近链接快捷入口 - 改为多列卡片布局 */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold tracking-tight">快捷入口</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {loading ? (
               Array(4).fill(0).map((_, i) => (
                 <Card key={i} className="rounded-xl border-zinc-200/50 dark:border-zinc-800/50 h-[100px] animate-pulse bg-zinc-100/50 dark:bg-zinc-800/50" />
               ))
            ) : metrics.recentLinks.length === 0 ? (
               <div className="col-span-full py-8 text-center text-muted-foreground text-sm">暂无最近创建的链接</div>
            ) : (
              metrics.recentLinks.map((link) => (
                <Card key={link.shortCode} className="group relative overflow-hidden rounded-xl border-zinc-200/50 transition-all hover:border-zinc-300 dark:border-zinc-800/50 dark:hover:border-zinc-700">
                  <CardContent className="p-4 flex flex-col justify-between h-full gap-2">
                    <div className="space-y-1 overflow-hidden">
                      <div className="flex items-center justify-between gap-2">
                        <Link to={`/links/${link.shortCode}`} className="font-semibold text-sm truncate hover:underline block flex-1" title={link.shortUrl}>
                          {link.shortUrl.replace(/^https?:\/\//, '')}
                        </Link>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-6 w-6 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" 
                          onClick={(e) => {
                            e.preventDefault();
                            handleCopy(link.shortUrl);
                          }}
                        >
                          <Copy className="h-3 w-3" />
                        </Button>
                      </div>
                      <p className="text-xs text-muted-foreground truncate" title={link.originalUrl}>
                        {link.originalUrl}
                      </p>
                    </div>
                    <div className="flex items-center justify-between text-xs text-muted-foreground mt-auto pt-2 border-t border-zinc-100 dark:border-zinc-800">
                      <span className="flex items-center gap-1">
                         <ArrowUpRight className="h-3 w-3" /> {link.clickCount || 0} 点击
                      </span>
                      <span>{link.createdAt ? new Date(link.createdAt).toLocaleDateString() : '-'}</span>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
        </div>
      </div>
    </div>
  );
}
