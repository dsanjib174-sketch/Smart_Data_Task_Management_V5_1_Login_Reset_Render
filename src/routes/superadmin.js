const express = require('express');
const bcrypt = require('bcryptjs');
const { query } = require('../utils/db');
const { requireRole } = require('../middleware/auth');
const router = express.Router();
router.use(requireRole('super_admin'));

router.get('/', async (req, res) => {
  const [clients, activeClients, users, invoices, sales] = await Promise.all([
    query('SELECT count(*)::int c FROM clients'),
    query("SELECT count(*)::int c FROM clients WHERE status='active'"),
    query('SELECT count(*)::int c FROM users'),
    query('SELECT count(*)::int c FROM subscription_invoices'),
    query('SELECT COALESCE(sum(total_amount),0)::numeric total FROM subscription_invoices')
  ]);
  const recent = await query('SELECT c.*, p.name plan_name FROM clients c LEFT JOIN plans p ON p.id=c.plan_id ORDER BY c.created_at DESC LIMIT 8');
  res.render('superadmin/dashboard', { stats: { clients: clients.rows[0].c, activeClients: activeClients.rows[0].c, users: users.rows[0].c, invoices: invoices.rows[0].c, sales: sales.rows[0].total }, recent: recent.rows });
});

router.get('/clients', async (req, res) => {
  const plans = await query('SELECT * FROM plans WHERE is_active=true ORDER BY yearly_price');
  const clients = await query('SELECT c.*, p.name plan_name FROM clients c LEFT JOIN plans p ON p.id=c.plan_id ORDER BY c.created_at DESC');
  res.render('superadmin/clients', { clients: clients.rows, plans: plans.rows });
});
router.post('/clients', async (req, res) => {
  const { company_name, contact_name, contact_email, phone, gst_no, address, plan_id, admin_password } = req.body;
  const client = await query(`INSERT INTO clients(company_name,contact_name,contact_email,phone,gst_no,address,plan_id,subscription_start,subscription_end) VALUES($1,$2,$3,$4,$5,$6,$7,CURRENT_DATE,CURRENT_DATE + INTERVAL '1 year') RETURNING *`, [company_name, contact_name, contact_email, phone, gst_no, address, plan_id]);
  const hash = await bcrypt.hash(admin_password || 'Client@12345', 10);
  await query(`INSERT INTO users(client_id,name,email,password_hash,role,department,designation) VALUES($1,$2,$3,$4,'client_admin','Admin','Client Admin')`, [client.rows[0].id, contact_name || company_name, contact_email, hash]);
  req.flash('success', 'Client and client admin created successfully.');
  res.redirect('/superadmin/clients');
});

router.post('/clients/:id/status', async (req, res) => {
  await query('UPDATE clients SET status=$1 WHERE id=$2', [req.body.status, req.params.id]);
  req.flash('success', 'Client status updated.');
  res.redirect('/superadmin/clients');
});

router.get('/plans', async (req, res) => {
  const plans = await query('SELECT * FROM plans ORDER BY yearly_price');
  res.render('superadmin/plans', { plans: plans.rows });
});
router.post('/plans', async (req, res) => {
  const { name, monthly_price, yearly_price, max_users, max_tasks } = req.body;
  await query('INSERT INTO plans(name,monthly_price,yearly_price,max_users,max_tasks) VALUES($1,$2,$3,$4,$5)', [name, monthly_price, yearly_price, max_users, max_tasks]);
  req.flash('success', 'Plan created.');
  res.redirect('/superadmin/plans');
});

router.get('/invoices', async (req, res) => {
  const invoices = await query('SELECT i.*, c.company_name FROM subscription_invoices i JOIN clients c ON c.id=i.client_id ORDER BY i.created_at DESC');
  const clients = await query('SELECT id, company_name FROM clients ORDER BY company_name');
  res.render('superadmin/invoices', { invoices: invoices.rows, clients: clients.rows });
});
router.post('/invoices', async (req, res) => {
  const { client_id, amount, gst_percent, due_date } = req.body;
  const gst = Number(amount || 0) * Number(gst_percent || 18) / 100;
  const total = Number(amount || 0) + gst;
  const invoiceNo = 'SD-' + Date.now();
  await query('INSERT INTO subscription_invoices(invoice_no,client_id,amount,gst_amount,total_amount,due_date) VALUES($1,$2,$3,$4,$5,$6)', [invoiceNo, client_id, amount, gst, total, due_date || null]);
  req.flash('success', 'Subscription invoice generated.');
  res.redirect('/superadmin/invoices');
});

router.get('/employees', async (req, res) => {
  const employees = await query("SELECT * FROM users WHERE client_id IS NULL AND role <> 'super_admin' ORDER BY created_at DESC");
  res.render('superadmin/employees', { employees: employees.rows });
});
router.post('/employees', async (req, res) => {
  const { name, email, password, role, department, designation } = req.body;
  const hash = await bcrypt.hash(password || 'Smart@12345', 10);
  await query('INSERT INTO users(name,email,password_hash,role,department,designation) VALUES($1,$2,$3,$4,$5,$6)', [name,email,hash,role,department,designation]);
  req.flash('success', 'Smart Data employee user created.');
  res.redirect('/superadmin/employees');
});
module.exports = router;
