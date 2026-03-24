type AiProxyRequest = {
  targetUrl?: string;
  apiKey?: string;
  method?: 'GET' | 'POST';
  payload?: unknown;
};

export async function onRequestPost({ request }: { request: Request }) {
  try {
    const body = (await request.json()) as AiProxyRequest;
    const { targetUrl, apiKey, payload, method = 'POST' } = body ?? {};

    if (!targetUrl || !apiKey) {
      return new Response(JSON.stringify({ error: 'Missing targetUrl or apiKey' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if (method === 'POST' && !payload) {
      return new Response(JSON.stringify({ error: 'Missing payload for POST request' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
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
    return new Response(text, {
      status: upstream.status,
      headers: {
        'Content-Type': upstream.headers.get('content-type') ?? 'application/json',
      },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Proxy error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
