// src/pages/RegisterPage.tsx
import { useState, useEffect } from 'react';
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
import http from '@/lib/http';
import { type ApiResponse, type RegisterRequest, type SendCaptchaRequest, type SendCaptchaResponse, type VerifyCaptchaRequest } from '@/types/api';
import { toast } from 'sonner';

const formSchema = z.object({
  username: z.string().min(3, '用户名至少3个字符').max(32, '用户名最多32个字符'),
  password: z.string().min(6, '密码至少6个字符').max(32, '密码最多32个字符'),
  account: z.string().email('请输入有效的邮箱地址'), // 暂时假设使用邮箱
  captcha: z.string().length(6, '验证码为6位数字'),
});

export function RegisterPage() {
  const [captchaCountdown, setCaptchaCountdown] = useState(0);
  const [canSendCaptcha, setCanSendCaptcha] = useState(true);
  const [captchaSent, setCaptchaSent] = useState(false);

  const form = useForm<RegisterRequest>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      username: '',
      password: '',
      account: '',
      captcha: '',
      type: 'email',
    },
  });

  const account = form.watch('account');

  useEffect(() => {
    let timer: ReturnType<typeof setInterval>;
    if (captchaCountdown > 0) {
      setCanSendCaptcha(false);
      timer = setInterval(() => {
        setCaptchaCountdown((prev) => prev - 1);
      }, 1000);
    } else {
      setCanSendCaptcha(true);
      setCaptchaSent(false); // 重置验证码发送状态
    }
    return () => clearInterval(timer);
  }, [captchaCountdown]);

  const sendCaptcha = async () => {
    if (!account || !z.string().email().safeParse(account).success) {
      toast.error('请输入有效的邮箱地址。');
      return;
    }
    setCanSendCaptcha(false);
    try {
      const captchaReq: SendCaptchaRequest = {
        account: account,
        scene: 'register',
        type: 'email',
      };
      const res = await http.post<ApiResponse<SendCaptchaResponse>>('/captcha/send', captchaReq);
      if (res.data.code === 0 && res.data.data) {
        setCaptchaCountdown(res.data.data.next_send_second);
        setCaptchaSent(true);
        toast.success(`验证码已发送至 ${account}`);
      } else {
        toast.error(res.data.message || '发送验证码失败。');
        setCanSendCaptcha(true);
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || '发送验证码失败，请稍后再试。');
      console.error('Send captcha error:', error);
      setCanSendCaptcha(true);
    }
  };

  const onSubmit = async (values: RegisterRequest) => {
    try {
      // 首先，验证验证码
      const verifyCaptchaReq: VerifyCaptchaRequest = {
        account: values.account,
        captcha: values.captcha,
        scene: 'register',
      };
      const verifyRes = await http.post<ApiResponse>('/captcha/verify', verifyCaptchaReq);

      if (verifyRes.data.code !== 0) {
        toast.error(verifyRes.data.message || '验证码校验失败。');
        return;
      }

      // 然后，注册用户
      const registerRes = await http.post<ApiResponse>('/register', values);
      if (registerRes.data.code === 0) {
        toast.success('注册成功！请登录。');
        form.reset(); // 清空表单
        setCaptchaCountdown(0); // 重置倒计时
        setCaptchaSent(false);
        // 可选：重定向到登录页
        // navigate('/login');
      } else {
        toast.error(registerRes.data.message || '注册失败。');
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || '注册失败，请稍后再试。');
      console.error('Register error:', error);
    }
  };

  return (
    <Card className="mx-auto max-w-sm rounded-xl">
      <CardHeader>
        <CardTitle className="text-2xl">注册</CardTitle>
        <CardDescription>
          输入您的信息以创建账户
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
              name="account"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>邮箱</FormLabel>
                  <FormControl>
                    <Input placeholder="您的邮箱" {...field} className="h-12 rounded-lg" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="captcha"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>验证码</FormLabel>
                  <div className="relative">
                    <FormControl>
                      <Input placeholder="6位验证码" {...field} className="h-12 rounded-lg pr-28" />
                    </FormControl>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full h-8 px-3"
                      onClick={sendCaptcha}
                      disabled={!canSendCaptcha || !account || !z.string().email().safeParse(account).success}
                    >
                      {captchaCountdown > 0 ? `${captchaCountdown}s 后重发` : (captchaSent ? '重新发送' : '发送验证码')}
                    </Button>
                  </div>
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
              {form.formState.isSubmitting ? '注册中...' : '注册'}
            </Button>
            <div className="mt-4 text-center text-sm">
              已有账户？{' '}
              <Link to="/login" className="underline">
                登录
              </Link>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}