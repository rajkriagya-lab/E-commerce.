export const validate = (schema, property = "body") => (req, res, next) => {
  const result = schema.safeParse(req[property]);
  if (!result.success) {
    return res.status(400).json({ success: false, message: "Validation failed.", errors: result.error.issues.map(({ path, message }) => ({ path: path.join("."), message })) });
  }
  req[property] = result.data;
  return next();
};

export default validate;
