import { Globe2 } from 'lucide-react';

import { cn } from '@/lib/utils';

interface SourceIdentityProps {
  source?: string | null;
  className?: string;
  labelClassName?: string;
}

interface SourceDisplay {
  label: string;
  domain: string | null;
  raw: string;
  iconUrl: string | null;
  fallbackIconUrl: string | null;
}

const MULTI_PART_SUFFIXES = new Set([
  'com.cn',
  'net.cn',
  'org.cn',
  'gov.cn',
  'com.hk',
  'com.tw',
  'net.tw',
  'org.tw',
  'co.jp',
  'co.kr',
  'co.uk',
  'org.uk',
  'ac.uk',
  'com.au',
  'net.au',
  'org.au',
]);

const KNOWN_SOURCE_ALIASES: Record<string, { label: string; domain?: string; fallbackIconUrl?: string }> = {
  'weixin.qq.com': { label: '微信', domain: 'weixin.qq.com' },
  'qq.com': { label: 'QQ', domain: 'qq.com' },
  'zhihu.com': { label: '知乎', domain: 'zhihu.com' },
  'xiaohongshu.com': {
    label: '小红书',
    domain: 'xiaohongshu.com',
    fallbackIconUrl:
      'https://upload.wikimedia.org/wikipedia/commons/c/c1/XiaohongshuLOGO.png',
  },
  'xhslink.com': {
    label: '小红书',
    domain: 'xiaohongshu.com',
    fallbackIconUrl:
      'https://upload.wikimedia.org/wikipedia/commons/c/c1/XiaohongshuLOGO.png',
  },
  'weibo.com': { label: '微博', domain: 'weibo.com' },
  'douyin.com': { label: '抖音', domain: 'douyin.com' },
  'google.com': { label: 'Google', domain: 'google.com' },
  'baidu.com': { label: '百度', domain: 'baidu.com' },
  'xiaoheihe.cn': { label: '小黑盒', domain: 'xiaoheihe.cn' },
};

function extractSourceHost(source: string) {
  const trimmed = source.trim();
  if (!trimmed) {
    return '';
  }

  try {
    return new URL(trimmed).hostname.toLowerCase();
  } catch {
    try {
      return new URL(`https://${trimmed}`).hostname.toLowerCase();
    } catch {
      return trimmed.toLowerCase();
    }
  }
}

function isIpAddress(host: string) {
  return /^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.includes(':');
}

function getRegistrableDomain(host: string) {
  const normalized = host.trim().toLowerCase();
  if (!normalized || normalized === 'localhost' || isIpAddress(normalized)) {
    return normalized;
  }

  const parts = normalized.split('.').filter(Boolean);
  if (parts.length <= 2) {
    return normalized;
  }

  const suffix = parts.slice(-2).join('.');
  if (MULTI_PART_SUFFIXES.has(suffix) && parts.length >= 3) {
    return parts.slice(-3).join('.');
  }

  return parts.slice(-2).join('.');
}

function canUseFavicon(domain: string | null) {
  if (!domain) {
    return false;
  }

  return domain !== 'localhost' && !isIpAddress(domain) && domain.includes('.');
}

export function getSourceDisplay(source?: string | null): SourceDisplay {
  const raw = source?.trim() ?? '';
  const host = extractSourceHost(raw);

  if (!host || host === 'direct') {
    return {
      label: '直接访问',
      domain: null,
      raw: raw || 'direct',
      iconUrl: null,
      fallbackIconUrl: null,
    };
  }

  const registrableDomain = getRegistrableDomain(host);
  const alias = KNOWN_SOURCE_ALIASES[host] ?? KNOWN_SOURCE_ALIASES[registrableDomain];
  const resolvedDomain = alias?.domain ?? registrableDomain;
  const iconUrl =
    resolvedDomain === 'xiaohongshu.com' && alias?.fallbackIconUrl
      ? alias.fallbackIconUrl
      : canUseFavicon(resolvedDomain)
        ? `https://www.google.com/s2/favicons?domain=${resolvedDomain}&sz=32`
        : null;

  return {
    label: alias?.label ?? registrableDomain,
    domain: canUseFavicon(resolvedDomain) ? resolvedDomain : null,
    raw: raw || host,
    iconUrl,
    fallbackIconUrl: alias?.fallbackIconUrl ?? null,
  };
}

export function SourceIdentity({ source, className, labelClassName }: SourceIdentityProps) {
  const display = getSourceDisplay(source);

  return (
    <div className={cn('flex min-w-0 items-center gap-2', className)} title={display.raw}>
      <span className="flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-full border bg-muted/40">
        {display.iconUrl ? (
          <img
            src={display.iconUrl}
            alt={display.label}
            className="h-4 w-4 object-contain"
            loading="lazy"
            onError={(event) => {
              if (
                display.fallbackIconUrl &&
                event.currentTarget.src !== display.fallbackIconUrl &&
                display.iconUrl !== display.fallbackIconUrl
              ) {
                event.currentTarget.src = display.fallbackIconUrl;
                return;
              }
              event.currentTarget.src = '/assets/favicon.svg';
              event.currentTarget.onerror = null;
            }}
          />
        ) : (
          <Globe2 className="h-3.5 w-3.5 text-muted-foreground" />
        )}
      </span>
      <span className={cn('truncate', labelClassName)}>{display.label}</span>
    </div>
  );
}
