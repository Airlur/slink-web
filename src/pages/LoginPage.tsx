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
  username: z.string().min(3, '用户名至少3个字符').max(32, '用户名最多32个字符'),
  password: z.string().min(6, '密码至少6个字符').max(32, '密码最多32个字符'),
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
      if (res.data.code === 0 && res.data.data) {
        setTokens(res.data.data.accessToken, res.data.data.refreshToken);
        setUser(res.data.data.user);
        toast.success('登录成功！');
        navigate('/dashboard'); // 重定向到仪表盘
      } else {
        toast.error(res.data.message || '登录失败，请检查用户名或密码。');
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || '登录失败，请稍后再试。');
      console.error('Login error:', error);
    }
  };

  return (
    <Card className="mx-auto max-w-sm rounded-xl">
      <CardHeader>
        <CardTitle className="text-2xl">登录</CardTitle>
        <CardDescription>
          输入您的用户名和密码以登录您的账户
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
            <FormField
              control={form.control}
              name="username"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>用户名</FormLabel>
                  <FormControl>
                    <Input placeholder="您的用户名" {...field} className="h-12 rounded-lg" />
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
                  <FormLabel>密码</FormLabel>
                  <FormControl>
                    <Input type="password" placeholder="您的密码" {...field} className="h-12 rounded-lg" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" className="w-full h-12 rounded-lg" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting ? '登录中...' : '登录'}
            </Button>
            <div className="mt-4 text-center text-sm">
              还没有账户？{' '}
              <Link to="/register" className="underline">
                注册
              </Link>
            </div>
            <div className="text-center text-sm">
              <Link to="/forgot-password" className="underline">
                忘记密码？
              </Link>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}