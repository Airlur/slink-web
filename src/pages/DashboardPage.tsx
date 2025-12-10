// src/pages/DashboardPage.tsx
import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { ChevronDown, ArrowUpRight, ArrowDownRight, Copy } from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { Link } from 'react-router-dom';
import { Separator } from '@/components/ui/separator';

// 指标卡片和图表的模拟数据
const metricData = [
  { title: '今日点击', value: '1,234', change: '+15%', type: 'increase' },
  { title: '总链接数', value: '567', change: '+2%', type: 'increase' },
  { title: '总点击数', value: '123,456', change: '-5%', type: 'decrease' },
  { title: '昨日新增', value: '89', change: '+10%', type: 'increase' },
];

const sparklineData = [
  { name: 'Jan', uv: 4000 }, { name: 'Feb', uv: 3000 }, { name: 'Mar', uv: 2000 },
  { name: 'Apr', uv: 2780 }, { name: 'May', uv: 1890 }, { name: 'Jun', uv: 2390 },
  { name: 'Jul', uv: 3490 },
];

const trendData = [
  { name: '1日', visits: 4000 }, { name: '2日', visits: 3000 }, { name: '3日', visits: 2000 },
  { name: '4日', visits: 2780 }, { name: '5日', visits: 1890 }, { name: '6日', visits: 2390 },
  { name: '7日', visits: 3490 }, { name: '8日', visits: 4200 }, { name: '9日', visits: 3800 },
  { name: '10日', visits: 3000 }, { name: '11日', visits: 2500 }, { name: '12日', visits: 3100 },
  { name: '13日', visits: 3900 }, { name: '14日', visits: 4500 }, { name: '15日', visits: 3700 },
  { name: '16日', visits: 2900 }, { name: '17日', visits: 3300 }, { name: '18日', visits: 4000 },
  { name: '19日', visits: 3500 }, { name: '20日', visits: 2800 }, { name: '21日', visits: 3200 },
  { name: '22日', visits: 3800 }, { name: '23日', visits: 4100 }, { name: '24日', visits: 3600 },
  { name: '25日', visits: 3000 }, { name: '26日', visits: 2700 }, { name: '27日', visits: 3100 },
  { name: '28日', visits: 3500 }, { name: '29日', visits: 3900 }, { name: '30日', visits: 4200 },
];

const recentLinks = [
  { id: '1', title: '我的博客 - 最新文章', shortCode: 'myblog', shortUrl: 'slink.me/myblog' },
  { id: '2', title: '公司官网活动页面', shortCode: 'company-promo', shortUrl: 'slink.me/company-promo' },
  { id: '3', title: '产品发布会直播', shortCode: 'live-event', shortUrl: 'slink.me/live-event' },
  { id: '4', title: '内部培训资料', shortCode: 'training-doc', shortUrl: 'slink.me/training-doc' },
  { id: '5', title: 'Github项目仓库', shortCode: 'gh-repo', shortUrl: 'slink.me/gh-repo' },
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


export function DashboardPage() {
  const [timeRange, setTimeRange] = useState('30d');

  return (
    <div className="space-y-6">
      {/* 指标卡片 */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        {metricData.map((metric, index) => (
          <Card key={index} className="rounded-xl border-zinc-200/50 dark:border-zinc-800/50">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{metric.title}</CardTitle>
              {metric.type === 'increase' ? (
                <ArrowUpRight className="h-4 w-4 text-green-500" />
              ) : (
                <ArrowDownRight className="h-4 w-4 text-destructive" />
              )}
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{metric.value}</div>
              <p className={`text-xs ${metric.type === 'increase' ? 'text-green-500' : 'text-destructive'}`}>
                {metric.change}
              </p>
              {/* 迷你趋势图 */}
              <div className="h-[50px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={sparklineData} margin={{ top: 5, right: 0, left: 0, bottom: 5 }}>
                    <Line type="monotone" dataKey="uv" stroke="#8884d8" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* 流量趋势概览图表 */}
      <Card className="rounded-xl border-zinc-200/50 dark:border-zinc-800/50">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-lg">近30天流量趋势</CardTitle>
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
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorVisits" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8884d8" stopOpacity={0.8} />
                    <stop offset="95%" stopColor="#8884d8" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="name" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                <CartesianGrid vertical={false} strokeDasharray="3 3" /> {/* 仅显示水平网格线 */}
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="visits" stroke="#8884d8" fillOpacity={1} fill="url(#colorVisits)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* 最近链接快捷入口 */}
      <Card className="rounded-xl border-zinc-200/50 dark:border-zinc-800/50">
        <CardHeader>
          <CardTitle className="text-lg">快捷入口 - 最近创建</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {recentLinks.map((link, index) => (
              <div key={link.id} className="flex items-center justify-between">
                <div>
                  <p className="font-medium">{link.title}</p>
                  <Link to={`/links/${link.shortCode}`} className="text-sm text-muted-foreground hover:underline">
                    {link.shortUrl}
                  </Link>
                </div>
                <Button variant="ghost" size="icon" onClick={() => navigator.clipboard.writeText(link.shortUrl)}>
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}