// src/pages/LandingPage.tsx
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ArrowRight, Copy } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Link } from 'react-router-dom';
import http from '@/lib/http'; // 引入 axios 实例
import type { CreateShortlinkRequest, Shortlink, ApiResponse } from '@/types/api';
import { toast } from 'sonner';

export function LandingPage() {
  const [longLink, setLongLink] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [shortCode, setShortCode] = useState('');
  const [expiresIn, setExpiresIn] = useState('never'); // 'never', '1h', '24h', '7d', '30d', '1y'
  const [generatedLink, setGeneratedLink] = useState<Shortlink | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleShortenLink = async () => {
    setIsLoading(true);
    setError(null);
    setGeneratedLink(null); // 清除之前的生成结果

    if (!longLink) {
      setError('请输入长链接。');
      setIsLoading(false);
      return;
    }

    try {
      const requestBody: CreateShortlinkRequest = {
        originalUrl: longLink,
      };
      if (showAdvanced) {
        if (shortCode) requestBody.shortCode = shortCode;
        if (expiresIn !== 'never') requestBody.expiresIn = expiresIn as any; // 暂时转换类型以绕过严格检查
      }

      const response = await http.post<ApiResponse<Shortlink>>('/shortlinks', requestBody);

      // console.log('API Response:', response.data); // Debug logging

      // 放宽判断逻辑：只要有 data 字段且不为空，或者 code 为 0，都视为成功
      if (response.data && (response.data.code === 0 || response.data.data)) {
        // 优先取 response.data.data，如果不存在则尝试直接取 response.data (兼容某些直接返回对象的接口)
        const linkData = response.data.data || (response.data as unknown as Shortlink);
        
        if (linkData && linkData.shortUrl) {
          setGeneratedLink(linkData);
          toast.success('短链接生成成功！');
          setError(null); // 确保清除错误状态
        } else {
          // 数据结构不符合预期
          throw new Error('返回数据格式错误，缺少 shortUrl');
        }
      } else {
        setError(response.data.message || '短链接生成失败。');
        toast.error(response.data.message || '短链接生成失败。');
      }
    } catch (err: any) {
      console.error('Failed to shorten link:', err);
      setError(err.response?.data?.message || '服务器错误，请稍后再试。');
      toast.error(err.response?.data?.message || '服务器错误，请稍后再试。');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = () => {
    if (generatedLink?.shortUrl) {
      navigator.clipboard.writeText(generatedLink.shortUrl);
      toast.success('短链接已复制到剪贴板！');
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 pb-20 pt-16 text-center">
      <h1 className="mb-4 text-5xl font-bold tracking-tight text-foreground lg:text-7xl">
        <span className="bg-gradient-to-r from-primary to-blue-500 bg-clip-text text-transparent">SLINK</span> 让分享更简单
      </h1>
      <p className="mb-8 max-w-xl text-lg text-muted-foreground lg:text-xl">
        立即将您的长链接转化为精简、易分享的短链接，并开始追踪点击数据。
      </p>

      {/* 巨型输入框 (Magic Input) */}
      <div className="relative mx-auto w-full max-w-2xl">
        <Input
          type="url"
          placeholder="在此粘贴您的长链接..."
          className="h-14 w-full rounded-full border border-input bg-white pr-28 text-base shadow-sm transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 dark:bg-zinc-950 lg:h-16 lg:text-lg"
          value={longLink}
          onChange={(e) => { setLongLink(e.target.value); setError(null); setGeneratedLink(null); }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleShortenLink();
          }}
          disabled={isLoading}
        />
        <Button
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full px-6 py-2 transition-transform duration-200 active:scale-95 lg:px-8 lg:py-3"
          onClick={handleShortenLink}
          disabled={isLoading || !longLink}
        >
          {isLoading ? '生成中...' : 'Shorten'}
          <ArrowRight className="ml-2 h-5 w-5" />
        </Button>
      </div>

      {error && <p className="mt-4 text-sm text-destructive">{error}</p>}

      {/* 高级设置 */}
      <div className="mt-6 flex items-center space-x-2">
        <Switch
          id="advanced-settings"
          checked={showAdvanced}
          onCheckedChange={setShowAdvanced}
        />
        <Label htmlFor="advanced-settings">高级设置</Label>
      </div>

      <AnimatePresence>
        {showAdvanced && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3 }}
            className="mt-6 w-full max-w-2xl space-y-4 overflow-hidden"
          >
            <Input
              type="text"
              placeholder="自定义短码 (可选)"
              className="h-12 rounded-lg border border-input bg-white dark:bg-zinc-950"
              value={shortCode}
              onChange={(e) => setShortCode(e.target.value)}
              disabled={isLoading}
            />
            <Select onValueChange={(val) => setExpiresIn(val)} value={expiresIn} disabled={isLoading}>
              <SelectTrigger className="h-12 rounded-lg border border-input bg-white dark:bg-zinc-950">
                <SelectValue placeholder="有效期" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="never">永不</SelectItem>
                <SelectItem value="1h">1 小时</SelectItem>
                <SelectItem value="24h">24 小时</SelectItem>
                <SelectItem value="7d">7 天</SelectItem>
                <SelectItem value="30d">30 天</SelectItem>
                <SelectItem value="1y">1 年</SelectItem>
              </SelectContent>
            </Select>
            {/* 标签输入功能较复杂，暂时占位 */}
            <Input
              type="text"
              placeholder="标签 (回车添加，登录后可用)"
              className="h-12 rounded-lg border border-input bg-white dark:bg-zinc-950"
              disabled
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* 结果展示卡片 */}
      <AnimatePresence>
        {generatedLink && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 50, scale: 0.8 }}
            transition={{ duration: 0.4, type: "spring", damping: 10, stiffness: 100 }}
            className="mt-10 w-full max-w-xl"
          >
            <Card className="rounded-xl border border-zinc-200/50 bg-white/70 shadow-lg backdrop-blur-md dark:border-zinc-800/50 dark:bg-zinc-900/70">
              <CardHeader>
                <CardTitle className="text-xl">短链接已生成！</CardTitle>
                <CardDescription>您的链接已准备就绪，可以分享了。</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between rounded-md bg-muted p-3">
                  <p className="font-mono text-base font-semibold text-primary">{generatedLink.shortUrl}</p>
                  <Button variant="ghost" size="icon" onClick={handleCopy}>
                    <Copy className="h-5 w-5" />
                  </Button>
                </div>
                <p className="text-sm text-muted-foreground truncate">
                  原始链接: {generatedLink.originalUrl}
                </p>
                {/* 模糊统计图预览 */}
                <div className="relative rounded-lg border border-zinc-200/50 bg-zinc-100/50 p-4 dark:border-zinc-800/50 dark:bg-zinc-800/50">
                  <div className="absolute inset-0 z-10 flex items-center justify-center backdrop-blur-sm">
                    <span className="text-sm font-medium text-muted-foreground">登录后查看详细数据</span>
                  </div>
                  <div className="h-24 w-full bg-gradient-to-r from-blue-400 to-green-300 blur-lg opacity-50"></div>
                </div>
              </CardContent>
              <CardFooter className="justify-center text-sm text-muted-foreground">
                想要自定义此链接或跟踪点击？
                <Link to="/login" className="ml-1 font-medium text-primary hover:underline">
                  登录
                </Link>
              </CardFooter>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}