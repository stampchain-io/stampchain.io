import { ApiResponseUtil } from "$lib/utils/api/responses/apiResponseUtil.ts";
import { serverConfig } from "$server/config/config.ts";
import { secretsEqual } from "$server/services/security/secretCompare.ts";

/**
 * CloudFlare-aware security guard for internal endpoints.
 *
 * Accepts only shared secrets, each compared in constant time:
 *  1. X-Internal-Secret == INTERNAL_API_SECRET
 *  2. CF-Access-Client-Id + CF-Access-Client-Secret == configured service token
 *  3. X-API-Key == INTERNAL_API_KEY
 *
 * A `CF-Worker` header is NOT trusted (X-6 / H2): any client can set it.
 */
export class CloudflareInternalGuard {
  static requireInternalAccess(req: Request) {
    // Skip in development
    if (serverConfig.IS_DEVELOPMENT) {
      return null;
    }

    // Method 1: internal secret header (configure CloudFlare to add this)
    const internalSecret = req.headers.get("X-Internal-Secret");
    if (secretsEqual(internalSecret, serverConfig.INTERNAL_API_SECRET)) {
      return null;
    }

    // Method 2: CloudFlare Access service token (both parts must match)
    const cfAccessId = req.headers.get("CF-Access-Client-Id");
    const cfAccessSecret = req.headers.get("CF-Access-Client-Secret");
    const idOk = secretsEqual(cfAccessId, serverConfig.CF_ACCESS_CLIENT_ID);
    const secretOk = secretsEqual(
      cfAccessSecret,
      serverConfig.CF_ACCESS_CLIENT_SECRET,
    );
    if (idOk && secretOk) {
      return null;
    }

    // Method 3: internal API key
    const apiKey = req.headers.get("X-API-Key");
    if (secretsEqual(apiKey, serverConfig.INTERNAL_API_KEY)) {
      return null;
    }

    console.warn("[INTERNAL GUARD] Access denied", {
      hasInternalSecret: !!internalSecret,
      hasCfAccess: !!cfAccessId,
      hasCfWorker: !!req.headers.get("CF-Worker"),
      hasApiKey: !!apiKey,
      cfConnectingIp: req.headers.get("CF-Connecting-IP"),
      origin: req.headers.get("Origin"),
      referer: req.headers.get("Referer"),
    });

    return ApiResponseUtil.forbidden("Access denied");
  }
}
