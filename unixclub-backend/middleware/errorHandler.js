const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

const errorHandler = (err, req, res, next) => {
  let status  = err.statusCode || 500;
  let message = err.message    || "Server error";

  if (err.code === 11000) {
    status  = 400;
    message = `${Object.keys(err.keyValue)[0]} already exists`;
  }
  if (err.name === "ValidationError") {
    status  = 400;
    message = Object.values(err.errors).map(e => e.message).join(", ");
  }
  if (err.name === "JsonWebTokenError") {
    status  = 401;
    message = "Invalid token";
  }
  if (err.name === "TokenExpiredError") {
    status  = 401;
    message = "Token expired";
  }

  res.status(status).json({ success: false, message });
};

module.exports = { asyncHandler, errorHandler };