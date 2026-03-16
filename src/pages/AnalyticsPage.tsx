import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, Globe, Globe2, Link2, Loader2, Monitor, MousePointerClick, TrendingUp } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import { AiInsightLauncher } from '@/components/AiInsightLauncher';
import { SourceIdentity, getSourceDisplay } from '@/components/SourceIdentity';
import { StatsGeoMap, hasRenderableMapPoint } from '@/components/StatsGeoMap';
import { StatsRangePicker } from '@/components/StatsRangePicker';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import http from '@/lib/http';
import {
  DEFAULT_STATS_RANGE,
  buildStatsRangeParams,
  formatTrendAxisLabel,
  getStatsRangeLabel,
  normalizeTrendSeries,
  sumTrendSeries,
  type NormalizedTrendPoint,
  type StatsRangeValue,
} from '@/lib/stats';
import type {
  ApiResponse,
  DeviceDimension,
  MapStatsResponse,
  SourceTrendResponse,
  StatsDeviceResponse,
  StatsGeoResponse,
  StatsSourcesResponse,
  StatsTopLinksResponse,
  StatsUserOverviewResponse,
  StatsUserTrendResponse,
  TagPerformanceResponse,
} from '@/types/api';

const COLORS = ['#111827', '#2563eb', '#0f766e', '#d97706', '#dc2626', '#7c3aed'];
const TAG_COLORS = ['#111827', '#2563eb', '#0f766e', '#d97706', '#dc2626', '#94a3b8'];

type ChartDatum = {
  name: string;
  value: number;
  [key: string]: string | number;
};

type GeoView = 'list' | 'china' | 'world';

type SourceTrendChartRow = {
  key: string;
  label: string;
  [key: string]: string | number;
};

type SourceTrendLine = {
  dataKey: string;
  label: string;
  source: string;
  color: string;
};

const ChartTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) {
    return null;
  }

  return (
    <div className="rounded-md border border-zinc-700 bg-zinc-900 p-2 text-sm text-white shadow-lg">
      <p className="font-bold">{label}</p>
      {payload.map((entry: any) => (
        <p key={entry.dataKey} className="text-zinc-300">{`${entry.name}: ${entry.value}`}</p>
      ))}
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

export function AnalyticsPage() {
  const [range, setRange] = useState<StatsRangeValue>(DEFAULT_STATS_RANGE);
  const [geoView, setGeoView] = useState<GeoView>('list');
  const [deviceDimension, setDeviceDimension] = useState<DeviceDimension>('device_type');
  const [loading, setLoading] = useState(true);
  const [deviceLoading, setDeviceLoading] = useState(true);
  const [overview, setOverview] = useState<StatsUserOverviewResponse | null>(null);
  const [trendData, setTrendData] = useState<NormalizedTrendPoint[]>([]);
  const [regionData, setRegionData] = useState<StatsGeoResponse>([]);
  const [cityData, setCityData] = useState<StatsGeoResponse>([]);
  const [sourceData, setSourceData] = useState<StatsSourcesResponse>([]);
  const [deviceData, setDeviceData] = useState<StatsDeviceResponse>([]);
  const [topLinks, setTopLinks] = useState<StatsTopLinksResponse>([]);
  const [chinaMapData, setChinaMapData] = useState<MapStatsResponse['points']>([]);
  const [worldMapData, setWorldMapData] = useState<MapStatsResponse['points']>([]);
  const [sourceTrend, setSourceTrend] = useState<SourceTrendResponse | null>(null);
  const [tagPerformance, setTagPerformance] = useState<TagPerformanceResponse>([]);
  const [selectedProvince, setSelectedProvince] = useState('');
  const [cityScope, setCityScope] = useState<'province' | 'global'>('province');
  const rangeLabel = getStatsRangeLabel(range);

  useEffect(() => {
    const fetchAnalytics = async () => {
      setLoading(true);

      const [
        overviewRes,
        trendRes,
        regionRes,
        sourceRes,
        topLinksRes,
        chinaMapRes,
        worldMapRes,
        sourceTrendRes,
        tagPerformanceRes,
      ] = await Promise.allSettled([
        http.get<ApiResponse<StatsUserOverviewResponse>>('/shortlinks/stats/user/overview'),
        http.get<ApiResponse<StatsUserTrendResponse>>('/shortlinks/stats/user/trend', {
          params: buildStatsRangeParams(range, true),
        }),
        http.get<ApiResponse<StatsGeoResponse>>('/shortlinks/stats/user/regions', {
          params: buildStatsRangeParams(range),
        }),
        http.get<ApiResponse<StatsSourcesResponse>>('/shortlinks/stats/user/sources', {
          params: buildStatsRangeParams(range),
        }),
        http.get<ApiResponse<StatsTopLinksResponse>>('/shortlinks/stats/user/top-links', {
          params: {
            ...buildStatsRangeParams(range),
            limit: 5,
          },
        }),
        http.get<ApiResponse<MapStatsResponse>>('/shortlinks/stats/user/map', {
          params: {
            ...buildStatsRangeParams(range),
            scope: 'china',
          },
        }),
        http.get<ApiResponse<MapStatsResponse>>('/shortlinks/stats/user/map', {
          params: {
            ...buildStatsRangeParams(range),
            scope: 'world',
          },
        }),
        http.get<ApiResponse<SourceTrendResponse>>('/shortlinks/stats/user/source-trend', {
          params: {
            ...buildStatsRangeParams(range, true),
            limit: 5,
          },
        }),
        http.get<ApiResponse<TagPerformanceResponse>>('/shortlinks/stats/user/tag-performance', {
          params: {
            ...buildStatsRangeParams(range),
            limit: 8,
          },
        }),
      ]);

      setOverview(overviewRes.status === 'fulfilled' && overviewRes.value.data.code === 200 ? overviewRes.value.data.data : null);
      setTrendData(
        trendRes.status === 'fulfilled' && trendRes.value.data.code === 200
          ? normalizeTrendSeries(trendRes.value.data.data?.trend ?? [])
          : []
      );

      if (regionRes.status === 'fulfilled' && regionRes.value.data.code === 200) {
        const provinces = regionRes.value.data.data ?? [];
        setRegionData(provinces);
        setSelectedProvince((current) =>
          current && provinces.some((item) => item.name === current) ? current : (provinces[0]?.name ?? '')
        );
      } else {
        setRegionData([]);
        setSelectedProvince('');
      }

      setSourceData(sourceRes.status === 'fulfilled' && sourceRes.value.data.code === 200 ? (sourceRes.value.data.data ?? []) : []);
      setTopLinks(topLinksRes.status === 'fulfilled' && topLinksRes.value.data.code === 200 ? (topLinksRes.value.data.data ?? []) : []);
      setChinaMapData(chinaMapRes.status === 'fulfilled' && chinaMapRes.value.data.code === 200 ? (chinaMapRes.value.data.data?.points ?? []) : []);
      setWorldMapData(worldMapRes.status === 'fulfilled' && worldMapRes.value.data.code === 200 ? (worldMapRes.value.data.data?.points ?? []) : []);
      setSourceTrend(
        sourceTrendRes.status === 'fulfilled' && sourceTrendRes.value.data.code === 200 ? (sourceTrendRes.value.data.data ?? null) : null
      );
      setTagPerformance(
        tagPerformanceRes.status === 'fulfilled' && tagPerformanceRes.value.data.code === 200 ? (tagPerformanceRes.value.data.data ?? []) : []
      );

      setLoading(false);
    };

    fetchAnalytics();
  }, [range]);

  useEffect(() => {
    const fetchDevices = async () => {
      setDeviceLoading(true);
      try {
        const response = await http.get<ApiResponse<StatsDeviceResponse>>('/shortlinks/stats/user/devices', {
          params: {
            ...buildStatsRangeParams(range),
            dimension: deviceDimension,
          },
        });

        setDeviceData(response.data.code === 200 ? (response.data.data ?? []) : []);
      } catch (error) {
        console.warn('failed to fetch user devices', error);
        setDeviceData([]);
      } finally {
        setDeviceLoading(false);
      }
    };

    fetchDevices();
  }, [deviceDimension, range]);

  useEffect(() => {
    if (!selectedProvince) {
      setCityData([]);
      setCityScope('province');
      return;
    }

    const fetchCities = async () => {
      try {
        const response = await http.get<ApiResponse<StatsGeoResponse>>('/shortlinks/stats/user/cities', {
          params: {
            ...buildStatsRangeParams(range),
            province: selectedProvince,
          },
        });

        const provinceCities = response.data.code === 200 ? (response.data.data ?? []) : [];
        if (provinceCities.length > 0) {
          setCityData(provinceCities);
          setCityScope('province');
          return;
        }

        const fallbackResponse = await http.get<ApiResponse<StatsGeoResponse>>('/shortlinks/stats/user/cities', {
          params: buildStatsRangeParams(range),
        });

        if (fallbackResponse.data.code === 200) {
          setCityData(fallbackResponse.data.data ?? []);
          setCityScope('global');
          return;
        }

        setCityData([]);
        setCityScope('province');
      } catch (error) {
        console.warn('failed to fetch user cities', error);
        setCityData([]);
        setCityScope('province');
      }
    };

    fetchCities();
  }, [range, selectedProvince]);

  const rangeClicks = useMemo(() => sumTrendSeries(trendData), [trendData]);
  const totalDeviceVisits = useMemo(() => deviceData.reduce((sum, item) => sum + item.value, 0), [deviceData]);
  const deviceChartData = useMemo<ChartDatum[]>(() => deviceData.map((item) => ({ name: item.name, value: item.value })), [deviceData]);
  const deviceBreakdown = useMemo(
    () =>
      deviceChartData.slice(0, 5).map((item) => ({
        ...item,
        percent: totalDeviceVisits > 0 ? Math.round((Number(item.value) / totalDeviceVisits) * 100) : 0,
      })),
    [deviceChartData, totalDeviceVisits]
  );
  const citySectionTitle = cityScope === 'province' && selectedProvince ? `${selectedProvince} 城市分布` : '全局热门城市';
  const cityEmptyText =
    cityScope === 'province' && selectedProvince ? '当前省份暂无城市明细' : '当前范围内暂无可展示的城市数据';
  const cityHintText =
    cityScope === 'global' && selectedProvince ? `${selectedProvince} 暂无城市明细，已回退显示当前范围的全局热门城市` : null;

  const sourceTrendSeries = useMemo<SourceTrendLine[]>(() => {
    return (sourceTrend?.series ?? []).map((series, index) => ({
      dataKey: `series_${index}`,
      label: getSourceDisplay(series.source).label,
      source: series.source,
      color: COLORS[index % COLORS.length],
    }));
  }, [sourceTrend]);

  const sourceTrendRows = useMemo<SourceTrendChartRow[]>(() => {
    if (!sourceTrend) {
      return [];
    }

    const rowMap = new Map<string, SourceTrendChartRow>();
    sourceTrend.series.forEach((series, index) => {
      const dataKey = `series_${index}`;
      series.points.forEach((point) => {
        const existing = rowMap.get(point.time) ?? {
          key: point.time,
          label: formatTrendAxisLabel(point.time),
        };
        existing[dataKey] = point.count;
        rowMap.set(point.time, existing);
      });
    });

    return Array.from(rowMap.values()).sort((a, b) => {
      const aTime = new Date(a.key).getTime();
      const bTime = new Date(b.key).getTime();
      return aTime - bTime;
    });
  }, [sourceTrend]);

  const tagChartData = useMemo(
    () =>
      tagPerformance.map((item) => ({
        name: item.tag || '未分类',
        clicks: item.clicks,
        avg: Number(item.avgClicksPerLink.toFixed(1)),
        linkCount: item.linkCount,
      })),
    [tagPerformance]
  );
  const chinaFallbackData = useMemo(
    () =>
      regionData
        .filter((item) => hasRenderableMapPoint('china', item.name))
        .map((item) => ({
          name: item.name,
          value: item.value,
        })),
    [regionData]
  );
  const hasRenderableChinaMapData = useMemo(
    () => chinaMapData.some((item) => hasRenderableMapPoint('china', item.name)),
    [chinaMapData]
  );
  const effectiveChinaMapData = hasRenderableChinaMapData ? chinaMapData : chinaFallbackData;
  const isChinaMapFallbackActive = !hasRenderableChinaMapData && chinaFallbackData.length > 0;
  const tagBreakdown = useMemo(
    () =>
      tagPerformance.slice(0, 5).map((item, index) => ({
        ...item,
        color: TAG_COLORS[index % TAG_COLORS.length],
      })),
    [tagPerformance]
  );

  const insightModules = useMemo(
    () => [
      {
        id: 'overview',
        label: '概览',
        data: {
          rangeClicks,
          clicksToday: overview?.clicksToday ?? 0,
          totalLinks: overview?.totalLinks ?? 0,
          totalClicks: overview?.totalClicks ?? 0,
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
        id: 'geo',
        label: '地域分布',
        data: {
          selectedProvince,
          scope: cityScope,
          provinces: regionData.slice(0, 8).map((item) => ({ name: item.name, value: item.value })),
          cities: cityData.slice(0, 6).map((item) => ({ name: item.name, value: item.value })),
        },
      },
      {
        id: 'sources',
        label: '来源分布',
        data: sourceData.slice(0, 8).map((item) => ({ name: item.name, value: item.value })),
      },
      {
        id: 'sourceTrend',
        label: '来源趋势',
        data: {
          granularity: sourceTrend?.granularity ?? '',
          series: (sourceTrend?.series ?? []).slice(0, 5).map((series) => ({
            source: getSourceDisplay(series.source).label,
            rawSource: series.source,
            points: series.points.slice(-7).map((point) => ({
              time: point.time,
              count: point.count,
            })),
          })),
        },
      },
      {
        id: 'topLinks',
        label: 'Top 链接',
        data: topLinks.slice(0, 5).map((item) => ({
          shortCode: item.shortCode,
          originalUrl: item.originalUrl,
          clickCount: item.clickCount,
        })),
      },
      {
        id: 'tags',
        label: '标签分析',
        data: tagPerformance.slice(0, 8).map((item) => ({
          tag: item.tag || '未分类',
          clicks: item.clicks,
          linkCount: item.linkCount,
          avgClicksPerLink: Number(item.avgClicksPerLink.toFixed(1)),
        })),
      },
      {
        id: 'devices',
        label: '环境分布',
        data: {
          dimension: deviceDimension,
          totalVisits: totalDeviceVisits,
          items: deviceData.slice(0, 8).map((item) => ({ name: item.name, value: item.value })),
        },
      },
    ],
    [
      cityData,
      cityScope,
      deviceData,
      deviceDimension,
      overview,
      rangeClicks,
      regionData,
      selectedProvince,
      sourceData,
      sourceTrend,
      tagPerformance,
      topLinks,
      totalDeviceVisits,
      trendData,
    ]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-lg font-medium">数据统计</h3>
          <p className="text-sm text-muted-foreground">查看所有短链接的聚合分析、地域地图、来源趋势与标签表现。</p>
        </div>
        <StatsRangePicker value={range} onChange={setRange} />
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card className="rounded-xl border-zinc-200/50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">范围内点击</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{loading ? '-' : rangeClicks}</div>
            <p className="text-xs text-muted-foreground">{getStatsRangeLabel(range)}</p>
          </CardContent>
        </Card>

        <Card className="rounded-xl border-zinc-200/50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">今日点击</CardTitle>
            <MousePointerClick className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{loading ? '-' : overview?.clicksToday ?? 0}</div>
            <p className="text-xs text-muted-foreground">当前账号下所有短链接的今日点击汇总</p>
          </CardContent>
        </Card>

        <Card className="rounded-xl border-zinc-200/50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">总链接数</CardTitle>
            <Link2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{loading ? '-' : overview?.totalLinks ?? 0}</div>
            <p className="text-xs text-muted-foreground">当前账号下的短链接数量</p>
          </CardContent>
        </Card>

        <Card className="rounded-xl border-zinc-200/50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">总点击数</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{loading ? '-' : overview?.totalClicks ?? 0}</div>
            <p className="text-xs text-muted-foreground">历史累计点击</p>
          </CardContent>
        </Card>
      </div>

      <Card className="rounded-xl border-zinc-200/50">
        <CardHeader>
          <CardTitle>聚合流量趋势</CardTitle>
          <CardDescription>{getStatsRangeLabel(range)}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-[320px]">
            {loading ? (
              <div className="flex h-full items-center justify-center rounded-lg bg-zinc-50 text-muted-foreground">
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                加载趋势数据...
              </div>
            ) : trendData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="analyticsTrendFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563eb" stopOpacity={0.7} />
                      <stop offset="95%" stopColor="#2563eb" stopOpacity={0.06} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} strokeDasharray="3 3" />
                  <XAxis dataKey="label" stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip content={<ChartTooltip />} />
                  <Area type="monotone" dataKey="value" stroke="#2563eb" strokeWidth={2} fill="url(#analyticsTrendFill)" name="点击量" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center rounded-lg bg-zinc-50 text-muted-foreground">当前范围内暂无趋势数据</div>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.18fr)_minmax(360px,0.92fr)] xl:items-start">
        <div className="space-y-6">
          <Card className="rounded-xl border-zinc-200/50">
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <CardTitle>地域分布</CardTitle>
                <CardDescription>{geoView === 'list' ? `${getStatsRangeLabel(range)} 省份与城市` : `${getStatsRangeLabel(range)} 地图视图`}</CardDescription>
              </div>
              <Tabs value={geoView} onValueChange={(value) => setGeoView(value as GeoView)} className="w-full sm:w-[240px]">
                <TabsList className="grid h-8 w-full grid-cols-3">
                  <TabsTrigger value="list" className="text-xs">列表</TabsTrigger>
                  <TabsTrigger value="china" className="text-xs">中国地图</TabsTrigger>
                  <TabsTrigger value="world" className="text-xs">世界地图</TabsTrigger>
                </TabsList>
              </Tabs>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex h-[320px] items-center justify-center rounded-md bg-muted/20 text-sm text-muted-foreground">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  加载地域数据...
                </div>
              ) : geoView === 'list' ? (
                regionData.length > 0 ? (
                  <div className="space-y-4">
                    <div className="space-y-2">
                      {regionData.slice(0, 6).map((item, index) => (
                        <button
                          key={item.name}
                          type="button"
                          onClick={() => setSelectedProvince(item.name)}
                          className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition ${
                            selectedProvince === item.name ? 'bg-zinc-900 text-white' : 'bg-muted/30 hover:bg-muted/50'
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            <span className="text-xs opacity-70">{index + 1}</span>
                            {item.name || '未知'}
                          </span>
                          <span className="font-mono">{item.value}</span>
                        </button>
                      ))}
                    </div>

                    <div className="rounded-xl border bg-muted/10 p-4">
                      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{citySectionTitle}</p>
                      {cityHintText && <p className="mt-2 text-xs text-muted-foreground">{cityHintText}</p>}
                      <div className="mt-3 space-y-2">
                        {cityData.length > 0 ? (
                          cityData.slice(0, 6).map((item) => (
                            <div key={item.name} className="flex items-center justify-between rounded-lg bg-background px-3 py-2 text-sm">
                              <span>{item.name || '未知'}</span>
                              <span className="font-mono text-muted-foreground">{item.value}</span>
                            </div>
                          ))
                        ) : (
                          <div className="rounded-lg bg-background px-3 py-4 text-sm text-muted-foreground">{cityEmptyText}</div>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex h-[320px] items-center justify-center rounded-md bg-muted/20 text-sm text-muted-foreground">
                    <Globe2 className="mr-2 h-4 w-4" />
                    暂无地域数据
                  </div>
                )
              ) : (
                <StatsGeoMap
                  scope={geoView === 'china' ? 'china' : 'world'}
                  points={geoView === 'china' ? effectiveChinaMapData : worldMapData}
                  height={360}
                  emptyText={geoView === 'china' ? '当前范围内暂无中国地图数据' : '当前范围内暂无世界地图数据'}
                />
              )}
              {geoView === 'china' && isChinaMapFallbackActive ? (
                <p className="mt-3 text-xs text-muted-foreground">
                  当前中国地图使用省份排行做兜底展示，待 `country` 补数完成后会自动切回真实地图点位。
                </p>
              ) : null}
            </CardContent>
          </Card>

          <Card className="rounded-xl border-zinc-200/50">
            <CardHeader>
              <CardTitle>来源分布</CardTitle>
              <CardDescription>{getStatsRangeLabel(range)} 热门来源</CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="text-sm text-muted-foreground">加载来源数据...</div>
              ) : sourceData.length > 0 ? (
                <div className="space-y-3">
                  {sourceData.slice(0, 6).map((item, index) => (
                    <div key={item.name} className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <span className="flex h-5 w-5 items-center justify-center rounded bg-muted text-[10px] font-medium text-muted-foreground">
                          {index + 1}
                        </span>
                        <SourceIdentity source={item.name} labelClassName="max-w-[260px]" />
                      </div>
                      <span className="font-mono text-muted-foreground">{item.value}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex h-[200px] items-center justify-center rounded-md bg-muted/20 text-sm text-muted-foreground">
                  <Globe className="mr-2 h-4 w-4" />
                  暂无来源数据
                </div>
              )}
            </CardContent>
          </Card>
          <Card className="rounded-xl border-zinc-200/50">
            <CardHeader>
              <CardTitle>来源趋势</CardTitle>
              <CardDescription>{getStatsRangeLabel(range)} 热门来源随时间变化</CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex h-[320px] items-center justify-center rounded-md bg-muted/20 text-sm text-muted-foreground">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  加载来源趋势...
                </div>
              ) : sourceTrendRows.length > 0 ? (
                <div className="space-y-4">
                  <div className="h-[320px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={sourceTrendRows} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
                        <CartesianGrid vertical={false} strokeDasharray="3 3" />
                        <XAxis dataKey="label" stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} />
                        <YAxis stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} />
                        <Tooltip content={<ChartTooltip />} />
                        <Legend />
                        {sourceTrendSeries.map((series) => (
                          <Line
                            key={series.dataKey}
                            type="monotone"
                            dataKey={series.dataKey}
                            name={series.label}
                            stroke={series.color}
                            strokeWidth={2}
                            dot={false}
                            activeDot={{ r: 4 }}
                          />
                        ))}
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    {sourceTrendSeries.map((series) => (
                      <div key={series.dataKey} className="flex items-center gap-2 rounded-full border bg-background px-3 py-1.5 text-xs">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: series.color }} />
                        <SourceIdentity source={series.source} labelClassName="max-w-[120px]" />
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="flex h-[320px] items-center justify-center rounded-md bg-muted/20 text-sm text-muted-foreground">
                  <Globe className="mr-2 h-4 w-4" />
                  当前范围内暂无来源趋势数据
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="rounded-xl border-zinc-200/50">
            <CardHeader className="flex flex-row items-center justify-between gap-4 pb-2">
              <div>
                <CardTitle>环境分布</CardTitle>
                <CardDescription>{getStatsRangeLabel(range)}</CardDescription>
              </div>
              <Tabs value={deviceDimension} onValueChange={(value) => setDeviceDimension(value as DeviceDimension)} className="w-[200px]">
                <TabsList className="grid h-8 w-full grid-cols-3">
                  <TabsTrigger value="device_type" className="px-1 text-xs" title="设备类型">
                    <Monitor className="h-3 w-3" />
                  </TabsTrigger>
                  <TabsTrigger value="os" className="px-1 text-xs" title="操作系统">
                    <Globe className="h-3 w-3" />
                  </TabsTrigger>
                  <TabsTrigger value="browser" className="px-1 text-xs" title="浏览器">
                    <BarChart3 className="h-3 w-3" />
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            </CardHeader>
            <CardContent className="min-h-[320px]">
              {deviceLoading ? (
                <div className="flex h-[260px] items-center justify-center rounded-md bg-muted/20 text-sm text-muted-foreground">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  加载环境数据...
                </div>
              ) : deviceChartData.length > 0 ? (
                <div className="grid gap-6 xl:grid-cols-[280px_minmax(0,1fr)] xl:items-center">
                  <div className="h-[260px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={deviceChartData} cx="50%" cy="44%" innerRadius={70} outerRadius={96} paddingAngle={4} dataKey="value">
                          {deviceChartData.map((item, index) => (
                            <Cell key={`${item.name}-${index}`} fill={COLORS[index % COLORS.length]} strokeWidth={0} />
                          ))}
                        </Pie>
                        <Tooltip content={<ChartTooltip />} />
                        <Legend verticalAlign="bottom" height={36} iconType="circle" />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="space-y-4">
                    <div className="rounded-xl border bg-muted/10 p-4">
                      <p className="text-xs uppercase tracking-wide text-muted-foreground">环境摘要</p>
                      <div className="mt-3 grid gap-3 sm:grid-cols-2">
                        <div>
                          <p className="text-2xl font-semibold">{totalDeviceVisits}</p>
                          <p className="text-xs text-muted-foreground">当前范围内已统计访问</p>
                        </div>
                        <div>
                          <p className="text-2xl font-semibold">{deviceBreakdown[0]?.percent ?? 0}%</p>
                          <p className="text-xs text-muted-foreground">主导环境占比</p>
                        </div>
                      </div>
                    </div>
                    <div className="space-y-3">
                      {deviceBreakdown.map((item, index) => (
                        <div key={item.name} className="flex items-center justify-between rounded-lg bg-muted/20 px-3 py-2.5 text-sm">
                          <div className="flex min-w-0 items-center gap-3">
                            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                            <span className="truncate">{item.name || '未知'}</span>
                          </div>
                          <div className="text-right">
                            <p className="font-mono text-xs text-muted-foreground">{item.percent}%</p>
                            <p className="font-medium">{item.value}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex h-[260px] items-center justify-center rounded-md bg-muted/20 text-sm text-muted-foreground">
                  <Monitor className="mr-2 h-4 w-4" />
                  暂无环境数据
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="rounded-xl border-zinc-200/50">
            <CardHeader>
              <CardTitle>Top 链接</CardTitle>
              <CardDescription>{getStatsRangeLabel(range)} 点击表现最好的链接</CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="text-sm text-muted-foreground">加载链接排行...</div>
              ) : topLinks.length > 0 ? (
                <div className="space-y-3">
                  {topLinks.map((item, index) => (
                    <Link
                      key={item.shortCode}
                      to={`/links/${item.shortCode}`}
                      className="flex items-center justify-between rounded-lg border border-transparent bg-muted/20 px-3 py-3 transition hover:border-zinc-200 hover:bg-muted/40"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2 text-sm font-medium">
                          <span className="text-xs text-muted-foreground">{index + 1}</span>
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full border bg-background">
                            <img
                              src={`https://www.google.com/s2/favicons?domain=${getHost(item.originalUrl)}&sz=32`}
                              alt={item.shortCode}
                              className="h-4 w-4 object-contain"
                              loading="lazy"
                              onError={(event) => {
                                event.currentTarget.src = '/assets/favicon.svg';
                                event.currentTarget.onerror = null;
                              }}
                            />
                          </span>
                          <span className="truncate">{item.shortCode}</span>
                        </div>
                        <p className="truncate text-xs text-muted-foreground">{item.originalUrl}</p>
                      </div>
                      <div className="text-right text-sm">
                        <p className="font-semibold">{item.clickCount}</p>
                        <p className="text-xs text-muted-foreground">点击</p>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="flex h-[200px] items-center justify-center rounded-md bg-muted/20 text-sm text-muted-foreground">
                  <Link2 className="mr-2 h-4 w-4" />
                  当前范围内暂无热门链接
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="rounded-xl border-zinc-200/50">
            <CardHeader>
              <CardTitle>标签分析</CardTitle>
              <CardDescription>{getStatsRangeLabel(range)} 不同标签下的链接表现</CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex h-[320px] items-center justify-center rounded-md bg-muted/20 text-sm text-muted-foreground">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  加载标签数据...
                </div>
              ) : tagChartData.length > 0 ? (
                <div className="space-y-4">
                  <div className="h-[280px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={tagChartData} layout="vertical" margin={{ top: 0, right: 16, left: 16, bottom: 0 }}>
                        <CartesianGrid horizontal={false} strokeDasharray="3 3" />
                        <XAxis type="number" stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} />
                        <YAxis dataKey="name" type="category" width={80} stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} />
                        <Tooltip content={<ChartTooltip />} />
                        <Bar dataKey="clicks" name="点击量" radius={[0, 6, 6, 0]}>
                          {tagChartData.map((item, index) => (
                            <Cell key={`${item.name}-${index}`} fill={TAG_COLORS[index % TAG_COLORS.length]} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="space-y-2">
                    {tagBreakdown.map((item) => (
                      <div key={item.tag || '未分类'} className="flex items-center justify-between rounded-lg bg-muted/20 px-3 py-2.5 text-sm">
                        <div className="min-w-0">
                          <p className="flex items-center gap-2 truncate font-medium">
                            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                            {item.tag || '未分类'}
                          </p>
                          <p className="text-xs text-muted-foreground">{item.linkCount} 条链接，平均 {item.avgClicksPerLink.toFixed(1)} 点击</p>
                        </div>
                        <p className="font-semibold">{item.clicks}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="flex h-[320px] items-center justify-center rounded-md bg-muted/20 text-sm text-muted-foreground">
                  <BarChart3 className="mr-2 h-4 w-4" />
                  当前范围内暂无标签分析数据
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <AiInsightLauncher title="Analytics" rangeLabel={rangeLabel} modules={insightModules} />
    </div>
  );
}
