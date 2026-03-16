import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ArrowUpRight, Link as LinkIcon, Loader2, MousePointerClick, TrendingUp } from 'lucide-react';
import { toast } from 'sonner';

import { AiInsightLauncher } from '@/components/AiInsightLauncher';
import { StatsRangePicker } from '@/components/StatsRangePicker';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import http from '@/lib/http';
import {
  DEFAULT_STATS_RANGE,
  buildStatsRangeParams,
  getStatsRangeLabel,
  normalizeTrendSeries,
  type NormalizedTrendPoint,
  type StatsRangeValue,
} from '@/lib/stats';
import type {
  ApiResponse,
  DashboardActionsResponse,
  StatsUserOverviewResponse,
  StatsUserTrendResponse,
} from '@/types/api';

const EMPTY_ACTIONS: DashboardActionsResponse = {
  expiringSoon: [],
  risingLinks: [],
  zeroClickLinks: [],
};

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

const getHost = (url: string) => {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
};

const formatDate = (value?: string) => {
  if (!value) {
    return '永久有效';
  }

  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleDateString();
};

const formatGrowthRate = (value: number) => {
  if (!Number.isFinite(value)) {
    return '-';
  }

  return `${value >= 0 ? '+' : ''}${(value * 100).toFixed(0)}%`;
};

const formatDelta = (value: number) => `${value >= 0 ? '+' : ''}${value}`;

interface DashboardActionCardProps {
  title: string;
  description: string;
  loading: boolean;
  error: string | null;
  emptyText: string;
  children: ReactNode;
}

function DashboardActionCard({ title, description, loading, error, emptyText, children }: DashboardActionCardProps) {
  return (
    <Card className="rounded-xl border-zinc-200/50">
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex min-h-[220px] items-center justify-center text-sm text-muted-foreground">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            加载中...
          </div>
        ) : error ? (
          <div className="flex min-h-[220px] items-center justify-center rounded-lg bg-muted/20 px-4 text-center text-sm text-muted-foreground">
            {error}
          </div>
        ) : children ? (
          children
        ) : (
          <div className="flex min-h-[220px] items-center justify-center rounded-lg bg-muted/20 px-4 text-center text-sm text-muted-foreground">
            {emptyText}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function DashboardPage() {
  const [range, setRange] = useState<StatsRangeValue>(DEFAULT_STATS_RANGE);
  const [loading, setLoading] = useState(true);
  const [actionsLoading, setActionsLoading] = useState(true);
  const [actionsError, setActionsError] = useState<string | null>(null);
  const [overview, setOverview] = useState<StatsUserOverviewResponse>({
    totalLinks: 0,
    totalClicks: 0,
    clicksToday: 0,
    growthRate: 0,
  });
  const [trendData, setTrendData] = useState<NormalizedTrendPoint[]>([]);
  const [actions, setActions] = useState<DashboardActionsResponse>(EMPTY_ACTIONS);

  const rangeLabel = getStatsRangeLabel(range);

  const insightModules = [
    {
      id: 'overview',
      label: '概览',
      data: {
        totalLinks: overview.totalLinks,
        totalClicks: overview.totalClicks,
        clicksToday: overview.clicksToday,
        growthRate: overview.growthRate ?? 0,
      },
    },
    {
      id: 'trend',
      label: '趋势',
      data: {
        points: trendData.slice(-14).map((point) => ({
          time: point.label,
          clicks: point.value,
        })),
      },
    },
    {
      id: 'actions',
      label: '运营动作',
      data: {
        expiringSoon: actions.expiringSoon.slice(0, 5).map((item) => ({
          shortCode: item.shortCode,
          remainingDays: item.remainingDays,
          clickCount: item.clickCount,
        })),
        risingLinks: actions.risingLinks.slice(0, 5).map((item) => ({
          shortCode: item.shortCode,
          currentClicks: item.currentClicks,
          previousClicks: item.previousClicks,
          deltaClicks: item.deltaClicks,
          growthRate: item.growthRate,
        })),
        zeroClickLinks: actions.zeroClickLinks.slice(0, 5).map((item) => ({
          shortCode: item.shortCode,
          ageDays: item.ageDays,
          createdAt: item.createdAt,
        })),
      },
    },
  ];

  useEffect(() => {
    const fetchDashboardData = async () => {
      setLoading(true);
      setActionsLoading(true);
      setActionsError(null);

      const [overviewRes, trendRes, actionsRes] = await Promise.allSettled([
        http.get<ApiResponse<StatsUserOverviewResponse>>('/shortlinks/stats/user/overview'),
        http.get<ApiResponse<StatsUserTrendResponse>>('/shortlinks/stats/user/trend', {
          params: buildStatsRangeParams(range, true),
        }),
        http.get<ApiResponse<DashboardActionsResponse>>('/shortlinks/stats/user/dashboard-actions', {
          params: buildStatsRangeParams(range),
        }),
      ]);

      if (overviewRes.status === 'fulfilled' && overviewRes.value.data.code === 200) {
        setOverview(overviewRes.value.data.data);
      } else {
        setOverview({ totalLinks: 0, totalClicks: 0, clicksToday: 0, growthRate: 0 });
      }

      if (trendRes.status === 'fulfilled' && trendRes.value.data.code === 200) {
        setTrendData(normalizeTrendSeries(trendRes.value.data.data?.trend ?? []));
      } else {
        setTrendData([]);
      }

      if (actionsRes.status === 'fulfilled' && actionsRes.value.data.code === 200) {
        setActions(actionsRes.value.data.data ?? EMPTY_ACTIONS);
        setActionsError(null);
      } else {
        setActions(EMPTY_ACTIONS);
        setActionsError('运营数据暂时不可用');
      }

      if (overviewRes.status === 'rejected' && trendRes.status === 'rejected' && actionsRes.status === 'rejected') {
        toast.error('无法加载概览数据');
      }

      setLoading(false);
      setActionsLoading(false);
    };

    fetchDashboardData();
  }, [range]);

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
          <div>
            <CardTitle className="text-lg">核心流量趋势</CardTitle>
            <CardDescription>{rangeLabel}</CardDescription>
          </div>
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
                  <Area type="monotone" dataKey="value" stroke="#18181b" fill="url(#dashboardTrendFill)" strokeWidth={2} name="点击量" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center rounded-lg bg-zinc-50 text-muted-foreground">当前范围内暂无趋势数据</div>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">运营提醒</h2>
          <p className="text-sm text-muted-foreground">概览页只保留总览与动作信息，优先展示今天需要关注和处理的链接。</p>
        </div>
        <div className="grid gap-4 xl:grid-cols-3">
          <DashboardActionCard
            title="即将过期链接"
            description="固定查看未来 7 天内到期的有效短链接"
            loading={actionsLoading}
            error={actionsError}
            emptyText="未来 7 天内没有即将过期的链接"
          >
            {actions.expiringSoon.length > 0 ? (
              <div className="space-y-3">
                {actions.expiringSoon.map((item) => (
                  <Link
                    key={item.shortCode}
                    to={`/links/${item.shortCode}`}
                    className="flex items-start justify-between rounded-lg border border-transparent bg-muted/20 px-3 py-3 transition hover:border-zinc-200 hover:bg-muted/40"
                  >
                    <div className="min-w-0 space-y-1">
                      <p className="truncate text-sm font-semibold">{item.shortCode}</p>
                      <p className="truncate text-xs text-muted-foreground">{getHost(item.originalUrl)}</p>
                      <p className="text-xs text-muted-foreground">到期时间：{formatDate(item.expireAt)}</p>
                    </div>
                    <div className="text-right text-xs text-muted-foreground">
                      <p className="font-semibold text-foreground">{item.remainingDays <= 0 ? '今天到期' : `${item.remainingDays} 天后`}</p>
                      <p>{item.clickCount} 点击</p>
                    </div>
                  </Link>
                ))}
              </div>
            ) : null}
          </DashboardActionCard>

          <DashboardActionCard
            title="增长最快链接"
            description={`${rangeLabel} 对比上一等长窗口`}
            loading={actionsLoading}
            error={actionsError}
            emptyText="当前时间范围内没有可识别的增长链接"
          >
            {actions.risingLinks.length > 0 ? (
              <div className="space-y-3">
                {actions.risingLinks.map((item) => (
                  <Link
                    key={item.shortCode}
                    to={`/links/${item.shortCode}`}
                    className="rounded-lg border border-transparent bg-muted/20 px-3 py-3 transition hover:border-zinc-200 hover:bg-muted/40"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <p className="truncate text-sm font-semibold">{item.shortCode}</p>
                        <p className="truncate text-xs text-muted-foreground">{getHost(item.originalUrl)}</p>
                      </div>
                      <div className="flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-700">
                        <TrendingUp className="h-3 w-3" />
                        {formatGrowthRate(item.growthRate)}
                      </div>
                    </div>
                    <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                      <div>
                        <p className="text-muted-foreground">本期</p>
                        <p className="font-semibold">{item.currentClicks}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">上期</p>
                        <p className="font-semibold">{item.previousClicks}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">增量</p>
                        <p className="font-semibold">{formatDelta(item.deltaClicks)}</p>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            ) : null}
          </DashboardActionCard>

          <DashboardActionCard
            title="零点击链接"
            description="优先暴露创建较久但一直没有流量的活跃短链接"
            loading={actionsLoading}
            error={actionsError}
            emptyText="当前没有长期零点击的活跃链接"
          >
            {actions.zeroClickLinks.length > 0 ? (
              <div className="space-y-3">
                {actions.zeroClickLinks.map((item) => (
                  <Link
                    key={item.shortCode}
                    to={`/links/${item.shortCode}`}
                    className="flex items-start justify-between rounded-lg border border-transparent bg-muted/20 px-3 py-3 transition hover:border-zinc-200 hover:bg-muted/40"
                  >
                    <div className="min-w-0 space-y-1">
                      <p className="truncate text-sm font-semibold">{item.shortCode}</p>
                      <p className="truncate text-xs text-muted-foreground">{getHost(item.originalUrl)}</p>
                      <p className="text-xs text-muted-foreground">创建于 {formatDate(item.createdAt)}</p>
                    </div>
                    <div className="text-right text-xs text-muted-foreground">
                      <p className="font-semibold text-foreground">{item.ageDays} 天</p>
                      <p>仍无点击</p>
                    </div>
                  </Link>
                ))}
              </div>
            ) : null}
          </DashboardActionCard>
        </div>
      </div>

      <AiInsightLauncher title="Dashboard" rangeLabel={rangeLabel} modules={insightModules} />
    </div>
  );
}
