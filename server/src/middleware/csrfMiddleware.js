import { env } from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";

function normalizeOrigin(value = "") {
  return value.trim().replace(/\/+$/, "");
}

function getAllowedOrigins() {
  return env.clientUrl
    .split(",")
    .map(normalizeOrigin)
    .filter(Boolean);
}

/**
 * Protects cookie-authenticated endpoints (/api/auth/refresh, /api/auth/logout)
 * against Cross-Site Request Forgery (CSRF), especially when cross-origin
 * cookies use SameSite=None; Secure in production.
 */
export function verifyCookieCsrf(req, _res, next) {
  const allowedOrigins = getAllowedOrigins();
  const originHeader = req.get("origin");
  const refererHeader = req.get("referer");
  const secFetchSite = req.get("sec-fetch-site");
  const hasCustomHeader = req.get("x-requested-with") === "XMLHttpRequest";

  if (originHeader) {
    const normalizedOrigin = normalizeOrigin(originHeader);
    if (!allowedOrigins.includes(normalizedOrigin)) {
      return next(new ApiError(403, "CSRF validation failed: disallowed request origin."));
    }
    return next();
  }

  if (refererHeader) {
    try {
      const refOrigin = normalizeOrigin(new URL(refererHeader).origin);
      if (!allowedOrigins.includes(refOrigin)) {
        return next(new ApiError(403, "CSRF validation failed: disallowed request referer."));
      }
      return next();
    } catch {
      return next(new ApiError(403, "CSRF validation failed: malformed referer header."));
    }
  }

  if (secFetchSite === "cross-site" && !hasCustomHeader) {
    return next(new ApiError(403, "CSRF validation failed: cross-site request blocked."));
  }

  if (env.nodeEnv === "production" && req.cookies?.refreshToken && !hasCustomHeader) {
    return next(
      new ApiError(403, "CSRF validation failed: missing trusted origin or X-Requested-With header.")
    );
  }

  return next();
}
