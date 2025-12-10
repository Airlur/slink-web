// src/pages/LoginPage.tsx
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuthStore } from '@/store/auth';
import http from '@/lib/http';
import type { ApiResponse, LoginRequest, LoginResponse } from '@/types/api';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';

const formSchema = z.object({
  username: z.string().min(1, '请输入用户名').max(32, '用户名最多32个字符'), // 登录移除最小3字符限制
  password: z.string()
    .min(6, '密码至少6个字符')
    .max(32, '密码最多32个字符')
    // 登录时通常不强制校验密码复杂度，只校验长度，以免暴露规则或阻碍旧密码用户
    // 如果必须校验，取消下面注释
    // .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]+$/, '密码必须包含大小写字母、数字和特殊字符'),
});

export function LoginPage() {
  const navigate = useNavigate();
  const { setTokens, setUser } = useAuthStore();
  const form = useForm<LoginRequest>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      username: '',
      password: '',
    },
  });

  const onSubmit = async (values: LoginRequest) => {
    try {
      const res = await http.post<ApiResponse<LoginResponse>>('/login', values);
      // 严格检查 code 200
      if (res.data.code === 200) { 
        setTokens(res.data.data.accessToken, res.data.data.refreshToken);
        setUser(res.data.data.user);
        toast.success(res.data.message || '登录成功！');
        navigate('/dashboard');
      } else {
        toast.error(res.data.message || '登录失败，请检查用户名或密码。');
      }
    } catch (error: any) {
      const errorMsg = error.response?.data?.message || '登录失败，请稍后再试。';
      toast.error(errorMsg);
      console.error('Login error:', error);
    }
  };

  return (
    <div className="w-full"> {/* 移除 Card 包装，使用纯净布局或保持统一宽度 */}
      <div className="flex flex-col space-y-2 text-center mb-8">
        <h1 className="text-2xl font-semibold tracking-tight">登录账户</h1>
        <p className="text-sm text-muted-foreground">
          输入您的用户名和密码以继续
        </p>
      </div>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
          <FormField
            control={form.control}
            name="username"
            render={({ field }) => (
              <FormItem>
                <FormLabel>用户名</FormLabel>
                <FormControl>
                  <Input placeholder="您的用户名" {...field} className="h-11 rounded-md" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <div className="flex items-center justify-between">
                  <FormLabel>密码</FormLabel>
                  <Link to="/forgot-password" className="text-xs text-muted-foreground underline-offset-4 hover:underline">
                    忘记密码？
                  </Link>
                </div>
                <FormControl>
                  <Input type="password" placeholder="您的密码" {...field} className="h-11 rounded-md" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button type="submit" className="w-full h-11 rounded-md mt-2" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? '登录中...' : '登录'}
          </Button>
          <div className="mt-4 text-center text-sm text-muted-foreground">
            还没有账户？{' '}
            <Link to="/register" className="underline underline-offset-4 hover:text-primary">
              立即注册
            </Link>
          </div>
        </form>
      </Form>
    </div>
  );
}
