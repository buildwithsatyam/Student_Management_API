const jwt = require('jsonwebtoken');

/**
 * Middleware to authenticate requests using a Bearer JWT token.
 * Verifies the token and attaches decoded user data (id, email, role) to req.user.
 */
const protect = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. Authorization header with Bearer token is required.'
      });
    }

    const token = authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. Token is missing.'
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Attach decoded user payload to request object
    req.user = {
      id: decoded.id,
      email: decoded.email,
      role: decoded.role
    };

    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Token has expired. Please login again.'
      });
    }

    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        message: 'Invalid token. Authentication failed.'
      });
    }

    return res.status(401).json({
      success: false,
      message: 'Unauthorized access.'
    });
  }
};

module.exports = protect;
