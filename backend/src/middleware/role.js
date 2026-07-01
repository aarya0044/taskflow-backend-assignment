const { sendError } = require('../utils/apiResponse');

/**
 * Role-Based Access Control middleware
 * Usage: authorize('ADMIN') or authorize('ADMIN', 'USER')
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return sendError(res, 'Authentication required', 401);
    }

    if (!roles.includes(req.user.role)) {
      return sendError(
        res,
        `Access denied. Required role(s): ${roles.join(', ')}`,
        403
      );
    }

    next();
  };
};

module.exports = { authorize };
