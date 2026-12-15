export async function invoke<TArgs extends unknown[], TResult>(
  handler: (...args: TArgs) => Promise<TResult>,
  request: Request,
): Promise<Response> {
  try {
    const args = (await request.json()) as TArgs;
    const result = await handler(...args);

    return Response.json(result ?? null);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unexpected server error';
    console.error('Wix app endpoint failed:', error);

    return Response.json({ error: message }, { status: 500 });
  }
}
