require('dotenv').config();
const bcrypt = require('bcryptjs');
const { pool } = require('../src/utils/db');
(async () => {
  const email = process.env.SEED_SUPERADMIN_EMAIL || 'admin@smartdata.local';
  const pass = process.env.SEED_SUPERADMIN_PASSWORD || 'Admin@12345';
  const name = process.env.SEED_SUPERADMIN_NAME || 'Smart Data Super Admin';
  const hash = await bcrypt.hash(pass, 10);
  await pool.query(`INSERT INTO users(name,email,password_hash,role,status)
    VALUES($1,$2,$3,'super_admin','active')
    ON CONFLICT(email) DO UPDATE SET password_hash=EXCLUDED.password_hash, name=EXCLUDED.name, role='super_admin', status='active'`, [name, email, hash]);
  console.log(`Super Admin reset completed. Login: ${email} / ${pass}`);
  await pool.end();
})().catch(err => { console.error(err); process.exit(1); });
