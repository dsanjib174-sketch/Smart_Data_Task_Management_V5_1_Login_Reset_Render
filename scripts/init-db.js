require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { pool } = require('../src/utils/db');
(async () => {
  const sql = fs.readFileSync(path.join(__dirname, '../db/schema.sql'), 'utf8');
  await pool.query(sql);
  console.log('Database schema ready');
  await pool.end();
})().catch(err => { console.error(err); process.exit(1); });
