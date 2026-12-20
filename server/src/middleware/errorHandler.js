function errorHandler(err, _req, res, _next) {
  const status = err.status || 500;
  const body = {
    message: status === 500 ? "Internal server error" : err.message,
  };
  if (err.errors) body.errors = err.errors;
  if (process.env.NODE_ENV !== "test" && status === 500) {
    console.error(err);
  }
  if (err.name === "ValidationError") {
    return res.status(400).json({
      message: "Validation failed",
      errors: Object.values(err.errors).map((e) => e.message),
    });
  }
  if (err.code === 11000) {
    return res.status(409).json({ message: "Email already registered" });
  }
  return res.status(status).json(body);
}

module.exports = { errorHandler };
