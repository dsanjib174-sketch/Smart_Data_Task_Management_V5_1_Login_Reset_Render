require('dotenv').config();
const bcrypt = require('bcryptjs');
const { pool } = require('../src/utils/db');
(async () => {
  const plans = [
    ['Trial',0,0,5,100], ['Basic',999,9999,20,2000], ['Standard',2499,24999,75,10000], ['Enterprise',0,0,500,100000]
  ];
  for (const p of plans) {
    await pool.query(`INSERT INTO plans(name,monthly_price,yearly_price,max_users,max_tasks) VALUES($1,$2,$3,$4,$5) ON CONFLICT(name) DO NOTHING`, p);
  }
  const email = process.env.SEED_SUPERADMIN_EMAIL || 'admin@smartdata.local';
  const pass = process.env.SEED_SUPERADMIN_PASSWORD || 'Admin@12345';
  const hash = await bcrypt.hash(pass, 10);
  await pool.query(`INSERT INTO users(name,email,password_hash,role,status) VALUES($1,$2,$3,'super_admin','active') ON CONFLICT(email) DO NOTHING`, [process.env.SEED_SUPERADMIN_NAME || 'Smart Data Super Admin', email, hash]);
  console.log(`Seed completed. Login: ${email}`);
  await pool.end();
})().catch(err => { console.error(err); process.exit(1); });
