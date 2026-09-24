// Server-side proxy to the relayer. The browser calls /api/relayer/<path> on this app,
// and this handler forwards it to RELAYER_URL. Only the relayer's known top-level paths
// are allowed, so the proxy cannot be used to reach anything else on the network.
const RELAYER_URL = process.env.RELAYER_URL ?? "http://127.0.0.1:4000";
const ALLOWED = new Set(["health", "relay", "verify", "footprint", "status", "messages", "cash", "supply", "whiteflag"]);

async function forward(request: Request, context: { params: Promise<{ path: string[] }> }): Promise<Response> {
  const { path } = await context.params;
  if (!path?.length || !ALLOWED.has(path[0])) {
    return Response.json({ error: "unknown relayer path" }, { status: 404 });
  }
  const search = new URL(request.url).search;
  const target = `${RELAYER_URL}/${path.map(encodeURIComponent).join("/")}${search}`;
  try {
    const upstream = await fetch(target, {
      method: request.method,
      headers: { "content-type": "application/json" },
      body: request.method === "POST" ? await request.text() : undefined,
      cache: "no-store",
    });
    return new Response(await upstream.text(), {
      status: upstream.status,
      headers: { "content-type": "application/json" },
    });
  } catch {
    return Response.json({ error: "relayer unreachable" }, { status: 502 });
  }
}

export const GET = forward;
export const POST = forward;
