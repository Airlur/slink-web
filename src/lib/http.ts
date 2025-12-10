// src/lib/http.ts
import axios, { type AxiosInstance, type AxiosError, type InternalAxiosRequestConfig, type AxiosResponse } from 'axios';
import { useAuthStore } from '@/store/auth';

// 优先使用环境变量中的 API 地址，默认为 /api/v1
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

const http: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000, // 超时时间 10 秒
  headers: {
    'Content-Type': 'application/json',
  },
});

// 请求拦截器
http.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = useAuthStore.getState().accessToken || localStorage.getItem('accessToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error: AxiosError) => {
    return Promise.reject(error);
  }
);

// 简单的下划线转驼峰工具函数
function toCamelCase(obj: any): any {
  if (Array.isArray(obj)) {
    return obj.map(v => toCamelCase(v));
  } else if (obj !== null && typeof obj === 'object') {
    return Object.keys(obj).reduce((result, key) => {
      const camelKey = key.replace(/_([a-z])/g, (g) => g[1].toUpperCase());
      result[camelKey] = toCamelCase(obj[key]);
      return result;
    }, {} as any);
  }
  return obj;
}

// 响应拦截器
http.interceptors.response.use(
  (response: AxiosResponse) => {
    // 自动将响应数据转换为驼峰命名，方便前端使用
    if (response.data && typeof response.data === 'object') {
      response.data = toCamelCase(response.data);
    }
    return response;
  },
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    // 处理 Token 过期和刷新 (401 Unauthorized)
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      const refreshToken = useAuthStore.getState().refreshToken || localStorage.getItem('refreshToken');

      if (refreshToken) {
        try {
          // 调用刷新 Token 接口
          // 注意：这里使用 axios.create() 创建的新实例，避免循环拦截
          const refreshResponse = await axios.post(`${API_BASE_URL}/users/token/refresh`, { refreshToken });
          
          // 根据后端接口文档 (2.3 刷新 Token)，返回结构为 { code: 200, data: { accessToken, refreshToken } }
          // 请根据实际情况调整判断逻辑，这里 code 200 为成功
          if (refreshResponse.data.code === 200) {
             const { accessToken: newAccessToken, refreshToken: newRefreshToken } = refreshResponse.data.data;

             // 更新 Zustand Store 和 LocalStorage
             useAuthStore.getState().setTokens(newAccessToken, newRefreshToken);

             // 更新原始请求的 Header 并重试
             if (originalRequest.headers) {
                originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
             }
             return http(originalRequest);
          } else {
             throw new Error('刷新 Token 失败');
          }
        } catch (refreshError) {
          console.error('Token 刷新失败:', refreshError);
          useAuthStore.getState().logout(); // 清除认证状态
          window.location.href = '/login'; // 重定向到登录页
          return Promise.reject(refreshError);
        }
      } else {
        // 没有 refresh token，直接登出
        useAuthStore.getState().logout();
        window.location.href = '/login';
      }
    }

    return Promise.reject(error);
  }
);

export default http;