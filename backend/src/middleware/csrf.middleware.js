import { env } from "../config/env.js";

const safeMethods = new Set(["GET", "HEAD", "OPTIONS"]);

export function csrfProtection(req, res, next) {
  if (safeMethods.has(req.method)) return next();
  const origin = req.get("origin");
  if (origin && origin !== env.frontendUrl) {
    return res.status(403).json({ success: false, message: "Request origin is not allowed." });
  }
  return next();
}

export default csrfProtection;
