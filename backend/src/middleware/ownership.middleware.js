export const requireOwner = (resolveOwnerId) => (req, res, next) => {
  const ownerId = resolveOwnerId(req);
  if (!ownerId || ownerId !== req.user?.id) return res.status(403).json({ success: false, message: "You do not own this resource." });
  return next();
};
