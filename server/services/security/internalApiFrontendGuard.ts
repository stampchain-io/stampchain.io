import { ApiResponseUtil } from "$lib/utils/api/responses/apiResponseUtil.ts";
import { logger } from "$lib/utils/logger.ts";
import { serverConfig } from "$server/config/config.ts";
import { secretsEqual } from "$server/services/security/secretCompare.ts";

/**
 * Security guard for internal API endpoints.
 *
 * Only a valid `X-API-Key` (server-to-server) proves an internal caller,
 * compared in constant time. Origin, Referer, Host + User-Agent/Accept and
 * X-Forwarded-Host are all client-controlled and are NOT accepted as proof
 * (X-6 / U4): any script can send `Origin: https://stampchain.io`.
 */
export class InternalApiFrontendGuard {
  static requireInternalAccess(req: Request) {
    // Skip in development
    if (serverConfig.IS_DEVELOPMENT) {
      return null;
    }

    const apiKey = req.headers.get("X-API-Key");
    if (secretsEqual(apiKey, serverConfig.INTERNAL_API_KEY)) {
      return null; // Valid API key
    }

    logger.warn("security", {
      message: "Internal API access denied",
      path: new URL(req.url).pathname,
      hasApiKey: !!apiKey,
      origin: req.headers.get("Origin"),
      referer: req.headers.get("Referer"),
    });

    return ApiResponseUtil.forbidden("Access denied");
  }
}
