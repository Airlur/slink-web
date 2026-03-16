type AiProxyRequest = {
  targetUrl?: string;
  apiKey?: string;
  payload?: unknown;
};

export async function onRequestPost({ request }: { request: Request }) {
  try {
    const body = (await request.json()) as AiProxyRequest;
    const { targetUrl, apiKey, payload } = body ?? {};

    if (!targetUrl || !apiKey || !payload) {
      return new Response(JSON.stringify({ error: 'Missing targetUrl, apiKey, or payload' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const upstream = await fetch(targetUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(payload),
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
