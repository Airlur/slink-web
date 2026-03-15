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

const CHINA_NAME_TO_ENGLISH: Record<string, string> = {
  '鍙版咕': 'Taiwan',
  '娌冲寳': 'Hebei',
  '灞辫タ': 'Shanxi',
  '鍐呰挋鍙?': 'Inner Mongolia',
  '杈藉畞': 'Liaoning',
  '鍚夋灄': 'Jilin',
  '榛戦緳姹?': 'Heilongjiang',
  '姹熻嫃': 'Jiangsu',
  '娴欐睙': 'Zhejiang',
  '瀹夊窘': 'Anhui',
  '绂忓缓': 'Fujian',
  '姹熻タ': 'Jiangxi',
  '灞变笢': 'Shandong',
  '娌冲崡': 'Henan',
  '婀栧寳': 'Hubei',
  '婀栧崡': 'Hunan',
  '骞夸笢': 'Guangdong',
  '骞胯タ': 'Guangxi',
  '娴峰崡': 'Hainan',
  '鍥涘窛': 'Sichuan',
  '璐靛窞': 'Guizhou',
  '浜戝崡': 'Yunnan',
  '瑗胯棌': 'Tibet',
  '闄曡タ': 'Shaanxi',
  '鐢樿們': 'Gansu',
  '闈掓捣': 'Qinghai',
  '瀹佸': 'Ningxia',
  '鏂扮枂': 'Xinjiang',
  '鍖椾含': 'Beijing',
  '澶╂触': 'Tianjin',
  '涓婃捣': 'Shanghai',
  '閲嶅簡': 'Chongqing',
  '棣欐腐': 'Hong Kong',
  '婢抽棬': 'Macau',
};

const CHINA_NAME_ALIASES: Record<string, string> = {
  'beijing': 'Beijing',
  'tianjin': 'Tianjin',
  'shanghai': 'Shanghai',
  'chongqing': 'Chongqing',
  'hebei': 'Hebei',
  'shanxi': 'Shanxi',
  'inner mongolia': 'Inner Mongolia',
  'nei mongol': 'Inner Mongolia',
  'liaoning': 'Liaoning',
  'jilin': 'Jilin',
  'heilongjiang': 'Heilongjiang',
  'jiangsu': 'Jiangsu',
  'zhejiang': 'Zhejiang',
  'anhui': 'Anhui',
  'fujian': 'Fujian',
  'jiangxi': 'Jiangxi',
  'shandong': 'Shandong',
  'henan': 'Henan',
  'hubei': 'Hubei',
  'hunan': 'Hunan',
  'guangdong': 'Guangdong',
  'guangxi': 'Guangxi',
  'guangxi zhuang autonomous region': 'Guangxi',
  'hainan': 'Hainan',
  'sichuan': 'Sichuan',
  'guizhou': 'Guizhou',
  'yunnan': 'Yunnan',
  'tibet': 'Tibet',
  'xizang': 'Tibet',
  'tibet autonomous region': 'Tibet',
  'shaanxi': 'Shaanxi',
  'gansu': 'Gansu',
  'qinghai': 'Qinghai',
  'ningxia': 'Ningxia',
  'ningxia hui autonomous region': 'Ningxia',
  'xinjiang': 'Xinjiang',
  'xinjiang uygur autonomous region': 'Xinjiang',
  'hong kong': 'Hong Kong',
  'hong kong sar': 'Hong Kong',
  'macau': 'Macau',
  'macao': 'Macau',
  'taiwan': 'Taiwan',
};

const WORLD_NAME_ALIASES: Record<string, string> = {
  'united states of america': 'United States',
  'usa': 'United States',
  'u.s.a.': 'United States',
  'russian federation': 'Russia',
  'south korea': 'Korea',
  'republic of korea': 'Korea',
  "korea, republic of": 'Korea',
  'north korea': 'Dem. Rep. Korea',
  "korea, democratic people's republic of": 'Dem. Rep. Korea',
  'democratic republic of the congo': 'Dem. Rep. Congo',
  'dr congo': 'Dem. Rep. Congo',
  'congo, the democratic republic of the': 'Dem. Rep. Congo',
  'republic of the congo': 'Congo',
  'laos': 'Lao PDR',
  "lao people's democratic republic": 'Lao PDR',
  'viet nam': 'Vietnam',
  'czech republic': 'Czech Rep.',
  'ivory coast': "C么te d'Ivoire",
  "cote d'ivoire": "C么te d'Ivoire",
  "c么te d'ivoire": "C么te d'Ivoire",
  'dominican republic': 'Dominican Rep.',
  'bosnia and herzegovina': 'Bosnia and Herz.',
  'united republic of tanzania': 'Tanzania',
  'syrian arab republic': 'Syria',
  'iran, islamic republic of': 'Iran',
  'venezuela, bolivarian republic of': 'Venezuela',
  'moldova, republic of': 'Moldova',
  'bolivia, plurinational state of': 'Bolivia',
  'myanmar (burma)': 'Myanmar',
  'eswatini': 'Swaziland',
};

function buildChinaGeoJson() {
  const cloned = JSON.parse(JSON.stringify(chinaGeoJson)) as GeoJsonCollection;
  cloned.features = cloned.features.map((feature) => {
    const sourceName = String(feature.properties?.name ?? '');
    const mappedName = CHINA_NAME_TO_ENGLISH[sourceName] ?? sourceName;
    return {
      ...feature,
      properties: {
        ...feature.properties,
        name: mappedName,
      },
    };
  });
  return cloned;
}

const chinaMapGeoJson = buildChinaGeoJson();
const chinaFeatureNames = new Set(
  chinaMapGeoJson.features
    .map((feature) => String(feature.properties?.name ?? '').trim())
    .filter(Boolean)
);
const worldFeatureNames = new Set(
  worldGeoJson.features
    .map((feature) => String(feature.properties?.name ?? '').trim())
    .filter(Boolean)
);

let mapsRegistered = false;

function ensureMapsRegistered() {
  if (mapsRegistered) {
    return;
  }

  echarts.registerMap(CHINA_MAP_NAME, chinaMapGeoJson as never);
  echarts.registerMap(WORLD_MAP_NAME, worldGeoJson as never);
  mapsRegistered = true;
}

export function normalizeMapPointName(scope: MapScope, name: string) {
  const trimmed = name.trim();
  if (!trimmed) {
    return 'Unknown';
  }

  const key = trimmed.toLowerCase();
  if (scope === 'china') {
    return CHINA_NAME_ALIASES[key] ?? trimmed;
  }

  return WORLD_NAME_ALIASES[key] ?? trimmed;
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

  return {
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'item',
      formatter: (params: { name: string; data?: { value?: number } }) => {
        const value = params.data?.value ?? 0;
        return `${params.name}<br/>点击量: ${value}`;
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
        color: ['#e5eefc', '#9db9f5', '#2563eb', '#111827'],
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
        zoom: scope === 'china' ? 1.1 : 1,
        emphasis: {
          label: {
            show: true,
            color: '#111827',
          },
          itemStyle: {
            areaColor: '#60a5fa',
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

