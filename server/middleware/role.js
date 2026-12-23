/**
 * Reusable role-based authorization middleware.
 * Usage: authorizeRoles('admin') or authorizeRoles('admin', 'student')
 *
 * @param  {...string} allowedRoles - Roles permitted to access the route
 */
const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized. User authentication required.'
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Forbidden. Access restricted to: ${allowedRoles.join(', ')}.`
      });
    }

    next();
  };
};

module.exports = authorizeRoles;
