const express = require('express');
const bcrypt = require('bcryptjs');
const { query } = require('../utils/db');
const { requireLogin } = require('../middleware/auth');
const router = express.Router();

router.get('/', (req, res) => res.redirect(req.session.user ? '/dashboard' : '/login'));
router.get('/login', (req, res) => res.render('auth/login'));

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const { rows } = await query('SELECT * FROM users WHERE lower(email)=lower($1) AND status=$2', [email, 'active']);
    const user = rows[0];
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      req.flash('error', 'Invalid email or password. Please check email and password.');
      return res.redirect('/login');
    }
    req.session.user = { id: user.id, client_id: user.client_id, name: user.name, email: user.email, role: user.role, department: user.department };
    res.redirect('/dashboard');
  } catch (err) {
    console.error('Login error:', err);
    req.flash('error', 'Login failed because server could not connect properly. Please check database settings.');
    res.redirect('/login');
  }
});

router.get('/forgot-password', (req, res) => res.render('auth/forgot-password'));

router.post('/forgot-password', async (req, res) => {
  try {
    const { email, reset_code, new_password } = req.body;
    const validCode = process.env.PASSWORD_RESET_CODE || 'RESET2026';
    if (reset_code !== validCode) {
      req.flash('error', 'Invalid reset code.');
      return res.redirect('/forgot-password');
    }
    if (!new_password || new_password.length < 6) {
      req.flash('error', 'Password must be minimum 6 characters.');
      return res.redirect('/forgot-password');
    }
    const hash = await bcrypt.hash(new_password, 10);
    const result = await query('UPDATE users SET password_hash=$1, status=$2 WHERE lower(email)=lower($3)', [hash, 'active', email]);
    if (result.rowCount === 0) {
      req.flash('error', 'Email not found in user master.');
      return res.redirect('/forgot-password');
    }
    req.flash('success', 'Password reset successfully. Please login with new password.');
    res.redirect('/login');
  } catch (err) {
    console.error('Forgot password error:', err);
    req.flash('error', 'Password reset failed. Please check database connection.');
    res.redirect('/forgot-password');
  }
});

router.get('/dashboard', requireLogin, (req, res) => {
  if (req.session.user.role === 'super_admin') return res.redirect('/superadmin');
  if (['smart_admin','accounts','support','developer','sales'].includes(req.session.user.role)) return res.redirect('/employee');
  return res.redirect('/client');
});
router.get('/logout', (req, res) => req.session.destroy(() => res.redirect('/login')));
module.exports = router;
