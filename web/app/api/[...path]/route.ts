import { randomUUID } from "node:crypto";
import express from "express";
import serverless from "serverless-http";
import apiRoutes from "@/lib/server/api/routes";
import { ensureApiInitialized } from "@/lib/server/api/runtime";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

let appHandlerPromise: Promise<ReturnType<typeof serverless>> | undefined;

function getAppHandler() {
  appHandlerPromise ??= (async () => {
    await ensureApiInitialized();
    const app = express();
    app.disable("etag");
    app.use((_request, response, next) => {
      response.setHeader("Cache-Control", "no-store");
      next();
    });
    app.use(express.json({ limit: "9mb" }));
    app.use(apiRoutes);
    return serverless(app);
  })();
  return appHandlerPromise;
}

async function dispatch(request: Request) {
  try {
    const handler = await getAppHandler();
    const url = new URL(request.url);
    const body = request.method === "GET" || request.method === "HEAD" ? "" : await request.text();
    const headers = Object.fromEntries(request.headers.entries());
    const result = await handler(
      {
        version: "2.0",
        rawPath: url.pathname,
        rawQueryString: url.search.slice(1),
        headers,
        body,
        isBase64Encoded: false,
        requestContext: {
          requestId: randomUUID(),
          http: {
            method: request.method,
            sourceIp: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "127.0.0.1",
          },
        },
      },
      {},
    ) as { statusCode: number; headers?: Record<string, string>; cookies?: string[]; body?: string; isBase64Encoded?: boolean };

    const responseHeaders = new Headers(result.headers);
    for (const cookie of result.cookies ?? []) responseHeaders.append("set-cookie", cookie);
    const hasNoBody = request.method === "HEAD" || result.statusCode === 204 || result.statusCode === 304;
    const responseBody = hasNoBody
      ? null
      : result.isBase64Encoded
        ? Buffer.from(result.body ?? "", "base64")
        : result.body ?? "";
    return new Response(responseBody, { status: result.statusCode, headers: responseHeaders });
  } catch (error) {
    console.error("Next.js API request failed", error);
    return Response.json({ error: "The API request could not be completed." }, { status: 500 });
  }
}

export const GET = dispatch;
export const POST = dispatch;
export const PUT = dispatch;
export const PATCH = dispatch;
export const DELETE = dispatch;
