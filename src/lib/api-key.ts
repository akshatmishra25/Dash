export function unauthorizedIfBadApiKey(
  request: Request,
  envVar: string,
): Response | null {
  const apiKey = request.headers.get("x-api-key");
  if (!apiKey || apiKey !== process.env[envVar]) {
    return new Response("Unauthorized", { status: 401 });
  }
  return null;
}
