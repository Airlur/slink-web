// src/components/CreateEditLinkDialog.tsx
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
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { CreateShortlinkRequest, Shortlink } from '@/types/api';
import http from '@/lib/http';
import { toast } from 'sonner';

interface CreateEditLinkDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
  editingLink?: Shortlink | null;
}

const formSchema = z.object({
  originalUrl: z.string().url('请输入有效的URL').min(1, '原始链接不能为空'),
  shortCode: z.string().optional(),
  // 必须包含所有 ShortlinkExpiresIn 可能的值，包括 '90d'
  expiresIn: z.enum(['never', '1h', '24h', '7d', '30d', '90d', '1y']).default('never'),
});

export function CreateEditLinkDialog({ open, onOpenChange, onSuccess, editingLink }: CreateEditLinkDialogProps) {
  const isEditing = !!editingLink;
  const [showAdvanced, setShowAdvanced] = useState(false);

  // 显式指定泛型以确保类型安全
  const form = useForm<CreateShortlinkRequest>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      originalUrl: editingLink?.originalUrl || '',
      shortCode: editingLink?.shortCode || '',
      // 这里需要更严谨的映射，目前暂且使用 safe cast 或默认值
      expiresIn: 'never',
    },
  });

  useEffect(() => {
    if (editingLink) {
      form.reset({
        originalUrl: editingLink.originalUrl,
        shortCode: editingLink.shortCode || undefined, // undefined for optional
        expiresIn: '7d', // 这是一个假设值，实际应该从 editingLink.expireAt 计算
      });
      if (editingLink.shortCode || editingLink.expireAt) {
        setShowAdvanced(true);
      }
    } else {
      form.reset({
        originalUrl: '',
        shortCode: '',
        expiresIn: 'never',
      });
      setShowAdvanced(false);
    }
  }, [editingLink, form, open]);

  const onSubmit = async (values: CreateShortlinkRequest) => {
    try {
      if (isEditing && editingLink) {
        await http.put(`/shortlinks/${editingLink.shortCode}`, values);
        toast.success('短链接更新成功！');
      } else {
        await http.post('/shortlinks', values);
        toast.success('短链接创建成功！');
      }
      onSuccess?.();
      onOpenChange(false);
    } catch (error: any) {
      toast.error(error.response?.data?.message || (isEditing ? '更新失败' : '创建失败'));
      console.error('Error creating/editing link:', error);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg rounded-xl">
        <DialogHeader>
          <DialogTitle>{isEditing ? '编辑短链接' : '创建短链接'}</DialogTitle>
          <DialogDescription>
            {isEditing ? '修改您的短链接详情。' : '将您的长链接转化为精简短链接。'}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="originalUrl"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>原始链接</FormLabel>
                  <FormControl>
                    <Input placeholder="https://example.com/very/long/link" {...field} className="h-12 rounded-lg" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex items-center space-x-2">
              <Switch
                id="show-advanced-settings"
                checked={showAdvanced}
                onCheckedChange={setShowAdvanced}
              />
              <Label htmlFor="show-advanced-settings">高级设置</Label>
            </div>

            {showAdvanced && (
              <div className="space-y-4">
                <FormField
                  control={form.control}
                  name="shortCode"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>自定义短码 (可选)</FormLabel>
                      <FormControl>
                        <Input placeholder="例如: my-custom-link" {...field} className="h-12 rounded-lg" />
                      </FormControl>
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
                          <SelectTrigger className="h-12 rounded-lg">
                            <SelectValue placeholder="选择有效期" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="never">永不</SelectItem>
                          <SelectItem value="1h">1 小时</SelectItem>
                          <SelectItem value="24h">24 小时</SelectItem>
                          <SelectItem value="7d">7 天</SelectItem>
                          <SelectItem value="30d">30 天</SelectItem>
                          <SelectItem value="90d">90 天</SelectItem>
                          <SelectItem value="1y">1 年</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                {/* 标签输入功能暂留 */}
              </div>
            )}

            <DialogFooter>
              <Button variant="ghost" onClick={() => onOpenChange(false)} type="button">取消</Button>
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {isEditing ? (form.formState.isSubmitting ? '保存中...' : '保存更改') : (form.formState.isSubmitting ? '创建中...' : '创建短链接')}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
