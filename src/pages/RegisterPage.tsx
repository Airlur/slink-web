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
import http from '@/lib/http';
import { type ApiResponse, type RegisterRequest, type SendCaptchaRequest, type SendCaptchaResponse } from '@/types/api';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';

const formSchema = z.object({
  username: z.string().min(3, '用户名至少3个字符').max(32, '用户名最多32个字符'),
  account: z.string().email('请输入有效的邮箱地址'), // 暂时假设使用邮箱
  password: z.string().min(6, '密码至少6个字符').max(32, '密码最多32个字符'),
  confirmPassword: z.string(),
  captcha: z.string().length(6, '验证码为6位数字'),
}).refine((data) => data.password === data.confirmPassword, {
  message: "两次输入的密码不一致",
  path: ["confirmPassword"],
});

type ExtendedRegisterRequest = z.infer<typeof formSchema>;

export function RegisterPage() {
  const navigate = useNavigate();
  const [captchaCountdown, setCaptchaCountdown] = useState(0);
  const [canSendCaptcha, setCanSendCaptcha] = useState(true);
  const [captchaSent, setCaptchaSent] = useState(false);

  const form = useForm<ExtendedRegisterRequest>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      username: '',
      account: '',
      password: '',
      confirmPassword: '',
      captcha: '',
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
      // 兼容 code 200 或 0
      if (res.data.code === 200 || res.data.code === 0) {
        // 部分后端接口返回数据可能直接在 data 中，也可能在 data.data 中，做兼容处理
        const expireSecond = res.data.data?.next_send_second || 60; 
        setCaptchaCountdown(expireSecond);
        setCaptchaSent(true);
        toast.success(res.data.message || `验证码已发送至 ${account}`);
      } else {
        toast.error(res.data.message || '发送验证码失败。');
        setCanSendCaptcha(true);
      }
    } catch (error: any) {
      const errorMsg = error.response?.data?.message || '发送验证码失败，请稍后再试。';
      toast.error(errorMsg);
      console.error('Send captcha error:', error);
      setCanSendCaptcha(true);
    }
  };

  const onSubmit = async (values: ExtendedRegisterRequest) => {
    try {
      // 构造符合后端 RegisterRequest 接口的数据 (移除 confirmPassword)
      const registerData: RegisterRequest = {
        username: values.username,
        password: values.password,
        account: values.account,
        captcha: values.captcha,
        type: 'email', // 默认类型
      };

      // 注意：直接调用注册接口，后端应负责验证码校验逻辑，无需前端先调 verify
      const registerRes = await http.post<ApiResponse>('/register', registerData);
      
      if (registerRes.data.code === 200 || registerRes.data.code === 0) {
        toast.success(registerRes.data.message || '注册成功！请登录。');
        form.reset(); 
        setCaptchaCountdown(0);
        setCaptchaSent(false);
        navigate('/login');
      } else {
        toast.error(registerRes.data.message || '注册失败。');
      }
    } catch (error: any) {
      const errorMsg = error.response?.data?.message || '注册失败，请稍后再试。';
      toast.error(errorMsg);
      console.error('Register error:', error);
    }
  };

  return (
    <div className="w-full">
      <div className="flex flex-col space-y-2 text-center mb-8">
        <h1 className="text-2xl font-semibold tracking-tight">创建账户</h1>
        <p className="text-sm text-muted-foreground">
          输入您的信息以开始使用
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
            name="account"
            render={({ field }) => (
              <FormItem>
                <FormLabel>邮箱</FormLabel>
                <FormControl>
                  <Input placeholder="您的邮箱" {...field} className="h-11 rounded-md" />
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
                  <Input type="password" placeholder="您的密码" {...field} className="h-11 rounded-md" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="confirmPassword"
            render={({ field }) => (
              <FormItem>
                <FormLabel>确认密码</FormLabel>
                <FormControl>
                  <Input type="password" placeholder="再次输入密码" {...field} className="h-11 rounded-md" />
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
                    <Input placeholder="6位验证码" {...field} className="h-11 rounded-md pr-32" />
                  </FormControl>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-1 top-1/2 -translate-y-1/2 rounded-md h-9 px-3 text-xs font-normal"
                    onClick={sendCaptcha}
                    disabled={!canSendCaptcha || !account || !z.string().email().safeParse(account).success}
                  >
                    {captchaCountdown > 0 ? `${captchaCountdown}s 后重发` : (captchaSent ? '重新发送' : '获取验证码')}
                  </Button>
                </div>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button type="submit" className="w-full h-11 rounded-md mt-2" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? '注册中...' : '注册'}
          </Button>
          <div className="mt-4 text-center text-sm text-muted-foreground">
            已有账户？{' '}
            <Link to="/login" className="underline underline-offset-4 hover:text-primary">
              登录
            </Link>
          </div>
        </form>
      </Form>
    </div>
  );
}
