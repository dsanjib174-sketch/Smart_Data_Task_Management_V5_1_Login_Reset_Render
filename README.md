# Smart Data Task Management V5.0 Professional SaaS Edition

Node.js + Express + PostgreSQL project for GitHub and Render deployment.

## Main Modules
- Smart Data Super Admin portal
- Sales and client analytics dashboard
- Subscription plans
- Subscription invoice generation
- Client creation with client admin login
- Smart Data employee user creation with roles: admin, accounts, support, developer, sales
- Client admin portal
- Client user creation with roles: client admin, manager, department head, staff, viewer
- Client task management
- QR complaint register starter module

## Local Setup
```bash
npm install
cp .env.example .env
npm run db:init
npm run seed
npm start
```

Open: `http://localhost:3000`

Default login comes from `.env`:
- `SEED_SUPERADMIN_EMAIL`
- `SEED_SUPERADMIN_PASSWORD`

## Render Deployment
1. Upload this folder to GitHub.
2. Create a PostgreSQL database in Render or use `render.yaml` Blueprint.
3. Set environment variables:
   - `DATABASE_URL`
   - `SESSION_SECRET`
   - `APP_NAME`
   - `SEED_SUPERADMIN_EMAIL`
   - `SEED_SUPERADMIN_PASSWORD`
4. Build command:
```bash
npm install && npm run db:init && npm run seed
```
5. Start command:
```bash
npm start
```

## Important
This is a professional SaaS starter converted from your Apps Script concept. It is multi-client ready and separates Smart Data users from client users.
