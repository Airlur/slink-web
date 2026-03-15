import { useEffect, useState } from 'react';
import { CalendarRange, ChevronDown } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { getDefaultCustomRange, getStatsRangeLabel, type StatsRangeValue } from '@/lib/stats';

interface StatsRangePickerProps {
  value: StatsRangeValue;
  onChange: (nextValue: StatsRangeValue) => void;
  className?: string;
}

const PRESET_OPTIONS: Array<{ value: StatsRangeValue['period']; label: string }> = [
  { value: 'today', label: '今天' },
  { value: '24h', label: '过去24小时' },
  { value: '7d', label: '过去7天' },
  { value: 'month', label: '本月' },
  { value: '30d', label: '过去30天' },
  { value: '90d', label: '过去90天' },
  { value: 'custom', label: '自定义' },
];

export function StatsRangePicker({ value, onChange, className }: StatsRangePickerProps) {
  const [draftStartDate, setDraftStartDate] = useState(value.startDate ?? '');
  const [draftEndDate, setDraftEndDate] = useState(value.endDate ?? '');

  useEffect(() => {
    setDraftStartDate(value.startDate ?? '');
    setDraftEndDate(value.endDate ?? '');
  }, [value.endDate, value.period, value.startDate]);

  const handlePresetChange = (period: StatsRangeValue['period']) => {
    if (period === 'custom') {
      const defaults = getDefaultCustomRange();
      const nextStart = value.startDate ?? defaults.startDate;
      const nextEnd = value.endDate ?? defaults.endDate;
      setDraftStartDate(nextStart);
      setDraftEndDate(nextEnd);
      onChange({
        period,
        startDate: nextStart,
        endDate: nextEnd,
      });
      return;
    }

    onChange({ period });
  };

  const applyCustomRange = () => {
    if (!draftStartDate || !draftEndDate) {
      return;
    }

    onChange({
      period: 'custom',
      startDate: draftStartDate,
      endDate: draftEndDate,
    });
  };

  return (
    <div className={cn('flex flex-wrap items-center gap-2', className)}>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" className="h-9 gap-2">
            <CalendarRange className="h-4 w-4" />
            <span>{getStatsRangeLabel(value)}</span>
            <ChevronDown className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {PRESET_OPTIONS.map((option) => (
            <DropdownMenuItem key={option.value} onClick={() => handlePresetChange(option.value)}>
              {option.label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      {value.period === 'custom' && (
        <>
          <Input
            type="date"
            value={draftStartDate}
            onChange={(event) => setDraftStartDate(event.target.value)}
            className="h-9 w-[140px]"
          />
          <Input
            type="date"
            value={draftEndDate}
            onChange={(event) => setDraftEndDate(event.target.value)}
            className="h-9 w-[140px]"
          />
          <Button
            variant="secondary"
            size="sm"
            className="h-9"
            onClick={applyCustomRange}
            disabled={!draftStartDate || !draftEndDate}
          >
            应用
          </Button>
        </>
      )}
    </div>
  );
}
