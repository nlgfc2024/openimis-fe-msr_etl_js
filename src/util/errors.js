const GATEWAY_STATUS_CODES = [502, 503, 504];
const AUTHORIZATION_STATUS_CODES = [401, 403];
const AUTHORIZATION_MESSAGE = /unauthori[sz]ed|permission denied|not accessible|benefit plan access/i;

function isAuthorizationError(error) {
  if (!error) return false;
  const code = Number(error.code ?? error.status ?? error.statusCode ?? error.networkError?.statusCode);
  if (AUTHORIZATION_STATUS_CODES.includes(code)) return true;
  const text = [error.message, error.detail, error.error, typeof error === "string" ? error : null]
    .filter(Boolean)
    .join(" ");
  return AUTHORIZATION_MESSAGE.test(text);
}

// A 502/503/504 is a proxy failure, not a job outcome - not actionable as-is
function translateMsrEtlError(error, formatMessage) {
  if (!error) return error;
  if (isAuthorizationError(error)) {
    return {
      code: null,
      message: formatMessage("errors.authorization"),
      detail: null,
    };
  }
  if (!GATEWAY_STATUS_CODES.includes(Number(error.code))) return error;
  return {
    code: null,
    message: formatMessage("errors.gatewayTimeout"),
    detail: null,
  };
}

export { isAuthorizationError, translateMsrEtlError };

if (typeof module !== "undefined" && module.exports) {
  module.exports = { isAuthorizationError, translateMsrEtlError };
}
