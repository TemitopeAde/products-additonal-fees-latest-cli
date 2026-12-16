export async function invoke<TArgs extends unknown[], TResult>(
  handler: (...args: TArgs) => Promise<TResult>,
  request: Request,
): Promise<Response> {
  const name = handler.name || new URL(request.url).pathname;
  const started = Date.now();
  try {
    const args = (await request.json()) as TArgs;
    console.log(`[api] ${name} called`, { args });
    const result = await handler(...args);
    console.log(`[api] ${name} ok`, { ms: Date.now() - started });

    return Response.json(result ?? null);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unexpected server error';
    console.error(`[api] ${name} failed`, { ms: Date.now() - started, message, error });

    return Response.json({ error: message }, { status: 500 });
  }
}
