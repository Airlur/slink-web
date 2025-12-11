// src/store/auth.ts
import { create } from 'zustand';
import type { User } from '@/types/api'; // 添加 type 关键字修复导入报错

interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  user: User | null;
  isAuthenticated: boolean;
  setTokens: (accessToken: string, refreshToken: string) => void;
  setUser: (user: User) => void;
  logout: () => Promise<void>;
  initializeAuth: () => void; // 用于在应用加载时检查本地存储
}

export const useAuthStore = create<AuthState>((set) => ({
  accessToken: null,
  refreshToken: null,
  user: null,
  isAuthenticated: false,

  setTokens: (accessToken, refreshToken) => {
    localStorage.setItem('accessToken', accessToken);
    localStorage.setItem('refreshToken', refreshToken);
    set({ accessToken, refreshToken, isAuthenticated: true });
  },

  setUser: (user) => {
    localStorage.setItem('user', JSON.stringify(user));
    set({ user });
  },

  logout: async () => {
    try {
      // 动态导入以避免潜在的循环依赖
      const http = (await import('@/lib/http')).default;
      await http.post('/users/logout');
    } catch (error) {
      console.warn('后端登出失败或网络错误', error);
    } finally {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('user');
      set({ accessToken: null, refreshToken: null, user: null, isAuthenticated: false });
    }
  },

  initializeAuth: () => {
    const accessToken = localStorage.getItem('accessToken');
    const refreshToken = localStorage.getItem('refreshToken');
    const userStr = localStorage.getItem('user');
    
    // 在真实应用中，你可能会在这里验证 token 或获取用户数据
    if (accessToken && refreshToken) {
      const user = userStr ? JSON.parse(userStr) : null;
      set({ accessToken, refreshToken, user, isAuthenticated: true });
      // TODO: 如果需要，在这里获取用户个人资料，或解码 JWT 以获取基本用户信息
    }
  },
}));

// 创建 store 时初始化认证状态
useAuthStore.getState().initializeAuth();
