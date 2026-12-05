import type { APIGatewayProxyEventV2, APIGatewayProxyStructuredResultV2 } from "aws-lambda";
import type { HttpRequest, HttpResponse } from "./types.js";

/** API Gateway HTTP API (payload v2) olayını iç istek modeline çevirir. Başlık adları küçük harfe indirilir. */
export function fromApiGatewayEvent(event: APIGatewayProxyEventV2): HttpRequest {
  const method = event.requestContext.http.method.toUpperCase();

  const headers: Record<string, string> = {};
  for (const [k, v] of Object.entries(event.headers ?? {})) {
    if (typeof v === "string") headers[k.toLowerCase()] = v;
  }
  const query: Record<string, string> = {};
  for (const [k, v] of Object.entries(event.queryStringParameters ?? {})) {
    if (typeof v === "string") query[k] = v;
  }

  let rawBody: string | null = event.body ?? null;
  if (rawBody !== null && event.isBase64Encoded) rawBody = Buffer.from(rawBody, "base64").toString("utf8");

  return {
    method,
    path: event.rawPath,
    headers,
    query,
    rawBody,
    requestId: event.requestContext.requestId,
  };
}

export function toApiGatewayResult(res: HttpResponse): APIGatewayProxyStructuredResultV2 {
  return {
    statusCode: res.status,
    headers: res.headers ?? {},
    body: res.body === undefined ? "" : JSON.stringify(res.body),
  };
}
