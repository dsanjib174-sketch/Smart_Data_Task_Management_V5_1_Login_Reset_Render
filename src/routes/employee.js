const express = require('express');
const { query } = require('../utils/db');
const { requireRole } = require('../middleware/auth');
const router = express.Router();
router.use(requireRole('smart_admin','accounts','support','developer','sales'));
router.get('/', async (req, res) => {
  const clients = await query('SELECT company_name,status,subscription_end FROM clients ORDER BY created_at DESC LIMIT 10');
  const tickets = await query('SELECT count(*)::int c FROM complaints WHERE status <> $1', ['Closed']);
  res.render('employee/dashboard', { clients: clients.rows, tickets: tickets.rows[0].c });
});
module.exports = router;
