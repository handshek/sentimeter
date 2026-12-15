const g = globalThis as unknown as { __fail?: boolean };
export async function POST(req: Request) {
  const { on } = await req.json();
  g.__fail = !!on;
  return Response.json({ fail: g.__fail });
}
