const jwt = require('jsonwebtoken')

exports.authRole = (allowedRoles) => {
    return (req, res, next) => {
        const token = req.cookies.access_token;
        if (!token) return res.status(401).json({ message: 'Access denied. No token provided.' });

        try {
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            if (!allowedRoles.includes(decoded.role) || !(decoded.role === 'platform_owner')) {
                return res.status(403).json({ message: 'Forbidden. You do not have the required role.' });
            }
            req.user = decoded;
            next();
        } catch (err) {
            return res.status(400).json({ message: 'Invalid token.' });
        }
    };
}

exports.isLoggedIn = (req, res, next) => {
    const token = req.cookies.access_token;
    if (!token) return res.status(401).json({ message: 'Access denied. No token provided.' });

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = decoded;
        next();
    } catch (err) {
        return res.status(400).json({ message: 'Invalid token.' });
    }
}