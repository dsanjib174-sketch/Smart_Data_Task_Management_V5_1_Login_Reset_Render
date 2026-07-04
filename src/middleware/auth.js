function requireLogin(req, res, next) {
  if (!req.session.user) return res.redirect('/login');
  next();
}
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.session.user) return res.redirect('/login');
    if (!roles.includes(req.session.user.role)) {
      req.flash('error', 'Access denied for this page.');
      return res.redirect('/dashboard');
    }
    next();
  };
}
function clientScope(req, res, next) {
  if (!req.session.user?.client_id && req.session.user?.role !== 'super_admin') {
    req.flash('error', 'Client access not assigned.');
    return res.redirect('/logout');
  }
  next();
}
module.exports = { requireLogin, requireRole, clientScope };
