// src/pages/DashboardPage.tsx
import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { ChevronDown, ArrowUpRight, Copy, MousePointerClick, Link as LinkIcon, Calendar } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import http from '@/lib/http';
import type { ApiResponse, Shortlink, StatsUserOverviewResponse, StatsUserTrendResponse, TrendDataPoint } from '@/types/api';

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
  
  // 状态数据
  const [overview, setOverview] = useState<StatsUserOverviewResponse>({
    totalLinks: 0,
    totalClicks: 0,
    clicksToday: 0,
    growthRate: 0,
  });
  const [recentLinks, setRecentLinks] = useState<Shortlink[]>([]);
  const [trendData, setTrendData] = useState<TrendDataPoint[]>([]);

  // 获取仪表盘数据
  useEffect(() => {
    const fetchDashboardData = async () => {
      setLoading(true);
      try {
        // 并行发起请求
        const [overviewRes, trendRes, linksRes] = await Promise.allSettled([
          http.get<ApiResponse<StatsUserOverviewResponse>>('/shortlinks/stats/user/overview'),
          http.get<ApiResponse<StatsUserTrendResponse>>(`/shortlinks/stats/user/trend?granularity=day&range=${timeRange}`),
          http.get<ApiResponse<{ data: Shortlink[], pagination: { total: number } }>>('/shortlinks/my?page=1&limit=4&sort_by=created_at_desc')
        ]);

        // 1. 处理概览数据
        if (overviewRes.status === 'fulfilled' && overviewRes.value.data.code === 200) {
          setOverview(overviewRes.value.data.data);
        }

        // 2. 处理趋势数据
        if (trendRes.status === 'fulfilled' && trendRes.value.data.code === 200) {
          const rawTrend = trendRes.value.data.data?.trend || [];
          // 统一映射字段，适配后端可能的返回
          const formattedTrend = rawTrend.map((item: any) => ({
             time: item.date || item.time,
             value: item.clicks || item.count || item.value || 0
          }));
          setTrendData(formattedTrend);
        }

        // 3. 处理最近链接
        if (linksRes.status === 'fulfilled' && linksRes.value.data.code === 200) {
          const responseData = linksRes.value.data.data;
          setRecentLinks(Array.isArray(responseData.data) ? responseData.data : []);
          // 如果 overview 接口失败，可以兜底使用列表的分页总数（可选）
          if (overviewRes.status === 'rejected') {
             setOverview(prev => ({ ...prev, totalLinks: responseData.pagination?.total || 0 }));
          }
        }
        
      } catch (error) {
        console.error('获取仪表盘数据异常:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [timeRange]); // 当时间范围变化时重新获取趋势

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success('已复制到剪贴板！');
  };

  return (
    <div className="space-y-6">
      {/* 指标卡片区域 */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="rounded-xl border-zinc-200/50 dark:border-zinc-800/50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">总链接数</CardTitle>
            <LinkIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{loading ? '-' : overview.totalLinks}</div>
            <p className="text-xs text-muted-foreground">当前生效的链接</p>
          </CardContent>
        </Card>
        
        <Card className="rounded-xl border-zinc-200/50 dark:border-zinc-800/50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">今日点击</CardTitle>
            <ArrowUpRight className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{loading ? '-' : overview.clicksToday}</div>
             {overview.growthRate !== undefined && overview.growthRate !== 0 && (
               <p className={`text-xs ${overview.growthRate > 0 ? 'text-green-600' : 'text-red-600'}`}>
                 {overview.growthRate > 0 ? '+' : ''}{overview.growthRate}% 较昨日
               </p>
             )}
          </CardContent>
        </Card>

        <Card className="rounded-xl border-zinc-200/50 dark:border-zinc-800/50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">总点击数</CardTitle>
            <MousePointerClick className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
             <div className="text-2xl font-bold">{loading ? '-' : overview.totalClicks}</div>
             <p className="text-xs text-muted-foreground">所有链接累计点击</p>
          </CardContent>
        </Card>
      </div>

      {/* 流量趋势概览图表 */}
      <Card className="rounded-xl border-zinc-200/50 dark:border-zinc-800/50">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-lg">全站流量趋势</CardTitle>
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
          <div className="h-[300px]">
             {loading ? (
                <div className="h-full flex items-center justify-center text-muted-foreground bg-zinc-50 dark:bg-zinc-900/50 rounded-lg animate-pulse">
                  加载趋势数据...
                </div>
             ) : trendData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trendData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorVisits" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#18181b" stopOpacity={0.8} />
                        <stop offset="95%" stopColor="#18181b" stopOpacity={0} />
                      </linearGradient>
                      {/* Dark mode gradient */}
                      <linearGradient id="colorVisitsDark" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#e4e4e7" stopOpacity={0.8} />
                        <stop offset="95%" stopColor="#e4e4e7" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <XAxis 
                       dataKey="time" 
                       stroke="#888888" 
                       fontSize={12} 
                       tickLine={false} 
                       axisLine={false}
                       tickFormatter={(value) => {
                         // 简单处理日期显示，截取 MM-DD
                         if (!value) return '';
                         const date = new Date(value);
                         return isNaN(date.getTime()) ? value : `${date.getMonth()+1}-${date.getDate()}`;
                       }} 
                    />
                    <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                    <CartesianGrid vertical={false} strokeDasharray="3 3" />
                    <Tooltip content={<CustomTooltip />} />
                    <Area 
                      type="monotone" 
                      dataKey="value" 
                      name="点击量"
                      stroke="currentColor" 
                      className="text-zinc-900 dark:text-zinc-100"
                      fillOpacity={1} 
                      fill="url(#colorVisits)" // 这里简单处理，实际应根据 ThemeContext 切换 ID
                    />
                  </AreaChart>
                </ResponsiveContainer>
             ) : (
                <div className="h-full flex items-center justify-center text-muted-foreground bg-zinc-50 dark:bg-zinc-900/50 rounded-lg">
                   暂无趋势数据
                </div>
             )}
          </div>
        </CardContent>
      </Card>

      {/* 最近链接快捷入口 */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold tracking-tight">快捷入口</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {loading && recentLinks.length === 0 ? (
               Array(4).fill(0).map((_, i) => (
                 <Card key={i} className="rounded-xl border-zinc-200/50 dark:border-zinc-800/50 h-[100px] animate-pulse bg-zinc-100/50 dark:bg-zinc-800/50" />
               ))
            ) : recentLinks.length === 0 ? (
               <div className="col-span-full py-8 text-center text-muted-foreground text-sm">暂无最近创建的链接</div>
            ) : (
              recentLinks.map((link) => (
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
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {link.createdAt || link.created_at ? new Date(link.createdAt || link.created_at!).toLocaleDateString() : '-'}
                      </span>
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
