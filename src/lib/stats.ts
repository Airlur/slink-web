import type { TrendDataPoint } from '@/types/api';

export type StatsTimeRangeKey = 'today' | '24h' | '7d' | 'month' | '30d' | '90d' | 'custom';

export interface StatsRangeValue {
  period: StatsTimeRangeKey;
  startDate?: string;
  endDate?: string;
}

export interface NormalizedTrendPoint {
  key: string;
  label: string;
  value: number;
}

export const DEFAULT_STATS_RANGE: StatsRangeValue = {
  period: '7d',
};

export function buildStatsRangeParams(range: StatsRangeValue, includeGranularity = false) {
  const params: Record<string, string> = {
    period: range.period,
  };

  if (includeGranularity) {
    params.granularity = 'auto';
  }

  if (range.period === 'custom') {
    if (range.startDate) {
      params.start_date = range.startDate;
    }
    if (range.endDate) {
      params.end_date = range.endDate;
    }
  }

  return params;
}

export function getStatsRangeLabel(range: StatsRangeValue) {
  switch (range.period) {
    case 'today':
      return '今天';
    case '24h':
      return '过去24小时';
    case '7d':
      return '过去7天';
    case 'month':
      return '本月';
    case '30d':
      return '过去30天';
    case '90d':
      return '过去90天';
    case 'custom':
      if (range.startDate && range.endDate) {
        return `${range.startDate} 至 ${range.endDate}`;
      }
      return '自定义';
    default:
      return '过去7天';
  }
}

export function normalizeTrendSeries(series: TrendDataPoint[]): NormalizedTrendPoint[] {
  return series.map((point) => {
    const rawKey = point.date ?? point.time ?? '';
    const value = point.clicks ?? point.count ?? point.value ?? 0;
    return {
      key: rawKey,
      label: formatTrendAxisLabel(rawKey),
      value,
    };
  });
}

export function sumTrendSeries(series: NormalizedTrendPoint[]) {
  return series.reduce((total, point) => total + point.value, 0);
}

export function formatTrendAxisLabel(value: string) {
  if (!value) {
    return '';
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  const hasHour = value.includes(':');
  if (hasHour) {
    return `${date.getMonth() + 1}-${date.getDate()} ${String(date.getHours()).padStart(2, '0')}:00`;
  }

  return `${date.getMonth() + 1}-${date.getDate()}`;
}

export function isCustomRangeValid(range: StatsRangeValue) {
  if (range.period !== 'custom') {
    return true;
  }

  return Boolean(range.startDate && range.endDate);
}

export function getDefaultCustomRange() {
  const end = new Date();
  const start = new Date();
  start.setDate(end.getDate() - 6);

  return {
    startDate: toDateInputValue(start),
    endDate: toDateInputValue(end),
  };
}

export function toDateInputValue(value: Date) {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, '0');
  const day = String(value.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
