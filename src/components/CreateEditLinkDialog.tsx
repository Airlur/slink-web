import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import type { CreateShortlinkRequest, Shortlink, SetShareInfoRequest } from '@/types/api';
import http from '@/lib/http';
import { toast } from 'sonner';
import { Globe, Share2 } from 'lucide-react';

interface CreateEditLinkDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
  editingLink?: Shortlink | null;
}

// 组合 Schema: 基础创建 + 分享信息
const formSchema = z.object({
  originalUrl: z.string().url('请输入有效的URL').min(1, '原始链接不能为空'),
  shortCode: z.string().optional(),
  expiresIn: z.enum(['never', '1h', '24h', '7d', '30d', '90d', '1y']).default('never'),
  // Share Info
  shareTitle: z.string().optional(),
  shareDesc: z.string().optional(),
  shareImage: z.string().optional(), 
});

type FormValues = z.infer<typeof formSchema>;

export function CreateEditLinkDialog({ open, onOpenChange, onSuccess, editingLink }: CreateEditLinkDialogProps) {
  const isEditing = !!editingLink;
  const [activeTab, setActiveTab] = useState("general");

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      originalUrl: '',
      shortCode: '',
      expiresIn: 'never',
      shareTitle: '',
      shareDesc: '',
      shareImage: '',
    },
  });

  // Watch values for preview
  const shareValues = form.watch(['shareTitle', 'shareDesc', 'shareImage', 'originalUrl']);
  const [previewTitle, previewDesc, previewImage, originalUrl] = shareValues;

  useEffect(() => {
    if (editingLink) {
      form.reset({
        originalUrl: editingLink.originalUrl,
        shortCode: editingLink.shortCode || '',
        expiresIn: 'never', // 暂无法从 expireAt 反推 enum，保持默认
        shareTitle: editingLink.share?.title || '',
        shareDesc: editingLink.share?.desc || '',
        shareImage: editingLink.share?.image || '',
      });
    } else {
      form.reset({
        originalUrl: '',
        shortCode: '',
        expiresIn: 'never',
        shareTitle: '',
        shareDesc: '',
        shareImage: '',
      });
    }
    setActiveTab("general");
  }, [editingLink, form, open]);

  const onSubmit = async (values: FormValues) => {
    try {
      let shortCode = editingLink?.shortCode;

      // 1. 创建或更新短链接
      if (isEditing && shortCode) {
        await http.put(`/shortlinks/${shortCode}`, {
          originalUrl: values.originalUrl,
          // shortCode 和 expiresIn 在 PUT 中可能受限，视后端实现而定
          expiresIn: values.expiresIn as any, 
        });
      } else {
        const res = await http.post('/shortlinks', {
          originalUrl: values.originalUrl,
          shortCode: values.shortCode || undefined,
          expiresIn: values.expiresIn as any,
        });
        if (res.data.code === 0) { // 假设 code 0 是成功
           shortCode = res.data.data.shortCode;
        }
      }

      // 2. 更新分享信息 (如果填写了)
      // 注意：如果是创建，需要拿到 shortCode 才能调 share 接口。
      // 如果后端 POST /shortlinks 支持直接带 share 更好，但根据文档需分开调用。
      if (shortCode && (values.shareTitle || values.shareDesc || values.shareImage)) {
         await http.put(`/shortlinks/${shortCode}/share`, {
           shareTitle: values.shareTitle,
           shareDesc: values.shareDesc,
           shareImage: values.shareImage,
         });
      }

      toast.success(isEditing ? '短链接更新成功！' : '短链接创建成功！');
      onSuccess?.();
      onOpenChange(false);
    } catch (error: any) {
      toast.error(error.response?.data?.message || (isEditing ? '更新失败' : '创建失败'));
      console.error('Error creating/editing link:', error);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl rounded-xl p-0 gap-0 overflow-hidden">
        <div className="p-6 pb-2">
          <DialogHeader>
            <DialogTitle>{isEditing ? '编辑短链接' : '创建短链接'}</DialogTitle>
            <DialogDescription>
              配置链接跳转规则及社交分享外观。
            </DialogDescription>
          </DialogHeader>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <div className="border-b px-6">
                <TabsList className="bg-transparent h-10 p-0 space-x-6">
                  <TabsTrigger 
                    value="general" 
                    className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-10 px-0 font-medium"
                  >
                    基础设置
                  </TabsTrigger>
                  <TabsTrigger 
                    value="share" 
                    className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-10 px-0 font-medium"
                  >
                    社交分享 (OG)
                  </TabsTrigger>
                </TabsList>
              </div>

              <div className="p-6 min-h-[300px]">
                <TabsContent value="general" className="space-y-4 mt-0">
                  <FormField
                    control={form.control}
                    name="originalUrl"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>原始链接 <span className="text-red-500">*</span></FormLabel>
                        <FormControl>
                          <Input placeholder="https://example.com/very/long/link" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="shortCode"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>自定义短码 (可选)</FormLabel>
                          <FormControl>
                            <div className="flex items-center">
                               <span className="text-sm text-muted-foreground bg-muted px-3 h-10 flex items-center rounded-l-md border border-r-0">/</span>
                               <Input placeholder="my-link" {...field} className="rounded-l-none" />
                            </div>
                          </FormControl>
                          <FormDescription>留空则自动生成随机码</FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="expiresIn"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>有效期</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="选择有效期" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="never">永不过期</SelectItem>
                              <SelectItem value="1h">1 小时后</SelectItem>
                              <SelectItem value="24h">24 小时后</SelectItem>
                              <SelectItem value="7d">7 天后</SelectItem>
                              <SelectItem value="30d">30 天后</SelectItem>
                              <SelectItem value="90d">90 天后</SelectItem>
                              <SelectItem value="1y">1 年后</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </TabsContent>

                <TabsContent value="share" className="mt-0">
                  <div className="flex flex-col md:flex-row gap-6">
                    {/* 左侧表单 */}
                    <div className="flex-1 space-y-4">
                      <FormField
                        control={form.control}
                        name="shareTitle"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>分享标题</FormLabel>
                            <FormControl>
                              <Input placeholder="例如：限时特惠活动" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="shareDesc"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>分享描述</FormLabel>
                            <FormControl>
                              <Textarea placeholder="简要描述链接内容..." className="resize-none h-20" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="shareImage"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>预览图片 URL</FormLabel>
                            <FormControl>
                              <Input placeholder="https://..." {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    {/* 右侧预览 */}
                    <div className="w-full md:w-[280px] shrink-0">
                      <Label className="mb-2 block">预览效果</Label>
                      <div className="rounded-lg border bg-card text-card-foreground shadow-sm overflow-hidden">
                        {previewImage ? (
                          <img src={previewImage} alt="Preview" className="w-full aspect-[1.91/1] object-cover" />
                        ) : (
                          <div className="w-full aspect-[1.91/1] bg-muted flex items-center justify-center text-muted-foreground text-xs">
                            <Share2 className="h-8 w-8 opacity-20" />
                          </div>
                        )}
                        <div className="p-3 bg-zinc-50 dark:bg-zinc-900">
                          <p className="text-xs font-semibold line-clamp-1">{previewTitle || '链接标题'}</p>
                          <p className="text-[10px] text-muted-foreground line-clamp-2 mt-1">{previewDesc || '这里显示链接描述...'}</p>
                          <p className="text-[9px] text-muted-foreground uppercase mt-2 opacity-70">
                            {(() => {
                              try {
                                return originalUrl ? new URL(originalUrl).hostname : 'EXAMPLE.COM';
                              } catch {
                                return 'EXAMPLE.COM';
                              }
                            })()}
                          </p>
                        </div>
                      </div>
                      <p className="text-[10px] text-muted-foreground mt-2 text-center">
                        * 实际显示效果可能因平台而异
                      </p>
                    </div>
                  </div>
                </TabsContent>
              </div>

              <div className="p-6 pt-2 border-t bg-muted/20 flex justify-end gap-2">
                <Button variant="ghost" onClick={() => onOpenChange(false)} type="button">取消</Button>
                <Button type="submit" disabled={form.formState.isSubmitting}>
                  {isEditing ? '保存修改' : '立即创建'}
                </Button>
              </div>
            </Tabs>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}