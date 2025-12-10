// src/lib/react-query.ts
import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false, // 阻止窗口聚焦时自动刷新
      retry: 2, // 失败查询重试两次
      staleTime: 1000 * 60 * 5, // 数据 5 分钟内视为新鲜
    },
    mutations: {
      // 可以在这里放置通用的变更选项
    },
  },
});