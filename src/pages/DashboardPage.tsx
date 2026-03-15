import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ArrowUpRight, Calendar, Copy, Link as LinkIcon, MousePointerClick } from 'lucide-react';
import { toast } from 'sonner';

import { StatsRangePicker } from '@/components/StatsRangePicker';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import http from '@/lib/http';
import { DEFAULT_STATS_RANGE, buildStatsRangeParams, normalizeTrendSeries, type NormalizedTrendPoint, type StatsRangeValue } from '@/lib/stats';
import type { ApiResponse, Shortlink, StatsUserOverviewResponse, StatsUserTrendResponse } from '@/types/api';

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) {
    return null;
  }

  return (
    <div className="rounded-md border border-zinc-700 bg-zinc-900 p-2 text-sm text-white shadow-lg">
      <p className="font-bold">{label}</p>
      <p className="text-zinc-300">{`点击量: ${payload[0].value}`}</p>
    </div>
  );
};

export function DashboardPage() {
  const [range, setRange] = useState<StatsRangeValue>(DEFAULT_STATS_RANGE);
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState<StatsUserOverviewResponse>({
    totalLinks: 0,
    totalClicks: 0,
    clicksToday: 0,
    growthRate: 0,
  });
  const [recentLinks, setRecentLinks] = useState<Shortlink[]>([]);
  const [trendData, setTrendData] = useState<NormalizedTrendPoint[]>([]);

  useEffect(() => {
    const fetchDashboardData = async () => {
      setLoading(true);
      try {
        const [overviewRes, trendRes, linksRes] = await Promise.all([
          http.get<ApiResponse<StatsUserOverviewResponse>>('/shortlinks/stats/user/overview'),
          http.get<ApiResponse<StatsUserTrendResponse>>('/shortlinks/stats/user/trend', {
            params: buildStatsRangeParams(range, true),
          }),
          http.get<ApiResponse<{ data: Shortlink[]; pagination: { total: number } }>>('/shortlinks/my?page=1&limit=4&sort_by=created_at_desc'),
        ]);

        if (overviewRes.data.code === 200) {
          setOverview(overviewRes.data.data);
        }

        if (trendRes.data.code === 200) {
          setTrendData(normalizeTrendSeries(trendRes.data.data?.trend ?? []));
        }

        if (linksRes.data.code === 200) {
          setRecentLinks(Array.isArray(linksRes.data.data.data) ? linksRes.data.data.data : []);
        }
      } catch (error) {
        console.error('failed to fetch dashboard data', error);
        toast.error('无法加载概览数据');
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [range]);

  const handleCopy = async (text: string) => {
    await navigator.clipboard.writeText(text);
    toast.success('已复制到剪贴板');
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        <Card className="rounded-xl border-zinc-200/50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">总链接数</CardTitle>
            <LinkIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{loading ? '-' : overview.totalLinks}</div>
            <p className="text-xs text-muted-foreground">当前账号下的有效短链接</p>
          </CardContent>
        </Card>

        <Card className="rounded-xl border-zinc-200/50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">今日点击</CardTitle>
            <ArrowUpRight className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{loading ? '-' : overview.clicksToday}</div>
            <p className="text-xs text-muted-foreground">
              {overview.growthRate
                ? `${overview.growthRate > 0 ? '+' : ''}${(overview.growthRate * 100).toFixed(1)}% 相比昨日`
                : '今日实时点击汇总'}
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-xl border-zinc-200/50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">总点击数</CardTitle>
            <MousePointerClick className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{loading ? '-' : overview.totalClicks}</div>
            <p className="text-xs text-muted-foreground">所有短链接累计点击</p>
          </CardContent>
        </Card>
      </div>

      <Card className="rounded-xl border-zinc-200/50">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="text-lg">全站流量趋势</CardTitle>
          <StatsRangePicker value={range} onChange={setRange} />
        </CardHeader>
        <CardContent>
          <div className="h-[320px]">
            {loading ? (
              <div className="flex h-full items-center justify-center rounded-lg bg-zinc-50 text-muted-foreground">加载趋势数据...</div>
            ) : trendData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="dashboardTrendFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#18181b" stopOpacity={0.7} />
                      <stop offset="95%" stopColor="#18181b" stopOpacity={0.04} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} strokeDasharray="3 3" />
                  <XAxis dataKey="label" stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Area type="monotone" dataKey="value" stroke="#18181b" fill="url(#dashboardTrendFill)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center rounded-lg bg-zinc-50 text-muted-foreground">当前范围内暂无趋势数据</div>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="space-y-4">
        <h2 className="text-lg font-semibold tracking-tight">快捷入口</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {loading && recentLinks.length === 0 ? (
            Array.from({ length: 4 }).map((_, index) => (
              <Card key={index} className="h-[112px] animate-pulse rounded-xl border-zinc-200/50 bg-zinc-100/60" />
            ))
          ) : recentLinks.length === 0 ? (
            <div className="col-span-full rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
              暂无最近创建的链接
            </div>
          ) : (
            recentLinks.map((link) => (
              <Card key={link.shortCode} className="group rounded-xl border-zinc-200/50">
                <CardContent className="flex h-full flex-col justify-between gap-3 p-4">
                  <div className="space-y-1 overflow-hidden">
                    <div className="flex items-center gap-2">
                      <Link to={`/links/${link.shortCode}`} className="truncate text-sm font-semibold hover:underline" title={link.shortUrl}>
                        {link.shortUrl.replace(/^https?:\/\//, '')}
                      </Link>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 shrink-0 opacity-0 transition-opacity group-hover:opacity-100"
                        onClick={() => handleCopy(link.shortUrl)}
                      >
                        <Copy className="h-3 w-3" />
                      </Button>
                    </div>
                    <p className="truncate text-xs text-muted-foreground" title={link.originalUrl}>
                      {link.originalUrl}
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t border-zinc-100 pt-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <ArrowUpRight className="h-3 w-3" />
                      {link.clickCount ?? 0} 点击
                    </span>
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      {link.createdAt || link.created_at ? new Date(link.createdAt || link.created_at || '').toLocaleDateString() : '-'}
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
