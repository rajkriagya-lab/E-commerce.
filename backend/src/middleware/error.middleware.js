export function errorHandler(error, _req, res, next) {
  if (res.headersSent) return next(error);
  const status = error.status === 413 ? 413 : error.status === 400 ? 400 : Number(error.status) || 500;
  if (status >= 500) console.error("Unhandled request error:", error);
  return res.status(status).json({
    success: false,
    message: status === 413 ? "Request body is too large." : status >= 500 ? "Internal server error." : error.message || "Request failed.",
  });
}

export default errorHandler;
