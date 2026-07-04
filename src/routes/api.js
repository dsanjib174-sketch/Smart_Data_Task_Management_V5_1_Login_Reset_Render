const express = require('express');
const { query } = require('../utils/db');
const { requireLogin } = require('../middleware/auth');
const router = express.Router();
router.get('/superadmin/analytics', requireLogin, async (req,res)=>{
  if(req.session.user.role !== 'super_admin') return res.status(403).json({error:'denied'});
  const sales = await query("SELECT to_char(invoice_date,'YYYY-MM') month, sum(total_amount)::numeric total FROM subscription_invoices GROUP BY 1 ORDER BY 1");
  const clients = await query("SELECT status, count(*)::int total FROM clients GROUP BY status");
  res.json({ sales:sales.rows, clients:clients.rows });
});
module.exports = router;
