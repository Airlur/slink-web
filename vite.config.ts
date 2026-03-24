import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import path from "path"

const aiProxyPlugin = (): Plugin => ({
  name: 'ai-proxy',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      if (!req.url?.startsWith('/ai/proxy')) {
        next();
        return;
      }
      if (req.method !== 'POST') {
        res.statusCode = 405;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: 'Method not allowed' }));
        return;
      }

      let body = '';
      req.on('data', (chunk) => {
        body += chunk;
      });
      req.on('end', async () => {
        try {
          const parsed = body ? JSON.parse(body) : {};
          const { targetUrl, apiKey, payload, method = 'POST' } = parsed ?? {};
          if (!targetUrl || !apiKey) {
            res.statusCode = 400;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: 'Missing targetUrl or apiKey' }));
            return;
          }
          if (method === 'POST' && !payload) {
            res.statusCode = 400;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: 'Missing payload for POST request' }));
            return;
          }

          const upstream = await fetch(targetUrl, {
            method,
            headers: {
              Authorization: `Bearer ${apiKey}`,
              ...(method === 'POST' ? { 'Content-Type': 'application/json' } : {}),
            },
            body: method === 'POST' ? JSON.stringify(payload) : undefined,
          });

          const text = await upstream.text();
          res.statusCode = upstream.status;
          res.setHeader('Content-Type', upstream.headers.get('content-type') ?? 'application/json');
          res.end(text);
        } catch (error) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'Proxy error' }));
        }
      });
    });
  },
})

export default defineConfig({
  plugins: [react(), aiProxyPlugin()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    proxy: {
      '/api/v1': {
        target: 'http://localhost:8080',
        changeOrigin: true,
        // 如果后端接口不带 /api/v1 前缀，需要取消注释下面的 rewrite
        // rewrite: (path) => path.replace(/^\/api\/v1/, ''),
      },
    },
  },
})
