export function notFound(_req, res) {
  return res.status(404).json({ success: false, message: "API route not found." });
}

export default notFound;
