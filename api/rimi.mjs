const rimiOrigin = 'https://101.42.7.217';
const routes = {
  GET: /^(health|speech\/tencent-url)$/,
  POST: /^(conversations|conversations\/[\da-f-]{36}\/stream)$/,
  PUT: /^messages\/[\da-f-]{36}\/feedback$/,
  DELETE: /^messages\/[\da-f-]{36}\/feedback$/,
};

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const route = url.pathname.startsWith('/rimi-api/')
      ? url.pathname.slice('/rimi-api/'.length)
      : url.searchParams.get('route');

    const pattern = routes[request.method];
    if (!route || !(pattern instanceof RegExp) || !pattern.test(route)) {
      return Response.json({ error: '接口不存在。' }, { status: 404 });
    }

    const carriesBody = request.method !== 'GET';
    const streaming = route.endsWith('/stream');

    try {
      const upstream = await fetch(new URL(`/api/${route}`, rimiOrigin), {
        method: request.method,
        headers: {
          Accept: streaming ? 'text/event-stream' : 'application/json',
          ...(carriesBody && { 'Content-Type': 'application/json' }),
        },
        body: carriesBody ? (await request.text()) || '{}' : undefined,
        redirect: 'error',
        signal: request.signal,
      });
      return new Response(upstream.body, {
        status: upstream.status,
        headers: {
          'Cache-Control': 'no-store, no-transform',
          'Content-Type':
            upstream.headers.get('Content-Type') ?? 'application/json',
        },
      });
    } catch {
      return Response.json(
        { error: '暂时无法连接 Rimi，请稍后重试。' },
        { status: 502, headers: { 'Cache-Control': 'no-store' } },
      );
    }
  },
};
