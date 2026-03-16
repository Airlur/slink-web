import { useParams, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { StatsRangePicker } from '@/components/StatsRangePicker';
import { AiInsightLauncher } from '@/components/AiInsightLauncher';
import { 
  Copy, Download, Edit, Loader2, ExternalLink, Calendar, 
  Clock, MousePointerClick, Trash2, Globe, Tag, Share2,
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
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useEffect, useMemo, useState } from 'react';
import { CreateEditLinkDialog } from '@/components/CreateEditLinkDialog';
import { SourceIdentity, getSourceDisplay } from '@/components/SourceIdentity';
import { StatsGeoMap, hasRenderableMapPoint } from '@/components/StatsGeoMap';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, 
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle
} from "@/components/ui/alert-dialog";
import http from '@/lib/http';
import { buildStatsRangeParams, DEFAULT_STATS_RANGE, getStatsRangeLabel, normalizeTrendSeries, type StatsRangeValue } from '@/lib/stats';
import type { 
  ApiResponse, Shortlink, StatsShortlinkTrendResponse, StatsLogsResponse, AccessLog,
  StatsGeoResponse, StatsDeviceResponse, StatsSourcesResponse, DeviceDimension, StatsShortlinkOverviewResponse,
  MapStatsResponse, ShortlinkCompareResponse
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

type GeoView = 'list' | 'china' | 'world';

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

const getHost = (url: string) => {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
};

const formatPercent = (value: number) => `${(value * 100).toFixed(1)}%`;

const formatRatio = (value: number) => `${value.toFixed(1)}x`;

export function LinkDetailsPage() {
  const { shortCode } = useParams<{ shortCode: string }>();
  const navigate = useNavigate();
  
  // Data States
  const [link, setLink] = useState<Shortlink | null>(null);
  const [overview, setOverview] = useState<StatsShortlinkOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);
  const [deviceLoading, setDeviceLoading] = useState(true);
  const [trendData, setTrendData] = useState<Array<{ key: string; label: string; value: number }>>([]);
  const [geoData, setGeoData] = useState<{name: string, value: number}[]>([]);
  const [cityData, setCityData] = useState<{name: string, value: number}[]>([]);
  const [deviceData, setDeviceData] = useState<{name: string, value: number}[]>([]);
  const [sourceData, setSourceData] = useState<{name: string, value: number}[]>([]);
  const [chinaMapData, setChinaMapData] = useState<MapStatsResponse['points']>([]);
  const [worldMapData, setWorldMapData] = useState<MapStatsResponse['points']>([]);
  const [compare, setCompare] = useState<ShortlinkCompareResponse | null>(null);
  const [compareLoading, setCompareLoading] = useState(true);

  // Logs State
  const [logs, setLogs] = useState<AccessLog[]>([]);
  const [logPagination, setLogPagination] = useState({ page: 1, limit: 10, total: 0 });
  const [logsLoading, setLogsLoading] = useState(false);

  // UI States
  const [range, setRange] = useState<StatsRangeValue>(DEFAULT_STATS_RANGE);
  const [geoView, setGeoView] = useState<GeoView>('list');
  const [selectedProvince, setSelectedProvince] = useState('');
  const [deviceDimension, setDeviceDimension] = useState<DeviceDimension>('device_type');
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const rangeLabel = getStatsRangeLabel(range);
  const totalPages = useMemo(() => Math.max(1, Math.ceil(logPagination.total / logPagination.limit)), [logPagination.limit, logPagination.total]);
  const totalDeviceVisits = useMemo(() => deviceData.reduce((sum, item) => sum + item.value, 0), [deviceData]);
  const deviceBreakdown = useMemo(
    () =>
      deviceData.slice(0, 5).map((item) => ({
        ...item,
        percent: totalDeviceVisits > 0 ? Math.round((item.value / totalDeviceVisits) * 100) : 0,
      })),
    [deviceData, totalDeviceVisits]
  );
  const chinaFallbackData = useMemo(
    () =>
      geoData
        .filter((item) => hasRenderableMapPoint('china', item.name))
        .map((item) => ({
          name: item.name,
          value: item.value,
        })),
    [geoData]
  );
  const hasRenderableChinaMapData = useMemo(
    () => chinaMapData.some((item) => hasRenderableMapPoint('china', item.name)),
    [chinaMapData]
  );
  const effectiveChinaMapData = hasRenderableChinaMapData ? chinaMapData : chinaFallbackData;
  const isChinaMapFallbackActive = !hasRenderableChinaMapData && chinaFallbackData.length > 0;
  const insightModules = useMemo(
    () => [
      {
        id: 'link',
        label: '链接概况',
        data: {
          shortCode: link?.shortCode ?? shortCode ?? '',
          originalUrl: link?.originalUrl ?? '',
          status: link?.status === 1 ? '有效' : '失效',
          createdAt: link?.createdAt ?? link?.created_at ?? '',
          expireAt: link?.expireAt ?? '',
          tags: link?.tags ?? [],
        },
      },
      {
        id: 'overview',
        label: '概览',
        data: overview ?? {},
      },
      {
        id: 'compare',
        label: '对比指标',
        data: compare ?? {},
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
          provinces: geoData.slice(0, 6).map((item) => ({ name: item.name, value: item.value })),
          cities: cityData.slice(0, 6).map((item) => ({ name: item.name, value: item.value })),
        },
      },
      {
        id: 'sources',
        label: '来源分析',
        data: sourceData.slice(0, 6).map((item) => ({ name: item.name, value: item.value })),
      },
      {
        id: 'devices',
        label: '环境分布',
        data: {
          dimension: deviceDimension,
          totalVisits: totalDeviceVisits,
          items: deviceData.slice(0, 6).map((item) => ({ name: item.name, value: item.value })),
        },
      },
    ],
    [
      cityData,
      compare,
      deviceData,
      deviceDimension,
      geoData,
      link,
      overview,
      selectedProvince,
      shortCode,
      sourceData,
      totalDeviceVisits,
      trendData,
    ]
  );

  // Initial Fetch (Link Info)
  useEffect(() => {
    if (!shortCode) return;

    const fetchLink = async () => {
      setLoading(true);
      try {
        const linkRes = await http.get<ApiResponse<Shortlink>>(`/shortlinks/${shortCode}`);

        if (linkRes.data.code === 200) {
          setLink(linkRes.data.data);
        }
      } catch (error) {
        console.error('Details load failed:', error);
        setLink(null);
        toast.error('无法加载链接详情');
      } finally {
        setLoading(false);
      }
    };

    fetchLink();
  }, [shortCode]);

  // Overview fetch should not block the entire page
  useEffect(() => {
    if (!shortCode) return;

    const fetchOverview = async () => {
      setOverviewLoading(true);
      try {
        const overviewRes = await http.get<ApiResponse<StatsShortlinkOverviewResponse>>(`/shortlinks/${shortCode}/stats/overview`);
        if (overviewRes.data.code === 200) {
          setOverview(overviewRes.data.data);
        } else {
          setOverview(null);
        }
      } catch (error) {
        console.warn('Overview load failed:', error);
        setOverview(null);
      } finally {
        setOverviewLoading(false);
      }
    };

    fetchOverview();
  }, [shortCode]);

  // Fetch stats by range
  useEffect(() => {
    if (!shortCode) return;

    const fetchStats = async () => {
      setStatsLoading(true);
      setCompareLoading(true);
      try {
        const [trendRes, geoRes, sourceRes, chinaMapRes, worldMapRes, compareRes] = await Promise.allSettled([
          http.get<ApiResponse<StatsShortlinkTrendResponse>>(`/shortlinks/${shortCode}/stats/trend`, {
            params: buildStatsRangeParams(range, true)
          }),
          http.get<ApiResponse<StatsGeoResponse>>(`/shortlinks/${shortCode}/stats/provinces`, {
            params: buildStatsRangeParams(range)
          }),
          http.get<ApiResponse<StatsSourcesResponse>>(`/shortlinks/${shortCode}/stats/sources`, {
            params: buildStatsRangeParams(range)
          }),
          http.get<ApiResponse<MapStatsResponse>>(`/shortlinks/${shortCode}/stats/map`, {
            params: { ...buildStatsRangeParams(range), scope: 'china' }
          }),
          http.get<ApiResponse<MapStatsResponse>>(`/shortlinks/${shortCode}/stats/map`, {
            params: { ...buildStatsRangeParams(range), scope: 'world' }
          }),
          http.get<ApiResponse<ShortlinkCompareResponse>>(`/shortlinks/${shortCode}/stats/compare`, {
            params: buildStatsRangeParams(range)
          })
        ]);

        if (trendRes.status === 'fulfilled' && trendRes.value.data.code === 200 && trendRes.value.data.data) {
          setTrendData(normalizeTrendSeries(trendRes.value.data.data));
        } else {
          setTrendData([]);
        }

        if (geoRes.status === 'fulfilled' && geoRes.value.data.code === 200 && geoRes.value.data.data) {
          const provinces = geoRes.value.data.data;
          setGeoData(provinces);
          setSelectedProvince((current) => current && provinces.some((item) => item.name === current) ? current : (provinces[0]?.name ?? ''));
        } else {
          setGeoData([]);
          setSelectedProvince('');
        }

        if (sourceRes.status === 'fulfilled' && sourceRes.value.data.code === 200 && sourceRes.value.data.data) {
          setSourceData(sourceRes.value.data.data);
        } else {
          setSourceData([]);
        }

        setChinaMapData(
          chinaMapRes.status === 'fulfilled' && chinaMapRes.value.data.code === 200 ? (chinaMapRes.value.data.data?.points ?? []) : []
        );
        setWorldMapData(
          worldMapRes.status === 'fulfilled' && worldMapRes.value.data.code === 200 ? (worldMapRes.value.data.data?.points ?? []) : []
        );
        setCompare(
          compareRes.status === 'fulfilled' && compareRes.value.data.code === 200 ? (compareRes.value.data.data ?? null) : null
        );
      } catch (e) {
        console.warn('Stats fetch failed', e);
        setTrendData([]);
        setGeoData([]);
        setSourceData([]);
        setDeviceData([]);
        setChinaMapData([]);
        setWorldMapData([]);
        setCompare(null);
      } finally {
        setStatsLoading(false);
        setCompareLoading(false);
      }
    };

    fetchStats();
  }, [shortCode, range]);

  useEffect(() => {
    if (!shortCode) {
      return;
    }

    const fetchDevices = async () => {
      setDeviceLoading(true);
      try {
        const response = await http.get<ApiResponse<StatsDeviceResponse>>(`/shortlinks/${shortCode}/stats/devices`, {
          params: { ...buildStatsRangeParams(range), dimension: deviceDimension }
        });

        setDeviceData(response.data.code === 200 && response.data.data ? response.data.data : []);
      } catch (error) {
        console.warn('Device stats fetch failed', error);
        setDeviceData([]);
      } finally {
        setDeviceLoading(false);
      }
    };

    fetchDevices();
  }, [shortCode, deviceDimension, range]);

  // City drill-down
  useEffect(() => {
    if (!shortCode || !selectedProvince) {
      setCityData([]);
      return;
    }

    const fetchCities = async () => {
      try {
        const res = await http.get<ApiResponse<StatsGeoResponse>>(`/shortlinks/${shortCode}/stats/cities`, {
          params: { ...buildStatsRangeParams(range), province: selectedProvince }
        });
        if (res.data.code === 200 && res.data.data) {
          setCityData(res.data.data);
        }
      } catch (e) {
        console.warn('Cities fetch failed', e);
        setCityData([]);
      }
    };

    fetchCities();
  }, [shortCode, selectedProvince, range]);

  // Logs Fetch
  useEffect(() => {
    if (!shortCode) return;

    const fetchLogs = async () => {
      setLogsLoading(true);
      try {
        const res = await http.get<ApiResponse<StatsLogsResponse>>(`/shortlinks/${shortCode}/stats/logs`, {
          params: {
            ...buildStatsRangeParams(range),
            page: logPagination.page,
            limit: logPagination.limit
          }
        });

        if (res.data.code === 200 && res.data.data) {
          setLogs(res.data.data.data || []);
          if (res.data.data.pagination) {
            setLogPagination(prev => ({ ...prev, total: res.data.data.pagination.total }));
          }
        }
      } catch (e) {
        console.warn('Logs fetch failed', e);
      } finally {
        setLogsLoading(false);
      }
    };

    fetchLogs();
  }, [shortCode, range, logPagination.page, logPagination.limit]);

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
                      src={`https://www.google.com/s2/favicons?domain=${getHost(link.originalUrl)}&sz=64`}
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
                    <span className="text-xs text-muted-foreground">公开访问</span>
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
                <p className="text-sm font-medium">{overview?.totalClicks ?? (link.clickCount || 0)}</p>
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

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="rounded-xl border bg-card p-4">
                <p className="text-xs text-muted-foreground">今日点击</p>
                <p className="mt-2 text-xl font-semibold">{overviewLoading ? '-' : overview?.clicksToday ?? 0}</p>
              </div>
              <div className="rounded-xl border bg-card p-4">
                <p className="text-xs text-muted-foreground">热门地区</p>
                <p className="mt-2 text-xl font-semibold">{overviewLoading ? '-' : overview?.topRegion || '暂无数据'}</p>
              </div>
              <div className="rounded-xl border bg-card p-4">
                <p className="text-xs text-muted-foreground">热门来源</p>
                <p className="mt-2 truncate text-xl font-semibold">
                  {overviewLoading ? '-' : overview?.topSource ? getSourceDisplay(overview.topSource).label : '暂无数据'}
                </p>
              </div>
            </div>

            <div className="rounded-xl border bg-muted/10 p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold">表现对比</p>
                  <p className="text-xs text-muted-foreground">{getStatsRangeLabel(range)} 相对当前账号整体表现</p>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-4 xl:grid-cols-4">
                <div className="rounded-lg bg-background px-4 py-3">
                  <p className="text-xs text-muted-foreground">本周期点击</p>
                  <p className="mt-2 text-xl font-semibold">{compareLoading ? '-' : compare?.rangeClicks ?? 0}</p>
                </div>
                <div className="rounded-lg bg-background px-4 py-3">
                  <p className="text-xs text-muted-foreground">占账号总点击比</p>
                  <p className="mt-2 text-xl font-semibold">{compareLoading ? '-' : compare ? formatPercent(compare.accountShareRate) : '0.0%'}</p>
                </div>
                <div className="rounded-lg bg-background px-4 py-3">
                  <p className="text-xs text-muted-foreground">本周期排名</p>
                  <p className="mt-2 text-xl font-semibold">
                    {compareLoading ? '-' : compare ? `${compare.rankInRange} / ${compare.totalRankedLinks}` : '-'}
                  </p>
                </div>
                <div className="rounded-lg bg-background px-4 py-3">
                  <p className="text-xs text-muted-foreground">相对平均表现</p>
                  <p className="mt-2 text-xl font-semibold">{compareLoading ? '-' : compare ? formatRatio(compare.versusAverageRatio) : '0.0x'}</p>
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
                    src={`https://www.google.com/s2/favicons?domain=${getHost(link.originalUrl)}&sz=32`} 
                    alt="Favicon"
                    className="w-3.5 h-3.5 rounded-sm"
                    crossOrigin="anonymous"
                    onError={(e) => { e.currentTarget.style.display = 'none'; }}
                  />
                  <p className="text-[10px] text-muted-foreground uppercase font-medium">
                    {getHost(link.originalUrl)}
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
                            src={`https://www.google.com/s2/favicons?domain=${getHost(link.originalUrl)}&sz=32`} 
                            className="w-4 h-4 rounded-sm"
                            crossOrigin="anonymous"
                          />
                          <span className="text-xs text-zinc-400 uppercase font-bold tracking-wide">
                            {getHost(link.originalUrl)}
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
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>流量趋势</CardTitle>
              <CardDescription>{getStatsRangeLabel(range)} 点击量</CardDescription>
            </div>
            <StatsRangePicker
              value={range}
              onChange={(nextRange) => {
                setLogPagination((prev) => ({ ...prev, page: 1 }));
                setRange(nextRange);
              }}
            />
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              {statsLoading ? (
                <div className="flex h-full items-center justify-center text-muted-foreground">加载趋势数据...</div>
              ) : trendData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trendData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorClicks" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#8884d8" stopOpacity={0.8} />
                        <stop offset="95%" stopColor="#8884d8" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <XAxis 
                      dataKey="label" 
                      stroke="#888888" 
                      fontSize={12} 
                      tickLine={false} 
                      axisLine={false}
                    />
                    <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                    <CartesianGrid vertical={false} strokeDasharray="3 3" />
                    <Tooltip content={<CustomTooltip />} />
                    <Area type="monotone" dataKey="value" stroke="#8884d8" fillOpacity={1} fill="url(#colorClicks)" />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center text-muted-foreground">暂无趋势数据</div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* 左列：地域分布 & 来源 */}
        <div className="space-y-6">
          <Card className="rounded-xl border-zinc-200/50 dark:border-zinc-800/50">
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <CardTitle>地域分布</CardTitle>
                <CardDescription>{geoView === 'list' ? '点击最多的省份与城市' : `${getStatsRangeLabel(range)} 地图视图`}</CardDescription>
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
              {statsLoading ? (
                <div className="text-sm text-muted-foreground">加载地域数据...</div>
              ) : geoView === 'list' && geoData.length > 0 ? (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">热门省份</p>
                    {geoData.slice(0, 6).map((item, index) => (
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

                  <Separator />

                  <div className="space-y-2">
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      {selectedProvince ? `${selectedProvince} 城市分布` : '热门城市'}
                    </p>
                    {cityData.length > 0 ? (
                      cityData.slice(0, 6).map((item) => (
                        <div key={item.name} className="flex items-center justify-between rounded-lg bg-muted/20 px-3 py-2 text-sm">
                          <span>{item.name || '未知'}</span>
                          <span className="font-mono text-muted-foreground">{item.value}</span>
                        </div>
                      ))
                    ) : (
                      <div className="rounded-lg bg-muted/20 px-3 py-4 text-sm text-muted-foreground">当前省份暂无城市明细</div>
                    )}
                  </div>
                </div>
              ) : geoView !== 'list' ? (
                <div className="space-y-3">
                  <StatsGeoMap
                    scope={geoView === 'china' ? 'china' : 'world'}
                    points={geoView === 'china' ? effectiveChinaMapData : worldMapData}
                    height={360}
                    emptyText={geoView === 'china' ? '当前范围内暂无中国地图数据' : '当前范围内暂无世界地图数据'}
                  />
                  {geoView === 'china' && isChinaMapFallbackActive ? (
                    <p className="text-xs text-muted-foreground">
                      当前中国地图使用省份排行做兜底展示，待 `country` 补数完成后会自动切回真实地图点位。
                    </p>
                  ) : null}
                </div>
              ) : (
                <div className="h-[200px] flex items-center justify-center text-muted-foreground text-sm bg-muted/20 rounded-md">
                  <MapPin className="mr-2 h-4 w-4" /> 暂无地域数据
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="rounded-xl border-zinc-200/50 dark:border-zinc-800/50">
            <CardHeader>
              <CardTitle>来源分析</CardTitle>
              <CardDescription>{getStatsRangeLabel(range)} 热门来源</CardDescription>
            </CardHeader>
            <CardContent>
               {statsLoading ? (
                <div className="text-sm text-muted-foreground">加载来源数据...</div>
               ) : sourceData.length > 0 ? (
                <div className="space-y-3">
                  {sourceData.slice(0, 5).map((item, index) => (
                    <div key={item.name} className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <span className="flex h-5 w-5 items-center justify-center rounded bg-muted text-[10px] font-medium text-muted-foreground">
                          {index + 1}
                        </span>
                        <SourceIdentity source={item.name} labelClassName="max-w-[180px]" />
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
            <div>
              <CardTitle>环境分布</CardTitle>
              <CardDescription>{getStatsRangeLabel(range)}</CardDescription>
            </div>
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
            {deviceLoading ? (
              <div className="h-full flex items-center justify-center text-muted-foreground text-sm bg-muted/20 rounded-md">
                <Monitor className="mr-2 h-4 w-4" /> 加载环境数据...
              </div>
            ) : deviceData.length > 0 ? (
              <div className="grid h-full gap-6 xl:grid-cols-[280px_minmax(0,1fr)] xl:items-center">
                <div className="h-[260px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={deviceData}
                        cx="50%"
                        cy="44%"
                        innerRadius={60}
                        outerRadius={82}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {deviceData.map((_, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} strokeWidth={0} />
                        ))}
                      </Pie>
                      <Tooltip content={<CustomTooltip />} />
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
                        <p className="text-xs text-muted-foreground">Top 环境占比</p>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-3">
                    {deviceBreakdown.map((item, index) => (
                      <div key={item.name} className="flex items-center justify-between rounded-lg bg-muted/20 px-3 py-2.5 text-sm">
                        <div className="flex min-w-0 items-center gap-3">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: COLORS[index % COLORS.length] }}
                          />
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
              <div className="h-full flex items-center justify-center text-muted-foreground text-sm bg-muted/20 rounded-md">
                <Monitor className="mr-2 h-4 w-4" /> 暂无环境数据
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* 访问日志 (严格独立列) */}
      <Card className="rounded-xl border-zinc-200/50 dark:border-zinc-800/50">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <CardTitle>访问日志</CardTitle>
            <CardDescription>{getStatsRangeLabel(range)} 共 {logPagination.total} 条记录</CardDescription>
          </div>
          {totalPages > 1 && (
            <div className="flex items-center justify-end gap-2 self-end sm:self-start">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setLogPagination(prev => ({ ...prev, page: prev.page - 1 }))}
                disabled={logPagination.page <= 1 || logsLoading}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="min-w-[52px] text-center text-sm text-muted-foreground">
                {logPagination.page} / {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setLogPagination(prev => ({ ...prev, page: prev.page + 1 }))}
                disabled={logPagination.page >= totalPages || logsLoading}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          )}
        </CardHeader>
        <CardContent>
          {logsLoading ? (
             <div className="py-8 flex justify-center"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
          ) : logs.length === 0 ? (
             <div className="py-8 text-center text-muted-foreground text-sm">当前范围内暂无访问日志</div>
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
                      <TableCell className="whitespace-nowrap">{log.province || log.Province || '未知'}</TableCell>
                      <TableCell className="whitespace-nowrap">{log.city || log.City || '未知'}</TableCell>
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

      <AiInsightLauncher title="链接详情" rangeLabel={rangeLabel} modules={insightModules} />
    </div>
  );
}
