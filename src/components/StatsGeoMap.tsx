import { useMemo } from 'react';
import { Globe2 } from 'lucide-react';
import ReactECharts from 'echarts-for-react';
import * as echarts from 'echarts';

import chinaGeoJsonRaw from '@/assets/maps/china.geojson?raw';
import worldGeoJsonRaw from '@/assets/maps/world.geojson?raw';
import { cn } from '@/lib/utils';
import type { MapStatsPoint } from '@/types/api';

export type MapScope = 'china' | 'world';

interface StatsGeoMapProps {
  scope: MapScope;
  points: MapStatsPoint[];
  className?: string;
  height?: number;
  emptyText?: string;
}

type GeoJsonFeature = {
  properties: {
    name?: string;
    [key: string]: unknown;
  };
  [key: string]: unknown;
};

type GeoJsonCollection = {
  type: string;
  features: GeoJsonFeature[];
  [key: string]: unknown;
};

const CHINA_MAP_NAME = 'slink-china';
const WORLD_MAP_NAME = 'slink-world';
const chinaGeoJson = JSON.parse(chinaGeoJsonRaw) as GeoJsonCollection;
const worldGeoJson = JSON.parse(worldGeoJsonRaw) as GeoJsonCollection;

const CHINA_PROVINCE_ALIASES: Record<string, string> = {
  '北京': '北京',
  beijing: '北京',
  '天津': '天津',
  tianjin: '天津',
  '上海': '上海',
  shanghai: '上海',
  '重庆': '重庆',
  chongqing: '重庆',
  '河北': '河北',
  hebei: '河北',
  '山西': '山西',
  shanxi: '山西',
  '内蒙古': '内蒙古',
  '内蒙古自治区': '内蒙古',
  'inner mongolia': '内蒙古',
  'inner mongolia autonomous region': '内蒙古',
  'nei mongol': '内蒙古',
  '辽宁': '辽宁',
  liaoning: '辽宁',
  '吉林': '吉林',
  jilin: '吉林',
  '黑龙江': '黑龙江',
  heilongjiang: '黑龙江',
  '江苏': '江苏',
  jiangsu: '江苏',
  '浙江': '浙江',
  zhejiang: '浙江',
  '安徽': '安徽',
  anhui: '安徽',
  '福建': '福建',
  fujian: '福建',
  '江西': '江西',
  jiangxi: '江西',
  '山东': '山东',
  shandong: '山东',
  '河南': '河南',
  henan: '河南',
  '湖北': '湖北',
  hubei: '湖北',
  '湖南': '湖南',
  hunan: '湖南',
  '广东': '广东',
  guangdong: '广东',
  '广西': '广西',
  '广西壮族自治区': '广西',
  guangxi: '广西',
  'guangxi zhuang autonomous region': '广西',
  '海南': '海南',
  hainan: '海南',
  '四川': '四川',
  sichuan: '四川',
  '贵州': '贵州',
  guizhou: '贵州',
  '云南': '云南',
  yunnan: '云南',
  '西藏': '西藏',
  '西藏自治区': '西藏',
  xizang: '西藏',
  tibet: '西藏',
  'tibet autonomous region': '西藏',
  '陕西': '陕西',
  shaanxi: '陕西',
  '甘肃': '甘肃',
  gansu: '甘肃',
  '青海': '青海',
  qinghai: '青海',
  '宁夏': '宁夏',
  '宁夏回族自治区': '宁夏',
  ningxia: '宁夏',
  'ningxia hui autonomous region': '宁夏',
  '新疆': '新疆',
  '新疆维吾尔自治区': '新疆',
  xinjiang: '新疆',
  'xinjiang uygur autonomous region': '新疆',
  '香港': '香港',
  '香港特别行政区': '香港',
  'hong kong': '香港',
  'hong kong sar': '香港',
  '澳门': '澳门',
  '澳门特别行政区': '澳门',
  macau: '澳门',
  macao: '澳门',
  '台湾': '台湾',
  taiwan: '台湾',
};

const WORLD_NAME_ALIASES: Record<string, string> = {
  'united states of america': 'United States',
  usa: 'United States',
  'u.s.a.': 'United States',
  'united kingdom of great britain and northern ireland': 'United Kingdom',
  'russian federation': 'Russia',
  'south korea': 'Korea',
  'republic of korea': 'Korea',
  'korea, republic of': 'Korea',
  'north korea': 'Dem. Rep. Korea',
  "korea, democratic people's republic of": 'Dem. Rep. Korea',
  'democratic republic of the congo': 'Dem. Rep. Congo',
  'dr congo': 'Dem. Rep. Congo',
  'congo, the democratic republic of the': 'Dem. Rep. Congo',
  'republic of the congo': 'Congo',
  laos: 'Lao PDR',
  "lao people's democratic republic": 'Lao PDR',
  'viet nam': 'Vietnam',
  'czech republic': 'Czech Rep.',
  'ivory coast': "Côte d'Ivoire",
  "cote d'ivoire": "Côte d'Ivoire",
  'dominican republic': 'Dominican Rep.',
  'bosnia and herzegovina': 'Bosnia and Herz.',
  'united republic of tanzania': 'Tanzania',
  'syrian arab republic': 'Syria',
  'iran, islamic republic of': 'Iran',
  'venezuela, bolivarian republic of': 'Venezuela',
  'moldova, republic of': 'Moldova',
  'bolivia, plurinational state of': 'Bolivia',
  'myanmar (burma)': 'Myanmar',
  eswatini: 'Swaziland',
};

const WORLD_DISPLAY_NAMES: Record<string, string> = {
  China: '中国',
  'United States': '美国',
  Canada: '加拿大',
  Australia: '澳大利亚',
  Netherlands: '荷兰',
  Cyprus: '塞浦路斯',
  'United Kingdom': '英国',
  France: '法国',
  Germany: '德国',
  Japan: '日本',
  Korea: '韩国',
  'Dem. Rep. Korea': '朝鲜',
  Singapore: '新加坡',
  Russia: '俄罗斯',
  Vietnam: '越南',
  'Lao PDR': '老挝',
  'Hong Kong': '中国香港',
  Taiwan: '中国台湾',
  'Côte d\'Ivoire': '科特迪瓦',
  'Bosnia and Herz.': '波黑',
  'Czech Rep.': '捷克',
  Tanzania: '坦桑尼亚',
  Iran: '伊朗',
  Venezuela: '委内瑞拉',
  Moldova: '摩尔多瓦',
  Bolivia: '玻利维亚',
  Myanmar: '缅甸',
  Swaziland: '斯威士兰',
};

const chinaFeatureNames = new Set(
  chinaGeoJson.features
    .map((feature) => String(feature.properties?.name ?? '').trim())
    .filter(Boolean)
);
const worldFeatureNames = new Set(
  worldGeoJson.features
    .map((feature) => String(feature.properties?.name ?? '').trim())
    .filter(Boolean)
);

let mapsRegistered = false;

function normalizeKey(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

function ensureMapsRegistered() {
  if (mapsRegistered) {
    return;
  }

  echarts.registerMap(CHINA_MAP_NAME, chinaGeoJson as never);
  echarts.registerMap(WORLD_MAP_NAME, worldGeoJson as never);
  mapsRegistered = true;
}

export function normalizeMapPointName(scope: MapScope, name: string) {
  const trimmed = name.trim();
  if (!trimmed) {
    return 'Unknown';
  }

  const key = normalizeKey(trimmed);
  if (scope === 'china') {
    return CHINA_PROVINCE_ALIASES[key] ?? trimmed;
  }

  return WORLD_NAME_ALIASES[key] ?? trimmed;
}

export function getMapDisplayName(scope: MapScope, name: string) {
  const normalizedName = normalizeMapPointName(scope, name);
  if (normalizedName === 'Unknown') {
    return '未知';
  }

  if (scope === 'china') {
    return normalizedName;
  }

  return WORLD_DISPLAY_NAMES[normalizedName] ?? normalizedName;
}

export function hasRenderableMapPoint(scope: MapScope, name: string) {
  const normalizedName = normalizeMapPointName(scope, name);
  if (normalizedName === 'Unknown') {
    return false;
  }

  const featureNames = scope === 'china' ? chinaFeatureNames : worldFeatureNames;
  return featureNames.has(normalizedName);
}

function buildOption(scope: MapScope, points: MapStatsPoint[]) {
  const maxValue = Math.max(...points.map((item) => item.value), 0);
  const mapName = scope === 'china' ? CHINA_MAP_NAME : WORLD_MAP_NAME;
  const inRangeColors =
    scope === 'china'
      ? ['#eef4ff', '#bfd3ff', '#5b8cff', '#1d4ed8']
      : ['#fff1f2', '#fde68a', '#fb7185', '#a78bfa', '#22d3ee', '#1d4ed8'];

  return {
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'item',
      formatter: (params: { name: string; data?: { value?: number } }) => {
        const value = params.data?.value ?? 0;
        return `${getMapDisplayName(scope, params.name)}<br/>点击量: ${value}`;
      },
    },
    visualMap: {
      min: 0,
      max: maxValue > 0 ? maxValue : 1,
      text: ['高', '低'],
      calculable: false,
      orient: 'horizontal',
      left: 'center',
      bottom: 0,
      inRange: {
        color: inRangeColors,
      },
      textStyle: {
        color: '#64748b',
      },
    },
    series: [
      {
        name: scope === 'china' ? '中国访问分布' : '全球访问分布',
        type: 'map',
        map: mapName,
        roam: true,
        zoom: scope === 'china' ? 1.12 : 1,
        label: {
          show: false,
          formatter: ({ name }: { name: string }) => getMapDisplayName(scope, name),
        },
        emphasis: {
          label: {
            show: true,
            color: '#111827',
          },
          itemStyle: {
            areaColor: scope === 'china' ? '#60a5fa' : '#fb7185',
          },
        },
        itemStyle: {
          areaColor: '#f8fafc',
          borderColor: '#cbd5e1',
          borderWidth: 0.8,
        },
        data: points,
      },
    ],
  };
}

export function StatsGeoMap({ scope, points, className, height = 360, emptyText }: StatsGeoMapProps) {
  ensureMapsRegistered();

  const normalizedPoints = useMemo(
    () =>
      points
        .map((item) => ({
          ...item,
          name: normalizeMapPointName(scope, item.name),
        }))
        .filter((item) => item.value > 0 && hasRenderableMapPoint(scope, item.name)),
    [points, scope]
  );

  const option = useMemo(() => buildOption(scope, normalizedPoints), [normalizedPoints, scope]);

  if (normalizedPoints.length === 0) {
    return (
      <div className={cn('flex h-full min-h-[260px] items-center justify-center rounded-xl bg-muted/20 text-sm text-muted-foreground', className)}>
        <Globe2 className="mr-2 h-4 w-4" />
        {emptyText ?? '当前范围内暂无地图数据'}
      </div>
    );
  }

  return (
    <div className={className}>
      <ReactECharts option={option} style={{ height: `${height}px`, width: '100%' }} opts={{ renderer: 'svg' }} />
    </div>
  );
}
