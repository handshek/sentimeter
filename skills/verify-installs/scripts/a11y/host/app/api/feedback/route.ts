const g = globalThis as unknown as { __fail?: boolean; __log?: unknown[] };
export async function POST(req: Request) {
  g.__log ??= [];
  const body = await req.json().catch(() => null);
  await new Promise((r) => setTimeout(r, 1500));
  if (g.__fail)
    return Response.json({ error: "forced failure" }, { status: 500 });
  g.__log.push(body);
  return Response.json({ ok: true });
}
export async function GET() {
  return Response.json({ fail: !!g.__fail, log: g.__log ?? [] });
}
export async function DELETE() {
  g.__log = [];
  return Response.json({ ok: true });
}
