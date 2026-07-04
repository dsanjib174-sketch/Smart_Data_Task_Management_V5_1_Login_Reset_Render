const express = require('express');
const bcrypt = require('bcryptjs');
const { query } = require('../utils/db');
const { requireLogin, clientScope } = require('../middleware/auth');
const router = express.Router();
router.use(requireLogin, clientScope);
function cid(req){ return req.session.user.client_id; }

router.get('/', async (req,res)=>{
  const [tasks, pending, complaints, users] = await Promise.all([
    query('SELECT count(*)::int c FROM tasks WHERE client_id=$1',[cid(req)]),
    query("SELECT count(*)::int c FROM tasks WHERE client_id=$1 AND status <> 'Completed'",[cid(req)]),
    query('SELECT count(*)::int c FROM complaints WHERE client_id=$1',[cid(req)]),
    query('SELECT count(*)::int c FROM users WHERE client_id=$1',[cid(req)])
  ]);
  const recentTasks = await query('SELECT * FROM tasks WHERE client_id=$1 ORDER BY created_at DESC LIMIT 8',[cid(req)]);
  res.render('client/dashboard',{ stats:{tasks:tasks.rows[0].c,pending:pending.rows[0].c,complaints:complaints.rows[0].c,users:users.rows[0].c}, tasks:recentTasks.rows });
});
router.get('/users', async (req,res)=>{
  const users = await query('SELECT * FROM users WHERE client_id=$1 ORDER BY created_at DESC',[cid(req)]);
  res.render('client/users',{ users: users.rows });
});
router.post('/users', async (req,res)=>{
  if(req.session.user.role !== 'client_admin') { req.flash('error','Only client admin can create users.'); return res.redirect('/client/users'); }
  const { name,email,password,role,department,designation } = req.body;
  const hash = await bcrypt.hash(password || 'User@12345',10);
  await query('INSERT INTO users(client_id,name,email,password_hash,role,department,designation) VALUES($1,$2,$3,$4,$5,$6,$7)',[cid(req),name,email,hash,role,department,designation]);
  req.flash('success','Client user created.'); res.redirect('/client/users');
});
router.get('/tasks', async (req,res)=>{
  const tasks = await query('SELECT t.*, u.name assigned_name FROM tasks t LEFT JOIN users u ON u.id=t.assigned_to WHERE t.client_id=$1 ORDER BY t.created_at DESC',[cid(req)]);
  const users = await query('SELECT id,name FROM users WHERE client_id=$1 AND status=$2 ORDER BY name',[cid(req),'active']);
  res.render('client/tasks',{ tasks:tasks.rows, users:users.rows });
});
router.post('/tasks', async (req,res)=>{
  const { title,description,category,priority,assigned_to,due_date } = req.body;
  const taskNo = 'TASK-' + Date.now();
  await query('INSERT INTO tasks(client_id,task_no,title,description,category,priority,assigned_to,created_by,due_date) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)',[cid(req),taskNo,title,description,category,priority,assigned_to || null,req.session.user.id,due_date || null]);
  req.flash('success','Task created.'); res.redirect('/client/tasks');
});
router.post('/tasks/:id/status', async (req,res)=>{
  const completion = req.body.status === 'Completed' ? 'CURRENT_DATE' : 'NULL';
  await query(`UPDATE tasks SET status=$1, completion_date=${completion} WHERE id=$2 AND client_id=$3`,[req.body.status,req.params.id,cid(req)]);
  res.redirect('/client/tasks');
});
router.get('/complaints', async (req,res)=>{
  const complaints = await query('SELECT * FROM complaints WHERE client_id=$1 ORDER BY created_at DESC',[cid(req)]);
  res.render('client/complaints',{ complaints:complaints.rows });
});
router.post('/complaints', async (req,res)=>{
  const { requester_name,location,issue } = req.body;
  await query('INSERT INTO complaints(client_id,complaint_no,requester_name,location,issue) VALUES($1,$2,$3,$4,$5)',[cid(req),'CMP-'+Date.now(),requester_name,location,issue]);
  req.flash('success','Complaint registered.'); res.redirect('/client/complaints');
});
module.exports = router;
