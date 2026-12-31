import { FreshContext } from "$fresh/server.ts";
import { logger } from "$lib/utils/logger.ts";
import { WebResponseUtil } from "$lib/utils/api/responses/webResponseUtil.ts";
import { ApiResponseUtil } from "$lib/utils/api/responses/apiResponseUtil.ts";
import {
  PROXY_CONTENT_HEADERS,
  PROXY_MAX_BYTES,
  readUpstreamBody,
} from "$server/services/proxy/externalContentProxy.ts";

export const handler = async (
  _req: Request,
  ctx: FreshContext,
): Promise<Response> => {
  const { path } = ctx.params;
  const pathArray = Array.isArray(path) ? path : [path];
  const fullPath = pathArray.join("/");

  // Construct the ordinals.com URL
  const ordinalsUrl = `https://ordinals.com/content/${fullPath}`;

  try {
    // Fetch from ordinals.com with User-Agent for monitoring
    const response = await fetch(ordinalsUrl, {
      headers: {
        "User-Agent": "stampchain.io-Ordinals-Proxy",
      },
      redirect: "follow", // Follow redirects automatically
    });

    if (!response.ok) {
      logger.warn("content", {
        message: "Ordinals content not found",
        url: ordinalsUrl,
        status: response.status,
      });
      return WebResponseUtil.notFound("Ordinals content not found");
    }

    // Get the content and headers
    const contentType = response.headers.get("content-type") ||
      "application/octet-stream";
    const uint8Array = await readUpstreamBody(response);
    if (!uint8Array) {
      logger.warn("content", {
        message: "Ordinals content larger than the proxy limit",
        url: ordinalsUrl,
        maxBytes: PROXY_MAX_BYTES,
      });
      return ApiResponseUtil.custom(
        { error: "Ordinals content is too large to proxy" },
        502,
        { forceNoCache: true },
      );
    }

    // Return binary content using ApiResponseUtil.custom for proper handling
    return ApiResponseUtil.custom(uint8Array, 200, {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
        "Access-Control-Allow-Headers":
          "Content-Type, Accept, Origin, Authorization",
        "X-Proxy-Source": "ordinals.com",
        ...PROXY_CONTENT_HEADERS,
      },
    });
  } catch (error) {
    console.error("Ordinals Proxy Error Details:", {
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
      url: ordinalsUrl,
      fullPath: fullPath,
    });
    logger.error("content", {
      message: "Error proxying ordinals content",
      error: error instanceof Error ? error.message : String(error),
      url: ordinalsUrl,
    });
    return WebResponseUtil.internalError(
      error,
      "Failed to proxy Ordinals content",
    );
  }
};
