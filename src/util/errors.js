const GATEWAY_STATUS_CODES = [502, 503, 504];
const AUTHORIZATION_STATUS_CODES = [403];
const AUTHORIZATION_MESSAGE =
  /benefit plan (?:upload )?access is required|background job is not accessible|individual data source .* is not mapped to an active benefit plan/i;

function httpStatus(error) {
  const value = error?.status ?? error?.statusCode ?? error?.networkError?.statusCode ?? error?.code;
  if (value === null || value === undefined || value === "") return null;
  const status = Number(value);
  return Number.isFinite(status) ? status : null;
}

function isAuthorizationError(error) {
  if (!error) return false;
  const status = httpStatus(error);
  if (status !== null) return AUTHORIZATION_STATUS_CODES.includes(status);
  const text = [error.message, error.detail, error.error, typeof error === "string" ? error : null]
    .filter(Boolean)
    .join(" ");
  return AUTHORIZATION_MESSAGE.test(text);
}

// A 502/503/504 is a proxy failure, not a job outcome - not actionable as-is
function translateMsrEtlError(error, formatMessage) {
  if (!error) return error;
  const status = httpStatus(error);
  if (GATEWAY_STATUS_CODES.includes(status)) {
    return {
      code: null,
      message: formatMessage("errors.gatewayTimeout"),
      detail: null,
    };
  }
  if (isAuthorizationError(error)) {
    return {
      code: null,
      message: formatMessage("errors.authorization"),
      detail: null,
    };
  }
  return error;
}

export { isAuthorizationError, translateMsrEtlError };

if (typeof module !== "undefined" && module.exports) {
  module.exports = { isAuthorizationError, translateMsrEtlError };
}
