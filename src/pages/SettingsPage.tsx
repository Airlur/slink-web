import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { useAuthStore } from '@/store/auth';
import http from '@/lib/http';
import { toast } from 'sonner';
import { type ApiResponse } from '@/types/api';
import { useNavigate } from 'react-router-dom';
import { AiProviderSettings } from '@/components/AiProviderSettings';

// 个人资料表单 Schema
const profileSchema = z.object({
  nickname: z.string().min(2, '昵称至少2个字符').max(30, '昵称最多30个字符').optional(),
  email: z.string().email('请输入有效的邮箱').optional(),
  phone: z.string().optional(),
  avatar: z.string().optional(),
});

// 密码修改表单 Schema
const passwordSchema = z.object({
  oldPassword: z.string().min(1, '请输入当前密码'),
  newPassword: z.string().min(6, '新密码至少6个字符').regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]+$/, '密码必须包含大小写字母、数字和特殊字符'),
  confirmPassword: z.string(),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "两次输入的密码不一致",
  path: ["confirmPassword"],
});

export function SettingsPage() {
  const navigate = useNavigate();
  const { user, setUser, logout } = useAuthStore();
  
  // 个人资料 Form
  const profileForm = useForm<z.infer<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      nickname: user?.nickname || '',
      email: user?.email || '',
      phone: user?.phone || '',
      avatar: user?.avatar || '',
    },
  });

  // 密码修改 Form
  const passwordForm = useForm<z.infer<typeof passwordSchema>>({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      oldPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  const onProfileSubmit = async (values: z.infer<typeof profileSchema>) => {
    if (!user) return;
    try {
      const res = await http.put<ApiResponse>(`/users/${user.id}`, {
        nickname: values.nickname,
        // email, phone, avatar 暂不支持修改，仅 nickname
      });
      if (res.data.code === 200) {
        toast.success('个人资料已更新');
        // 更新本地 store
        setUser({ ...user, ...values } as any);
      } else {
        toast.error(res.data.message || '更新失败');
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || '更新失败');
    }
  };

  const onPasswordSubmit = async (values: z.infer<typeof passwordSchema>) => {
    if (!user) return;
    try {
      const res = await http.put<ApiResponse>(`/users/${user.id}/reset`, {
        oldPassword: values.oldPassword,
        newPassword: values.newPassword,
      });
      if (res.data.code === 200) {
        toast.success('密码已修改，请重新登录');
        await logout();
        navigate('/login');
      } else {
        toast.error(res.data.message || '修改失败');
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || '修改失败');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-medium">设置</h3>
        <p className="text-sm text-muted-foreground">
          管理您的账户设置和偏好。
        </p>
      </div>
      <Separator />
      
      <Tabs defaultValue="profile" className="space-y-4">
        <TabsList>
          <TabsTrigger value="profile">个人资料</TabsTrigger>
          <TabsTrigger value="account">账户安全</TabsTrigger>
          <TabsTrigger value="ai">AI 服务商</TabsTrigger>
        </TabsList>
        
        <TabsContent value="profile">
          <Card>
            <CardHeader>
              <CardTitle>个人资料</CardTitle>
              <CardDescription>
                更新您的公开信息。
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <Form {...profileForm}>
                <form onSubmit={profileForm.handleSubmit(onProfileSubmit)} className="space-y-4 max-w-md">
                  <FormField
                    control={profileForm.control}
                    name="avatar"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>头像 URL</FormLabel>
                        <FormControl>
                          <Input placeholder="头像链接" {...field} disabled />
                        </FormControl>
                        <FormDescription>
                          暂不支持自定义上传头像。
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={profileForm.control}
                    name="nickname"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>昵称</FormLabel>
                        <FormControl>
                          <Input placeholder="您的昵称" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={profileForm.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>邮箱</FormLabel>
                        <FormControl>
                          <Input placeholder="您的邮箱" {...field} disabled />
                        </FormControl>
                        <FormDescription>
                          邮箱暂不支持直接修改，请联系客服。
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={profileForm.control}
                    name="phone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>手机号</FormLabel>
                        <FormControl>
                          <Input placeholder="您的手机号" {...field} disabled />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button type="submit" disabled={profileForm.formState.isSubmitting}>
                    {profileForm.formState.isSubmitting ? '保存中...' : '保存更改'}
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="account">
          <Card>
            <CardHeader>
              <CardTitle>修改密码</CardTitle>
              <CardDescription>
                定期修改密码以保护账户安全。
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <Form {...passwordForm}>
                <form onSubmit={passwordForm.handleSubmit(onPasswordSubmit)} className="space-y-4 max-w-md">
                  <FormField
                    control={passwordForm.control}
                    name="oldPassword"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>当前密码</FormLabel>
                        <FormControl>
                          <Input type="password" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={passwordForm.control}
                    name="newPassword"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>新密码</FormLabel>
                        <FormControl>
                          <Input type="password" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={passwordForm.control}
                    name="confirmPassword"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>确认新密码</FormLabel>
                        <FormControl>
                          <Input type="password" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button type="submit" disabled={passwordForm.formState.isSubmitting}>
                    修改密码
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="ai">
          <AiProviderSettings />
        </TabsContent>
      </Tabs>
    </div>
  );
}
