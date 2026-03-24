import { useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Eye, EyeOff, GripVertical, Plus, PlugZap, RefreshCw, Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';

type AiProviderConfig = {
  id: string;
  name: string;
  baseUrl: string;
  apiKey: string;
  enabled: boolean;
  models: string[];
  defaultModel: string;
  modelDiscoverySupported?: boolean | null;
};

type ProviderStatus = 'idle' | 'testing' | 'syncing';

type AiProxyRequest = {
  targetUrl: string;
  apiKey: string;
  method?: 'GET' | 'POST';
  payload?: unknown;
};

const STORAGE_KEY = 'slink.ai.providers';
const AUTOCOMPLETE_OFF = 'new-password';

const createProviderId = () => `ai-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const normalizeBaseUrl = (value: string) => {
  const trimmed = value.trim();
  if (!trimmed) {
    return '';
  }
  const noTrailing = trimmed.replace(/\/+$/, '');
  const v1Match = noTrailing.match(/^(.*?)(\/v1)(\/.*)?$/i);
  if (v1Match) {
    return `${v1Match[1]}${v1Match[2]}`;
  }
  return noTrailing;
};

const buildPreviewUrl = (baseUrl: string) => {
  const normalized = normalizeBaseUrl(baseUrl);
  if (!normalized) {
    return '';
  }
  if (normalized.endsWith('/v1')) {
    return `${normalized}/chat/completions`;
  }
  return `${normalized}/v1/chat/completions`;
};

const buildModelsUrl = (baseUrl: string) => {
  const normalized = normalizeBaseUrl(baseUrl);
  if (!normalized) {
    return '';
  }
  if (normalized.endsWith('/models')) {
    return normalized;
  }
  if (normalized.endsWith('/v1')) {
    return `${normalized}/models`;
  }
  return `${normalized}/v1/models`;
};

const getModelGroup = (model: string) => {
  const trimmed = model.trim();
  if (!trimmed) {
    return '其他';
  }
  const parts = trimmed.split(/[-/]/).filter(Boolean);
  if (parts.length === 0) {
    return '其他';
  }
  return parts[0];
};

const getModelElementId = (providerId: string, model: string) => `model-${providerId}-${encodeURIComponent(model)}`;

const sortModels = (models: string[]) =>
  Array.from(new Set(models.map((model) => model.trim()).filter(Boolean))).sort((a, b) =>
    a.localeCompare(b, 'zh-CN', { sensitivity: 'base' })
  );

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
        id: String(item.id ?? createProviderId()),
        name: String(item.name ?? ''),
        baseUrl: String(item.baseUrl ?? ''),
        apiKey: String(item.apiKey ?? ''),
        enabled: Boolean(item.enabled ?? true),
        models: Array.isArray(item.models) ? item.models.map((model: string) => String(model)) : [],
        defaultModel: String(item.defaultModel ?? ''),
        modelDiscoverySupported:
          typeof item.modelDiscoverySupported === 'boolean' ? item.modelDiscoverySupported : null,
      }));
  } catch {
    return [];
  }
};

const saveProviders = (providers: AiProviderConfig[]) => {
  if (typeof window === 'undefined') {
    return;
  }
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(providers));
};

const extractModels = (payload: any) => {
  const candidates = Array.isArray(payload?.data) ? payload.data : Array.isArray(payload?.models) ? payload.models : [];
  const ids = candidates
    .map((item: any) => {
      if (typeof item === 'string') {
        return item;
      }
      if (typeof item?.id === 'string') {
        return item.id;
      }
      return '';
    })
    .filter((item: string): item is string => Boolean(item));
  return Array.from(new Set<string>(ids));
};

const resolveDefaultModel = (models: string[], current: string) => {
  if (models.includes(current)) {
    return current;
  }
  return models[0] ?? '';
};

const buildConnectionTestPayload = (model: string) => ({
  model,
  messages: [{ role: 'user', content: 'ping' }],
  temperature: 0,
  max_tokens: 1,
});

const extractErrorMessage = async (response: Response) => {
  const contentType = response.headers.get('content-type') ?? '';
  try {
    if (contentType.includes('application/json')) {
      const payload = await response.json();
      const message =
        payload?.error?.message ??
        payload?.error?.msg ??
        payload?.message ??
        payload?.error ??
        payload?.detail;
      if (typeof message === 'string' && message.trim()) {
        return message.trim();
      }
      return JSON.stringify(payload);
    }
    const text = await response.text();
    return text.trim();
  } catch {
    return '';
  }
};

const shouldDisableAutofill = (event: React.FocusEvent<HTMLInputElement>) => {
  const input = event.currentTarget;
  if (input.value) {
    return;
  }
  input.value = ' ';
  requestAnimationFrame(() => {
    input.value = '';
  });
};

export function AiProviderSettings() {
  const [providers, setProviders] = useState<AiProviderConfig[]>(() => loadProviders());
  const [selectedId, setSelectedId] = useState<string | null>(providers[0]?.id ?? null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [statusMap, setStatusMap] = useState<Record<string, ProviderStatus>>({});
  const [showKeyMap, setShowKeyMap] = useState<Record<string, boolean>>({});
  const [modelQuery, setModelQuery] = useState('');
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [activeGroup, setActiveGroup] = useState<string>('全部');
  const [pendingScrollId, setPendingScrollId] = useState<string | null>(null);
  const [manualModel, setManualModel] = useState('');

  useEffect(() => {
    if (providers.length === 0) {
      setSelectedId(null);
      return;
    }
    if (!selectedId || !providers.some((provider) => provider.id === selectedId)) {
      setSelectedId(providers[0].id);
    }
  }, [providers, selectedId]);


  const enabledProvidersCount = providers.filter((provider) => provider.enabled).length;
  const selectedProvider = providers.find((provider) => provider.id === selectedId) ?? null;
  const previewUrl = buildPreviewUrl(selectedProvider?.baseUrl ?? '');
  const activeStatus = selectedProvider ? statusMap[selectedProvider.id] : 'idle';

  const filteredModels = useMemo(() => {
    if (!selectedProvider) {
      return [];
    }
    const query = modelQuery.trim().toLowerCase();
    const group = activeGroup;
    const base = group === '全部' ? selectedProvider.models : selectedProvider.models.filter((model) => getModelGroup(model) === group);
    if (!query) {
      return base;
    }
    return base.filter((model) => model.toLowerCase().includes(query));
  }, [activeGroup, modelQuery, selectedProvider]);

  const groupedModels = useMemo(() => {
    const groups = new Map<string, string[]>();
    filteredModels.forEach((model) => {
      const group = getModelGroup(model);
      const list = groups.get(group) ?? [];
      list.push(model);
      groups.set(group, list);
    });
    return Array.from(groups.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [filteredModels]);

  const availableGroups = useMemo(() => {
    if (!selectedProvider) {
      return ['全部'];
    }
    const groupSet = new Set(selectedProvider.models.map((model) => getModelGroup(model)));
    return ['全部', ...Array.from(groupSet).sort((a, b) => a.localeCompare(b))];
  }, [selectedProvider]);

  useEffect(() => {
    if (!availableGroups.includes(activeGroup)) {
      setActiveGroup('全部');
    }
  }, [activeGroup, availableGroups]);

  useEffect(() => {
    if (!pendingScrollId) {
      return;
    }
    const handle = requestAnimationFrame(() => {
      const target = document.getElementById(pendingScrollId);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      setPendingScrollId(null);
    });
    return () => cancelAnimationFrame(handle);
  }, [activeGroup, groupedModels, modelQuery, pendingScrollId]);

  useEffect(() => {
    setManualModel('');
  }, [selectedId]);

  const updateProvider = (id: string, patch: Partial<AiProviderConfig>) => {
    setProviders((prev) => {
      const next = prev.map((provider) => (provider.id === id ? { ...provider, ...patch } : provider));
      saveProviders(next);
      return next;
    });
  };

  const addProvider = () => {
    const newProvider: AiProviderConfig = {
      id: createProviderId(),
      name: '',
      baseUrl: '',
      apiKey: '',
      enabled: true,
      models: [],
      defaultModel: '',
      modelDiscoverySupported: null,
    };
    setProviders((prev) => {
      const next = [...prev, newProvider];
      saveProviders(next);
      return next;
    });
    setSelectedId(newProvider.id);
  };

  const removeProvider = (id: string) => {
    const confirmed = window.confirm('确定要删除这个服务商配置吗？');
    if (!confirmed) {
      return;
    }
    setProviders((prev) => {
      const next = prev.filter((provider) => provider.id !== id);
      saveProviders(next);
      return next;
    });
    toast.success('已移除服务商配置');
  };

  const reorderProviders = (sourceId: string, targetId: string) => {
    if (sourceId === targetId) {
      return;
    }
    setProviders((prev) => {
      const sourceIndex = prev.findIndex((provider) => provider.id === sourceId);
      const targetIndex = prev.findIndex((provider) => provider.id === targetId);
      if (sourceIndex === -1 || targetIndex === -1) {
        return prev;
      }
      const next = [...prev];
      const [moved] = next.splice(sourceIndex, 1);
      next.splice(targetIndex, 0, moved);
      saveProviders(next);
      return next;
    });
  };

  const handleDragStart = (event: React.DragEvent<HTMLSpanElement>, id: string) => {
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', id);
    setDraggingId(id);
  };

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>, id: string) => {
    event.preventDefault();
    setDragOverId(id);
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>, id: string) => {
    event.preventDefault();
    const sourceId = event.dataTransfer.getData('text/plain');
    if (sourceId) {
      reorderProviders(sourceId, id);
    }
    setDraggingId(null);
    setDragOverId(null);
  };

  const handleDragEnd = () => {
    setDraggingId(null);
    setDragOverId(null);
  };

  const setStatus = (id: string, status: ProviderStatus) => {
    setStatusMap((prev) => ({ ...prev, [id]: status }));
  };

  const toggleShowKey = (id: string) => {
    setShowKeyMap((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const removeModel = (provider: AiProviderConfig, model: string) => {
    const confirmed = window.confirm(`确定要删除模型「${model}」吗？`);
    if (!confirmed) {
      return;
    }
    const nextModels = provider.models.filter((item) => item !== model);
    updateProvider(provider.id, {
      models: nextModels,
      defaultModel: resolveDefaultModel(nextModels, provider.defaultModel),
    });
  };

  const setDefaultModel = (provider: AiProviderConfig, model: string) => {
    updateProvider(provider.id, { defaultModel: model });
  };

  const toggleGroup = (group: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [group]: !prev[group] }));
  };

  const requestAiProxy = async ({ targetUrl, apiKey, method = 'POST', payload }: AiProxyRequest) => {
    const response = await fetch('/ai/proxy', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        targetUrl,
        apiKey,
        method,
        payload,
      }),
    });
    return response;
  };

  const focusDefaultModel = () => {
    if (!selectedProvider?.defaultModel) {
      return;
    }
    const model = selectedProvider.defaultModel;
    const group = getModelGroup(model);
    setModelQuery('');
    setCollapsedGroups((prev) => ({ ...prev, [group]: false }));
    setActiveGroup((current) => (current === '全部' || current === group ? current : group));
    setPendingScrollId(getModelElementId(selectedProvider.id, model));
  };

  const addManualModel = (provider: AiProviderConfig) => {
    const model = manualModel.trim();
    if (!model) {
      toast.error('请输入模型名称');
      return;
    }
    if (provider.models.includes(model)) {
      updateProvider(provider.id, {
        defaultModel: provider.defaultModel || model,
      });
      setPendingScrollId(getModelElementId(provider.id, model));
      toast.info('模型已存在，已定位到当前条目');
      return;
    }
    const nextModels = sortModels([...provider.models, model]);
    updateProvider(provider.id, {
      models: nextModels,
      defaultModel: resolveDefaultModel(nextModels, provider.defaultModel),
    });
    setManualModel('');
    setPendingScrollId(getModelElementId(provider.id, model));
    toast.success('模型已添加');
  };

  const testConnection = async (provider: AiProviderConfig) => {
    const chatUrl = buildPreviewUrl(provider.baseUrl);
    if (!chatUrl || !provider.apiKey) {
      toast.error('请先填写 Base URL 与 API Key');
      return;
    }
    const model = provider.defaultModel || provider.models[0];
    if (!model) {
      toast.error('请先手动添加模型或设置默认模型后再测试连接');
      return;
    }

    setStatus(provider.id, 'testing');
    try {
      const response = await requestAiProxy({
        targetUrl: chatUrl,
        apiKey: provider.apiKey,
        method: 'POST',
        payload: buildConnectionTestPayload(model),
      });
      if (!response.ok) {
        const message = await extractErrorMessage(response);
        throw new Error(message || `status ${response.status}`);
      }
      toast.success(`连接成功，当前测试模型：${model}`);
    } catch (error) {
      const message = error instanceof Error ? error.message : '';
      toast.error(message || '连接失败，请检查地址、密钥或模型配置');
    } finally {
      setStatus(provider.id, 'idle');
    }
  };

  const syncModels = async (provider: AiProviderConfig) => {
    const modelsUrl = buildModelsUrl(provider.baseUrl);
    if (!modelsUrl || !provider.apiKey) {
      toast.error('请先填写 Base URL 与 API Key');
      return;
    }

    setStatus(provider.id, 'syncing');
    try {
      const response = await requestAiProxy({
        targetUrl: modelsUrl,
        apiKey: provider.apiKey,
        method: 'GET',
      });
      if (!response.ok) {
        const message = await extractErrorMessage(response);
        if (response.status === 404) {
          updateProvider(provider.id, { modelDiscoverySupported: false });
          toast.error('该服务商不支持自动拉取模型，请手动维护模型列表');
          return;
        }
        throw new Error(message || `status ${response.status}`);
      }
      const payload = await response.json();
      const models = sortModels([...provider.models, ...extractModels(payload)]);

      updateProvider(provider.id, {
        models,
        defaultModel: resolveDefaultModel(models, provider.defaultModel),
        modelDiscoverySupported: true,
      });

      if (models.length === 0) {
        toast.error('未获取到模型列表，请手动填写');
      } else {
        toast.success('模型列表已更新');
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : '';
      toast.error(message || '拉取模型失败，请检查地址、密钥或服务商兼容性');
    } finally {
      setStatus(provider.id, 'idle');
    }
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>AI 服务商</CardTitle>
          <CardDescription>配置多个 OpenAI 兼容服务商，排序决定后续调用优先级。</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="text-sm text-muted-foreground">
                  已启用 {enabledProvidersCount} / {providers.length}
                </div>
                <Button
                  size="sm"
                  onClick={addProvider}
                  className="h-8 gap-1 rounded-full border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-900/70 dark:bg-emerald-950/40 dark:text-emerald-200"
                >
                  <Plus className="h-3.5 w-3.5" />
                  添加
                </Button>
              </div>

              {providers.length === 0 ? (
                <div className="rounded-lg border border-dashed bg-muted/10 p-5 text-center text-sm text-muted-foreground">
                  暂无服务商配置
                </div>
              ) : (
                <div className="space-y-2">
                  {providers.map((provider, index) => {
                    const isDragging = draggingId === provider.id;
                    const isDragOver = dragOverId === provider.id && draggingId !== provider.id;
                    const isSelected = provider.id === selectedId;
                    return (
                      <div
                        key={provider.id}
                        onDragOver={(event) => handleDragOver(event, provider.id)}
                        onDrop={(event) => handleDrop(event, provider.id)}
                        className={cn(
                          'rounded-lg transition',
                          isSelected
                            ? 'bg-emerald-100/80 text-foreground dark:bg-emerald-900/30'
                            : 'hover:bg-muted/30',
                          isDragOver ? 'bg-emerald-200/70 dark:bg-emerald-900/40' : '',
                          isDragging ? 'opacity-60' : ''
                        )}
                      >
                        <button
                          type="button"
                          className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left"
                          onClick={() => setSelectedId(provider.id)}
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <span
                              className="flex h-8 w-8 items-center justify-center rounded-md border text-muted-foreground hover:text-foreground"
                              draggable
                              onDragStart={(event) => handleDragStart(event, provider.id)}
                              onDragEnd={handleDragEnd}
                              aria-label="拖拽排序"
                            >
                              <GripVertical className="h-4 w-4" />
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium">{provider.name || `服务商 ${index + 1}`}</p>
                              <p className="truncate text-xs text-muted-foreground">
                                {provider.baseUrl || '未填写 Base URL'}
                              </p>
                            </div>
                          </div>
                          <div onClick={(event) => event.stopPropagation()} className="flex items-center gap-2">
                            <Switch
                              checked={provider.enabled}
                              onCheckedChange={(checked) => updateProvider(provider.id, { enabled: checked })}
                              className="data-[state=checked]:bg-emerald-500 data-[state=unchecked]:bg-emerald-200/60"
                            />
                          </div>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="space-y-4 border-l border-border pl-6">
              {!selectedProvider ? (
                <div className="rounded-lg border border-dashed bg-muted/10 p-6 text-center text-sm text-muted-foreground">
                  请选择或添加服务商以配置详情
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-end justify-between gap-3">
                    <div className="min-w-[200px] max-w-[320px] flex-1">
                      <Label htmlFor={`name-${selectedProvider.id}`} className="text-xs text-muted-foreground">
                        当前服务商
                      </Label>
                      <Input
                        id={`name-${selectedProvider.id}`}
                        value={selectedProvider.name}
                        onChange={(event) => updateProvider(selectedProvider.id, { name: event.target.value })}
                        placeholder="服务商名称（如 OpenAI、MiniMax）"
                        autoComplete={AUTOCOMPLETE_OFF}
                        onFocus={shouldDisableAutofill}
                        className="mt-1"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        onClick={() => removeProvider(selectedProvider.id)}
                        className="h-8 gap-1 rounded-full border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 dark:border-rose-900/70 dark:bg-rose-950/40 dark:text-rose-200"
                      >
                        <Trash2 className="h-4 w-4" />
                        删除
                      </Button>
                      <div className="flex h-8 items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 text-xs text-emerald-700 dark:border-emerald-900/70 dark:bg-emerald-950/40 dark:text-emerald-200">
                        <Switch
                          checked={selectedProvider.enabled}
                          onCheckedChange={(checked) => updateProvider(selectedProvider.id, { enabled: checked })}
                          className="data-[state=checked]:bg-emerald-500 data-[state=unchecked]:bg-emerald-200/60"
                        />
                        {selectedProvider.enabled ? '已启用' : '已停用'}
                      </div>
                    </div>
                  </div>

                  <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                    <div className="space-y-2">
                      <Label htmlFor={`baseUrl-${selectedProvider.id}`}>API Base URL</Label>
                      <Input
                        id={`baseUrl-${selectedProvider.id}`}
                        placeholder="https://api.openai.com"
                        value={selectedProvider.baseUrl}
                        onChange={(event) =>
                          updateProvider(selectedProvider.id, {
                            baseUrl: event.target.value,
                            modelDiscoverySupported: null,
                          })
                        }
                        autoComplete={AUTOCOMPLETE_OFF}
                        onFocus={shouldDisableAutofill}
                      />
                      {previewUrl ? (
                        <p className="text-xs text-muted-foreground">预览：{previewUrl}</p>
                      ) : (
                        <p className="text-xs text-muted-foreground">预览：{`{baseUrl}`}/v1/chat/completions</p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor={`apiKey-${selectedProvider.id}`}>API Key</Label>
                      <div className="flex gap-2">
                        <Input
                          id={`apiKey-${selectedProvider.id}`}
                          type={showKeyMap[selectedProvider.id] ? 'text' : 'password'}
                          placeholder="sk-..."
                          value={selectedProvider.apiKey}
                          onChange={(event) => updateProvider(selectedProvider.id, { apiKey: event.target.value })}
                          autoComplete={AUTOCOMPLETE_OFF}
                          onFocus={shouldDisableAutofill}
                        />
                        <Button variant="outline" size="icon" onClick={() => toggleShowKey(selectedProvider.id)}>
                          {showKeyMap[selectedProvider.id] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </Button>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      size="sm"
                      onClick={() => testConnection(selectedProvider)}
                      disabled={activeStatus === 'testing' || activeStatus === 'syncing'}
                      className="gap-1 rounded-full border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-900/70 dark:bg-emerald-950/40 dark:text-emerald-200"
                    >
                      <PlugZap className="h-3.5 w-3.5" />
                      {activeStatus === 'testing' ? '测试中...' : '测试连接'}
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => syncModels(selectedProvider)}
                      disabled={activeStatus === 'testing' || activeStatus === 'syncing'}
                      className="gap-1 rounded-full border border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100 dark:border-sky-900/70 dark:bg-sky-950/40 dark:text-sky-200"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      {activeStatus === 'syncing' ? '拉取中...' : '拉取模型'}
                    </Button>
                  </div>

                  {selectedProvider.modelDiscoverySupported === false ? (
                    <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-700">
                      该服务商不支持自动拉取模型，请手动维护模型列表。
                    </div>
                  ) : null}

                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-3">
                      <Label>模型列表</Label>
                      <div className="relative w-[200px]">
                        <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                          value={modelQuery}
                          onChange={(event) => setModelQuery(event.target.value)}
                          placeholder="搜索模型..."
                          className="pl-9"
                          autoComplete={AUTOCOMPLETE_OFF}
                          onFocus={shouldDisableAutofill}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={focusDefaultModel}
                        disabled={!selectedProvider.defaultModel}
                        className={cn(
                          'flex items-center gap-2 rounded-full border px-3 py-1 text-xs transition',
                          selectedProvider.defaultModel
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            : 'border-border bg-muted/30 text-muted-foreground cursor-default'
                        )}
                      >
                        <span
                          className={cn(
                            'h-2 w-2 rounded-full',
                            selectedProvider.defaultModel ? 'bg-emerald-500' : 'bg-muted-foreground/40'
                          )}
                        />
                        <span className="max-w-[200px] truncate">
                          {selectedProvider.defaultModel || '未设置默认模型'}
                        </span>
                      </button>
                      <div className="flex min-w-[260px] flex-1 items-center gap-2">
                        <Input
                          value={manualModel}
                          onChange={(event) => setManualModel(event.target.value)}
                          placeholder="手动添加模型，如 LongCat-Flash-Chat"
                          autoComplete={AUTOCOMPLETE_OFF}
                          onFocus={shouldDisableAutofill}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter') {
                              event.preventDefault();
                              addManualModel(selectedProvider);
                            }
                          }}
                        />
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => addManualModel(selectedProvider)}
                          className="gap-1 rounded-full border border-violet-200 bg-violet-50 text-violet-700 hover:bg-violet-100 dark:border-violet-900/70 dark:bg-violet-950/40 dark:text-violet-200"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          添加模型
                        </Button>
                      </div>
                    </div>
                    <div className="flex flex-nowrap items-center gap-2 overflow-x-auto pb-1">
                      {availableGroups.map((group) => (
                        <Button
                          key={group}
                          type="button"
                          size="sm"
                          variant={activeGroup === group ? 'default' : 'outline'}
                          onClick={() => setActiveGroup(group)}
                          className={cn(
                            'h-7 rounded-full px-3 text-xs',
                            activeGroup === group
                              ? 'bg-emerald-500 text-white hover:bg-emerald-600'
                              : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                          )}
                        >
                          {group}
                        </Button>
                      ))}
                    </div>
                    <div className="rounded-xl border bg-muted/40 p-3">
                      {selectedProvider.models.length === 0 ? (
                        <div className="text-sm text-muted-foreground">
                          {selectedProvider.modelDiscoverySupported === false
                            ? '该服务商不支持自动拉取模型，请手动维护模型列表。'
                            : '暂无模型，请先拉取模型列表或手动添加。'}
                        </div>
                      ) : filteredModels.length === 0 ? (
                        <div className="text-sm text-muted-foreground">未找到匹配模型。</div>
                      ) : (
                        <div className="max-h-80 space-y-3 overflow-auto pr-1">
                          {groupedModels.map(([group, models]) => {
                            const isAllGroups = activeGroup === '全部';
                            const collapsed = isAllGroups ? (collapsedGroups[group] ?? false) : false;
                            return (
                              <div key={group} className="rounded-lg border bg-muted/50">
                                <button
                                  type="button"
                                  onClick={isAllGroups ? () => toggleGroup(group) : undefined}
                                  className={cn(
                                    'flex w-full items-center justify-between gap-2 px-3 py-2 text-sm font-medium',
                                    !isAllGroups ? 'cursor-default' : ''
                                  )}
                                >
                                  <span className="flex items-center gap-2">
                                    {isAllGroups ? (
                                      collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />
                                    ) : null}
                                    {group}
                                    <Badge variant="outline">{models.length}</Badge>
                                  </span>
                                </button>
                                {!collapsed ? (
                                  <div className="space-y-2 px-3 pb-3">
                                    {models.map((model) => {
                                      const isDefault = selectedProvider.defaultModel === model;
                                      return (
                                        <div
                                          key={model}
                                          id={getModelElementId(selectedProvider.id, model)}
                                          className="flex items-center justify-between rounded-md border bg-background px-3 py-2 text-sm"
                                        >
                                          <button
                                            type="button"
                                            onClick={() => setDefaultModel(selectedProvider, model)}
                                            className="flex min-w-0 items-center gap-2 text-left"
                                          >
                                            <span
                                              className={cn(
                                                'h-2 w-2 rounded-full',
                                                isDefault ? 'bg-emerald-500' : 'bg-muted-foreground/40'
                                              )}
                                            />
                                            <span className="truncate">{model}</span>
                                            {isDefault ? (
                                              <Badge className="ml-2 rounded-full border border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/70 dark:bg-emerald-950/40 dark:text-emerald-200">
                                                默认
                                              </Badge>
                                            ) : null}
                                          </button>
                                          <Button
                                            size="icon"
                                            variant="ghost"
                                            onClick={() => removeModel(selectedProvider, model)}
                                            className="h-8 w-8 rounded-full bg-rose-50 text-rose-600 hover:bg-rose-100"
                                          >
                                            <Trash2 className="h-4 w-4" />
                                          </Button>
                                        </div>
                                      );
                                    })}
                                  </div>
                                ) : null}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
