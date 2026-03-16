import { useEffect, useMemo, useRef, useState } from 'react';
import { Copy, Loader2, Sparkles } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';

type InsightModule = {
  id: string;
  label: string;
  description?: string;
  data: unknown;
};

type InsightPayload = {
  page: string;
  range?: string;
  modules: Array<{ id: string; label: string; data: unknown }>;
};

type InsightResult = {
  text: string;
  generatedAt: string;
  providerName: string;
  model: string;
};

type AiProviderConfig = {
  id: string;
  name: string;
  baseUrl: string;
  apiKey: string;
  enabled: boolean;
  models: string[];
  defaultModel: string;
};

type AiProxyRequest = {
  targetUrl: string;
  apiKey: string;
  payload: unknown;
};

type ConversationTurn = {
  user: string;
  assistant: string;
  createdAt: string;
};

type AiInsightLauncherProps = {
  title: string;
  rangeLabel?: string;
  modules: InsightModule[];
};

const STORAGE_KEY = 'slink.ai.providers';
const FAB_STORAGE_KEY = 'slink.ai.fab';
const FAB_PADDING = 16;
const FAB_COLLAPSED_SIZE = 48;
const FAB_EXPANDED_WIDTH = 120;
const FAB_HEIGHT = 48;
const MAX_CONVERSATION_TURNS = 3;

const normalizeBaseUrl = (value: string) => value.trim().replace(/\/+$/, '');

const buildChatUrl = (baseUrl: string) => {
  const normalized = normalizeBaseUrl(baseUrl);
  if (!normalized) {
    return '';
  }
  if (normalized.endsWith('/chat/completions')) {
    return normalized;
  }
  if (normalized.endsWith('/v1')) {
    return `${normalized}/chat/completions`;
  }
  return `${normalized}/v1/chat/completions`;
};

const loadProviders = (): AiProviderConfig[] => {
  if (typeof window === 'undefined') {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.map((item) => ({
      id: String(item.id ?? ''),
      name: String(item.name ?? ''),
      baseUrl: String(item.baseUrl ?? ''),
      apiKey: String(item.apiKey ?? ''),
      enabled: Boolean(item.enabled ?? true),
      models: Array.isArray(item.models) ? item.models.map((model: string) => String(model)) : [],
      defaultModel: String(item.defaultModel ?? ''),
    }));
  } catch {
    return [];
  }
};

const resolveModel = (provider: AiProviderConfig | null) => {
  if (!provider) {
    return '';
  }
  return provider.defaultModel || provider.models[0] || '';
};

const buildLegacyPrompt = (payload: InsightPayload, extraPrompt?: string) => {
  const system = [
    '你是一名专业的产品数据分析助手，擅长基于统计数据给出洞察与行动建议。',
    '请严格依据输入数据，不要编造不存在的指标或数值。',
    '输出为 Markdown，包含以下 4 个二级标题：',
    '## 摘要',
    '## 增长来源',
    '## 异常点',
    '## 建议行动',
    '关键结论请用引用块突出：',
    '> 重点：...',
  ].join('\n');

  const userParts = [
    '请根据以下 JSON 数据生成洞察。',
    '如果某部分数据不足，请明确说明“数据不足”。',
  ];
  if (extraPrompt?.trim()) {
    userParts.push(`用户补充说明：${extraPrompt.trim()}`);
  }
  userParts.push('JSON 数据：');
  userParts.push(JSON.stringify(payload));
  const user = userParts.join('\n');

  return { system, user };
};

const buildPrompt = (payload: InsightPayload, extraPrompt?: string) => {
  const system = [
    '你是一名专业的产品数据分析助手，擅长基于统计数据给出洞察与行动建议。',
    '请严格依据输入数据，不要编造不存在的指标或数值。',
    '输出为 Markdown，包含以下 4 个二级标题：',
    '## 摘要',
    '## 增长来源',
    '## 异常点',
    '## 建议行动',
    '关键结论请用引用块突出：',
    '> 重点：...',
  ].join('\n');

  const trimmed = extraPrompt?.trim();
  const userPrompt = trimmed && trimmed.length > 0 ? trimmed : '继续分析当前数据';

  const userParts = [
    '请根据以下 JSON 数据生成洞察。',
    '如果某部分数据不足，请明确说明“数据不足”。',
    `用户补充说明：${userPrompt}`,
    'JSON 数据：',
    JSON.stringify(payload),
  ];

  return { system, user: userParts.join('\n'), userPrompt };
};

const buildSummaryPrompt = (summary: string, turns: ConversationTurn[]) => {
  const system = [
    '你是对话摘要助手，负责压缩用户与分析师的对话上下文。',
    '请保留用户的目标、关键结论、未解决问题与下一步建议。',
    '输出简洁中文要点，不要超过 5 条。',
  ].join('\n');

  const lines: string[] = [];
  if (summary.trim()) {
    lines.push(`已有摘要：${summary.trim()}`);
  }
  if (turns.length > 0) {
    lines.push('最近对话：');
    turns.forEach((turn, index) => {
      lines.push(`用户${index + 1}：${turn.user}`);
      lines.push(`助手${index + 1}：${turn.assistant}`);
    });
  }

  return {
    system,
    user: ['请将以下内容压缩为新的摘要：', lines.join('\n')].join('\n'),
  };
};

const truncateText = (value: string, max = 120) => {
  const trimmed = value.trim();
  if (trimmed.length <= max) {
    return trimmed;
  }
  return `${trimmed.slice(0, max)}...`;
};

void buildLegacyPrompt;

const extractInsightText = (payload: any) => {
  const content = payload?.choices?.[0]?.message?.content ?? payload?.choices?.[0]?.text ?? payload?.output_text ?? '';
  if (typeof content === 'string') {
    return content.trim();
  }
  return '';
};

const isValueEmpty = (value: unknown): boolean => {
  if (value === null || value === undefined) {
    return true;
  }
  if (typeof value === 'string') {
    return value.trim().length === 0;
  }
  if (Array.isArray(value)) {
    return value.length === 0;
  }
  if (typeof value === 'object') {
    const entries = Object.values(value as Record<string, unknown>);
    if (entries.length === 0) {
      return true;
    }
    return entries.every((entry) => isValueEmpty(entry));
  }
  return false;
};

const getFabSize = (collapsed: boolean, rect?: DOMRect | null) => {
  if (rect) {
    return { width: rect.width, height: rect.height };
  }
  return {
    width: collapsed ? FAB_COLLAPSED_SIZE : FAB_EXPANDED_WIDTH,
    height: FAB_HEIGHT,
  };
};

const markdownComponents = {
  h2: (props: any) => <h2 className="mt-4 text-base font-semibold text-emerald-700 first:mt-0" {...props} />,
  h3: (props: any) => <h3 className="mt-3 text-sm font-semibold text-emerald-700" {...props} />,
  p: (props: any) => <p className="text-sm leading-6 text-foreground" {...props} />,
  ul: (props: any) => <ul className="ml-4 list-disc space-y-1 text-sm" {...props} />,
  ol: (props: any) => <ol className="ml-4 list-decimal space-y-1 text-sm" {...props} />,
  li: (props: any) => <li className="leading-6" {...props} />,
  strong: (props: any) => <strong className="font-semibold text-emerald-700" {...props} />,
  blockquote: (props: any) => (
    <blockquote className="rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-sm text-emerald-900">
      {props.children}
    </blockquote>
  ),
};

export function AiInsightLauncher({ title, rangeLabel, modules }: AiInsightLauncherProps) {
  const [open, setOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>(() => modules.map((module) => module.id));
  const [result, setResult] = useState<InsightResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [extraPrompt, setExtraPrompt] = useState('');
  const [conversationTurns, setConversationTurns] = useState<ConversationTurn[]>([]);
  const [conversationSummary, setConversationSummary] = useState('');
  const [historyOpen, setHistoryOpen] = useState(false);
  const [elapsedMs, setElapsedMs] = useState<number | null>(null);
  const [fabCollapsed, setFabCollapsed] = useState(true);
  const [fabPosition, setFabPosition] = useState({ x: 0, y: 0 });
  const fabRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef({
    active: false,
    startX: 0,
    startY: 0,
    originX: 0,
    originY: 0,
    moved: false,
  });
  const suppressClickRef = useRef(false);

  const moduleIds = useMemo(() => modules.map((module) => module.id), [modules]);

  useEffect(() => {
    setSelectedIds((prev) => {
      if (prev.length === moduleIds.length && prev.every((id) => moduleIds.includes(id))) {
        return prev;
      }
      return moduleIds;
    });
  }, [moduleIds]);

  useEffect(() => {
    setConversationTurns([]);
    setConversationSummary('');
  }, [title, rangeLabel]);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }
    const raw = window.localStorage.getItem(FAB_STORAGE_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (Number.isFinite(parsed?.x) && Number.isFinite(parsed?.y)) {
          setFabPosition({ x: parsed.x, y: parsed.y });
          return;
        }
      } catch {
        // ignore invalid cache
      }
    }
    requestAnimationFrame(() => {
      const defaultY = Math.round(window.innerHeight * 0.72);
      const next = clampPosition(FAB_PADDING, defaultY);
      setFabPosition(next);
    });
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }
    const handleResize = () => {
      setFabPosition((prev) => clampPosition(prev.x, prev.y));
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [fabCollapsed]);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }
    window.localStorage.setItem(
      FAB_STORAGE_KEY,
      JSON.stringify({
        x: fabPosition.x,
        y: fabPosition.y,
      })
    );
  }, [fabPosition]);

  const selectedModules = useMemo(
    () => modules.filter((module) => selectedIds.includes(module.id)),
    [modules, selectedIds]
  );

  const coverageInfo = useMemo(() => {
    const emptyModules = selectedModules.filter((module) => isValueEmpty(module.data));
    return {
      selectedCount: selectedModules.length,
      totalCount: modules.length,
      validCount: selectedModules.length - emptyModules.length,
      emptyLabels: emptyModules.map((module) => module.label),
    };
  }, [modules.length, selectedModules]);

  const clampPosition = (x: number, y: number) => {
    if (typeof window === 'undefined') {
      return { x, y };
    }
    const rect = fabRef.current?.getBoundingClientRect();
    const { width, height } = getFabSize(fabCollapsed, rect ?? undefined);
    const maxX = Math.max(FAB_PADDING, window.innerWidth - width - FAB_PADDING);
    const maxY = Math.max(FAB_PADDING, window.innerHeight - height - FAB_PADDING);
    return {
      x: Math.min(Math.max(x, FAB_PADDING), maxX),
      y: Math.min(Math.max(y, FAB_PADDING), maxY),
    };
  };

  const handleFabPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) {
      return;
    }
    dragStateRef.current = {
      active: true,
      startX: event.clientX,
      startY: event.clientY,
      originX: fabPosition.x,
      originY: fabPosition.y,
      moved: false,
    };
    suppressClickRef.current = false;
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handleFabPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.active) {
      return;
    }
    const dx = event.clientX - dragStateRef.current.startX;
    const dy = event.clientY - dragStateRef.current.startY;
    if (!dragStateRef.current.moved && (Math.abs(dx) > 6 || Math.abs(dy) > 6)) {
      dragStateRef.current.moved = true;
    }
    if (dragStateRef.current.moved) {
      suppressClickRef.current = true;
    }
    const next = clampPosition(dragStateRef.current.originX + dx, dragStateRef.current.originY + dy);
    setFabPosition(next);
  };

  const handleFabPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.active) {
      return;
    }
    dragStateRef.current.active = false;
    setFabPosition((prev) => clampPosition(prev.x, prev.y));
    if (!dragStateRef.current.moved) {
      suppressClickRef.current = true;
      setOpen(true);
    } else {
      suppressClickRef.current = true;
    }
    event.currentTarget.releasePointerCapture(event.pointerId);
  };

  const handleFabClick = () => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }
    setOpen(true);
  };

  const toggleModule = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleGenerate = async () => {
    setError(null);
    setResult(null);
    setElapsedMs(null);

    if (selectedModules.length === 0) {
      setError('请至少选择一个数据模块。');
      return;
    }

    const providers = loadProviders().filter((provider) => provider.enabled && provider.baseUrl && provider.apiKey);
    if (providers.length === 0) {
      setError('未找到可用的 AI 服务商，请先在设置页配置并启用。');
      return;
    }

    const payload: InsightPayload = {
      page: title,
      range: rangeLabel,
      modules: selectedModules.map((module) => ({
        id: module.id,
        label: module.label,
        data: module.data,
      })),
    };

    const { system, user, userPrompt } = buildPrompt(payload, extraPrompt);
    const userPromptText = userPrompt;
    let contextPrepared = false;
    let preparedSummary = conversationSummary;
    let preparedTurns = [...conversationTurns];

    setLoading(true);

    const appendConversationTurn = (assistantText: string) => {
      setConversationTurns((prev) => {
        const next = [
          ...prev,
          {
            user: userPromptText,
            assistant: assistantText,
            createdAt: new Date().toLocaleString(),
          },
        ];
        return next.slice(-MAX_CONVERSATION_TURNS);
      });
    };

    const attemptProvider = async (provider: AiProviderConfig) => {
      const model = resolveModel(provider);
      if (!model) {
        throw new Error('当前服务商未设置默认模型');
      }
      const endpoint = buildChatUrl(provider.baseUrl);
      if (!endpoint) {
        throw new Error('服务商 Base URL 无效');
      }

      const requestWithPayload = async (payloadToSend: unknown) => {
        const proxyRequest: AiProxyRequest = {
          targetUrl: endpoint,
          apiKey: provider.apiKey,
          payload: payloadToSend,
        };
        const response = await fetch('/ai/proxy', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(proxyRequest),
        });
        return response;
      };

      const setResultMeta = () => {
        setResult({
          text: '',
          generatedAt: '',
          providerName: provider.name || '未命名服务商',
          model,
        });
      };

      setResultMeta();

      const prepareContext = async () => {
        if (contextPrepared) {
          return { summary: preparedSummary, turns: preparedTurns };
        }
        contextPrepared = true;

        if (preparedTurns.length >= MAX_CONVERSATION_TURNS) {
          try {
            const summaryPrompt = buildSummaryPrompt(preparedSummary, preparedTurns);
            const summaryPayload = {
              model,
              messages: [
                { role: 'system', content: summaryPrompt.system },
                { role: 'user', content: summaryPrompt.user },
              ],
              temperature: 0.2,
            };
            const summaryResponse = await requestWithPayload(summaryPayload);
            const summaryRaw = await summaryResponse.text();
            let summaryData: any = {};
            try {
              summaryData = summaryRaw ? JSON.parse(summaryRaw) : {};
            } catch {
              summaryData = {};
            }
            if (!summaryResponse.ok) {
              const message =
                summaryData?.error || summaryData?.message || summaryRaw || `status ${summaryResponse.status}`;
              throw new Error(message);
            }
            const summaryText = extractInsightText(summaryData);
            if (!summaryText) {
              throw new Error('上下文摘要为空');
            }
            preparedSummary = summaryText.trim();
            preparedTurns = [];
            setConversationSummary(preparedSummary);
            setConversationTurns([]);
            toast.info('已压缩上下文，开始新一轮分析');
          } catch (err) {
            console.warn('Context summary failed', err);
            toast.error('上下文压缩失败，已降级继续分析');
            if (preparedTurns.length > 0) {
              preparedTurns = preparedTurns.slice(1);
              setConversationTurns(preparedTurns);
            }
          }
        }

        return { summary: preparedSummary, turns: preparedTurns };
      };

      const { summary, turns } = await prepareContext();
      const contextMessages = [
        { role: 'system', content: system },
        ...(summary ? [{ role: 'system', content: `历史对话摘要（供参考）：\n${summary}` }] : []),
        ...turns.flatMap((turn) => [
          { role: 'user', content: turn.user },
          { role: 'assistant', content: turn.assistant },
        ]),
        { role: 'user', content: user },
      ];
      const payloadBase = { model, messages: contextMessages, temperature: 0.3 };
      const startTime = performance.now();

      const requestPayload = { ...payloadBase, stream: true };
      let response = await requestWithPayload(requestPayload);
      const contentType = response.headers.get('content-type') || '';

      if (response.ok && contentType.includes('text/event-stream') && response.body) {
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let aggregated = '';
        let done = false;

        while (!done) {
          const { value, done: streamDone } = await reader.read();
          if (streamDone) {
            break;
          }
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() ?? '';
          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed.startsWith('data:')) {
              continue;
            }
            const data = trimmed.replace(/^data:\s*/, '');
            if (data === '[DONE]') {
              done = true;
              break;
            }
            try {
              const parsed = JSON.parse(data);
              const delta =
                parsed?.choices?.[0]?.delta?.content ??
                parsed?.choices?.[0]?.delta?.text ??
                parsed?.choices?.[0]?.message?.content ??
                '';
              if (delta) {
                aggregated += delta;
                setResult((prev) =>
                  prev
                    ? {
                        ...prev,
                        text: aggregated,
                      }
                    : {
                        text: aggregated,
                        generatedAt: '',
                        providerName: provider.name || '未命名服务商',
                        model,
                      }
                );
              }
            } catch {
              // ignore malformed chunk
            }
          }
        }

        if (!aggregated.trim()) {
          throw new Error('AI 返回为空');
        }

        setElapsedMs(performance.now() - startTime);
        setResult((prev) =>
          prev
            ? { ...prev, generatedAt: new Date().toLocaleString() }
            : {
                text: aggregated,
                generatedAt: new Date().toLocaleString(),
                providerName: provider.name || '未命名服务商',
                model,
              }
        );
        appendConversationTurn(aggregated);
        return;
      }

      const raw = await response.text();
      let data: any = {};
      try {
        data = raw ? JSON.parse(raw) : {};
      } catch {
        data = {};
      }
        if (!response.ok) {
          const message = data?.error || data?.message || raw || `status ${response.status}`;
          if (requestPayload.stream && /stream/i.test(message)) {
            response = await requestWithPayload({ ...payloadBase, stream: false });
            const fallbackRaw = await response.text();
            let fallbackData: any = {};
            try {
              fallbackData = fallbackRaw ? JSON.parse(fallbackRaw) : {};
            } catch {
              fallbackData = {};
            }
            if (!response.ok) {
              throw new Error(fallbackData?.error || fallbackData?.message || `status ${response.status}`);
            }
          const text = extractInsightText(fallbackData);
          if (!text) {
            throw new Error('AI 返回为空');
          }
          appendConversationTurn(text);
          setElapsedMs(performance.now() - startTime);
          setResult({
            text,
            generatedAt: new Date().toLocaleString(),
            providerName: provider.name || '未命名服务商',
            model,
          });
          return;
        }
        throw new Error(message);
      }
      const text = extractInsightText(data);
      if (!text) {
        throw new Error('AI 返回为空');
      }
      appendConversationTurn(text);
      setElapsedMs(performance.now() - startTime);
      setResult({
        text,
        generatedAt: new Date().toLocaleString(),
        providerName: provider.name || '未命名服务商',
        model,
      });
    };

    let lastError = '';
    for (let i = 0; i < providers.length; i += 1) {
      try {
        await attemptProvider(providers[i]);
        if (i > 0) {
          toast.info(`已切换至 ${providers[i].name || '备用服务商'}`);
        }
        toast.success('AI 洞察已生成');
        setLoading(false);
        return;
      } catch (err: any) {
        lastError = err?.message || '服务商请求失败';
        console.warn('AI insight failed', err);
      }
    }

    setError(lastError || '生成失败，请检查地址、密钥或 CORS。');
    setLoading(false);
  };

  const handleCopy = async () => {
    if (!result?.text) {
      return;
    }
    await navigator.clipboard.writeText(result.text);
    toast.success('洞察已复制');
  };

  return (
    <>
      <div
        ref={fabRef}
        onPointerDown={handleFabPointerDown}
        onPointerMove={handleFabPointerMove}
        onPointerUp={handleFabPointerUp}
        style={{ left: fabPosition.x, top: fabPosition.y }}
        className="group fixed z-40 select-none touch-none cursor-grab active:cursor-grabbing"
      >
        <button
          type="button"
          onClick={handleFabClick}
          onMouseEnter={() => setFabCollapsed(false)}
          onMouseLeave={() => setFabCollapsed(true)}
          className={cn(
            'flex h-12 items-center justify-center rounded-full bg-emerald-500 text-sm font-semibold text-white shadow-lg transition hover:bg-emerald-600',
            fabCollapsed ? 'w-12' : 'gap-2 px-5'
          )}
        >
          <Sparkles className={cn('h-4 w-4', fabCollapsed ? '' : 'mr-1')} />
          {fabCollapsed ? null : 'AI 洞察'}
        </button>
        {fabCollapsed ? (
          <span className="pointer-events-none absolute left-14 top-1/2 -translate-y-1/2 rounded-md bg-black/80 px-2 py-1 text-xs text-white opacity-0 transition group-hover:opacity-100">
            AI 洞察
          </span>
        ) : null}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="flex h-[85vh] w-[90vw] max-w-[1100px] flex-col overflow-hidden">
          <DialogHeader className="shrink-0">
            <DialogTitle>{title} · AI 洞察</DialogTitle>
            <DialogDescription>{rangeLabel ? `统计范围：${rangeLabel}` : '根据已加载数据生成洞察'}</DialogDescription>
          </DialogHeader>

          <div className="grid flex-1 min-h-0 grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] gap-6">
            <div className="flex min-h-0 flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-sm font-medium">数据模块</div>
                <Badge variant="outline">
                  已选 {coverageInfo.selectedCount} / {coverageInfo.totalCount}
                </Badge>
              </div>
              <div className="text-xs text-muted-foreground">
                数据覆盖：{coverageInfo.validCount}/{coverageInfo.selectedCount}
                {coverageInfo.emptyLabels.length > 0 ? ` · 空数据：${coverageInfo.emptyLabels.join('、')}` : ''}
              </div>

              <div className="min-h-0 flex-1 overflow-auto pr-1">
                <div className="grid gap-2 sm:grid-cols-2">
                  {modules.map((module) => {
                    const checked = selectedIds.includes(module.id);
                    return (
                      <label
                        key={module.id}
                        className={cn(
                          'flex items-start gap-3 rounded-lg border px-3 py-2 text-sm transition',
                          checked ? 'border-emerald-200 bg-emerald-50/60' : 'border-border hover:bg-muted/20'
                        )}
                      >
                        <Checkbox checked={checked} onCheckedChange={() => toggleModule(module.id)} className="mt-0.5" />
                        <div>
                          <p className="font-medium">{module.label}</p>
                          {module.description ? (
                            <p className="text-xs text-muted-foreground">{module.description}</p>
                          ) : null}
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-lg border border-border/70 bg-muted/20 p-3">
                <button
                  type="button"
                  onClick={() => setHistoryOpen((prev) => !prev)}
                  className="flex w-full items-center justify-between text-sm font-medium"
                >
                  <span>{`最近对话 (${conversationTurns.length}/${MAX_CONVERSATION_TURNS})`}</span>
                  <span className="text-xs text-muted-foreground">{historyOpen ? '收起' : '展开'}</span>
                </button>
                {historyOpen ? (
                  <div className="mt-3 space-y-3 text-xs text-muted-foreground">
                    {conversationSummary ? (
                      <div className="rounded-md border border-amber-200 bg-amber-50 px-2 py-2 text-amber-900">
                        <div className="text-[11px] font-semibold uppercase text-amber-700">已压缩摘要</div>
                        <div className="mt-1 text-sm text-amber-900">
                          {truncateText(conversationSummary, 160)}
                        </div>
                      </div>
                    ) : null}
                    {conversationTurns.length > 0 ? (
                      <div className="space-y-2">
                        {conversationTurns.map((turn, index) => (
                          <div key={`${turn.createdAt}-${index}`} className="rounded-md border bg-white/80 px-2 py-2">
                            <div className="text-[12px] font-medium text-foreground">
                              {`Q${index + 1}：${truncateText(turn.user, 80)}`}
                            </div>
                            <div className="mt-1 text-[12px] text-muted-foreground">
                              {`A：${truncateText(turn.assistant, 110)}`}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-muted-foreground">暂无对话记录</p>
                    )}
                  </div>
                ) : null}
              </div>

              <div className="space-y-2">
                <div className="text-sm font-medium">补充提示</div>
                <Textarea
                  value={extraPrompt}
                  onChange={(event) => setExtraPrompt(event.target.value)}
                  placeholder="可补充你希望 AI 重点关注的角度或目标..."
                  className="min-h-[90px]"
                />
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Button onClick={handleGenerate} disabled={loading} className="gap-2">
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                    {result ? '刷新洞察' : '生成洞察'}
                  </Button>
                  <Button variant="outline" size="sm" onClick={handleCopy} disabled={!result?.text}>
                    <Copy className="mr-2 h-4 w-4" />
                    复制结果
                  </Button>
                </div>
                {result ? (
                  <div className="text-xs text-muted-foreground">
                    生成时间：{result.generatedAt} · {result.providerName} / {result.model}
                    {typeof elapsedMs === 'number' ? ` · 耗时 ${(elapsedMs / 1000).toFixed(1)}s` : ''}
                    {` · 上下文 ${conversationTurns.length}/${MAX_CONVERSATION_TURNS}`}
                  </div>
                ) : null}
                {error ? <p className="text-sm text-rose-600">{error}</p> : null}
              </div>
            </div>

            <div className="min-h-0 overflow-auto rounded-xl border bg-muted/10 p-4">
              {result?.text ? (
                <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
                  {result.text}
                </ReactMarkdown>
              ) : (
                <p className="text-sm text-muted-foreground">尚未生成洞察，请选择模块并点击生成。</p>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
