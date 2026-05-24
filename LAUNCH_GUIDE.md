# LSSA ATM Launch Guide

This guide explains how to turn the current LSSA ATM prototype into a hosted website and where to place Supabase and Pesapal keys.

## 1. Know What You Have Now

Current folder:

```text
C:\Users\FUTUREUP\Documents\Codex\2026-05-23\can-u-create-me-an-online
```

Main website files:

```text
index.html
styles.css
app.js
README.md
DEPLOYMENT.md
.env.example
netlify.toml
```

The current website is a working front-end prototype. It stores demo data in the browser. For real Supabase, Pesapal, fingerprints, PIN security, and receipts, you need a backend.

## 2. Create Supabase Project

1. Go to Supabase and create a project.
2. Open your project dashboard.
3. Find your Project URL and anon/publishable key.
4. Create the tables from `DEPLOYMENT.md`.
5. Turn on Row Level Security.

Frontend-safe values:

```text
SUPABASE_URL
SUPABASE_ANON_KEY
```

Server-only value:

```text
SUPABASE_SERVICE_ROLE_KEY
```

Never place `SUPABASE_SERVICE_ROLE_KEY` in `app.js`, `index.html`, GitHub, or any public website file.

## 3. Get Pesapal Keys

1. Create or log into your Pesapal merchant/developer account.
2. Get your consumer key and consumer secret.
3. Start with sandbox credentials first.
4. Later switch to live credentials after testing.

Server-only values:

```text
PESAPAL_CONSUMER_KEY
PESAPAL_CONSUMER_SECRET
PESAPAL_CALLBACK_URL
PESAPAL_IPN_URL
```

Pesapal secret keys must be used from a backend route, not directly in browser JavaScript.

## 4. Recommended Hosting Setup

Use Netlify for the frontend and Netlify Functions for the backend, or use Netlify for frontend plus Render/Railway/Fly.io for the backend.

Best simple path:

```text
Frontend: Netlify
Backend: Netlify Functions
Database: Supabase
Payments: Pesapal API through backend functions
```

Required backend functions:

```text
/.netlify/functions/admin-bootstrap
/.netlify/functions/auth-login
/.netlify/functions/admin-register-student
/.netlify/functions/admin-deposit
/.netlify/functions/admin-fee-withdraw
/.netlify/functions/student-transfer
/.netlify/functions/student-withdraw
/.netlify/functions/transactions
/.netlify/functions/receipts
/.netlify/functions/pesapal-order
/.netlify/functions/pesapal-callback
/.netlify/functions/pesapal-ipn
/.netlify/functions/webauthn-register-options
/.netlify/functions/webauthn-register-verify
/.netlify/functions/webauthn-login-options
/.netlify/functions/webauthn-login-verify
```

## 5. Upload Demo Website To Netlify

For the current static demo:

1. Go to Netlify.
2. Use Netlify Drop or create a new site.
3. Upload this whole folder or connect a GitHub repository.
4. Netlify should use `netlify.toml`.
5. Publish directory is the project root.
6. No build command is needed for the current prototype.

After upload, Netlify gives you a temporary URL. You can later connect your own domain.

## 6. Add Environment Variables In Netlify

In Netlify site settings, add these environment variables:

```text
APP_NAME=LSSA ATM
APP_URL=https://your-domain.com
CURRENCY=UGX
SUPABASE_URL=your_supabase_project_url
SUPABASE_ANON_KEY=your_supabase_anon_or_publishable_key
SUPABASE_SERVICE_ROLE_KEY=your_server_only_service_role_key
PESAPAL_ENVIRONMENT=sandbox
PESAPAL_CONSUMER_KEY=your_pesapal_key
PESAPAL_CONSUMER_SECRET=your_pesapal_secret
PESAPAL_CALLBACK_URL=https://your-domain.com/.netlify/functions/pesapal-callback
PESAPAL_IPN_URL=https://your-domain.com/.netlify/functions/pesapal-ipn
PESAPAL_IPN_ID=your_registered_pesapal_ipn_id
TRANSACTION_FEE_UGX=150
FEE_ACCOUNT_NUMBER=LSSA-FEES
SESSION_SECRET=make_a_long_random_secret
ENCRYPTION_KEY=make_a_long_random_key
BOOTSTRAP_SECRET=make_a_temporary_admin_setup_secret
```

Mark sensitive values as secret where Netlify allows it.

## 7. Connect Your Domain

1. Buy a domain or use one you already own.
2. Add the domain to Netlify.
3. Follow Netlify DNS instructions.
4. Wait for DNS to update.
5. Enable HTTPS.
6. Update `APP_URL`, Pesapal callback URL, and IPN URL to the final domain.

## 8. Prepare Supabase And First Admin

1. Open Supabase SQL Editor.
2. Run the SQL in `supabase/schema.sql`.
3. Confirm the `LSSA-FEES` system account exists.
4. Deploy the site to Netlify.
5. Call `/.netlify/functions/admin-bootstrap` once with your `BOOTSTRAP_SECRET`, admin account, admin name, and PIN.
6. Remove or rotate `BOOTSTRAP_SECRET` after your first admin is created.

## 9. Before Going Live With Real Money

Do not launch real payments until these are complete:

- PINs are hashed, not stored as plain text.
- Admin/student roles are enforced by the backend.
- Supabase Row Level Security is enabled and tested.
- Pesapal callbacks and IPNs are verified server-side.
- Withdrawal receipts are stored in Supabase.
- Fingerprint login uses server-side WebAuthn verification.
- You have backups, audit logs, and school approval policies.

## 10. My Recommendation

Launch the current version first as a private demo on Netlify. Then build the backend in phases:

1. Supabase tables and receipt storage.
2. Admin registration/deposits connected to Supabase.
3. Student login, balance, transfers, withdrawals.
4. Admin-controlled fee account with UGX 150 fee posting.
5. Pesapal parent deposits.
6. Fingerprint/passkey login.
7. Final domain and live payment testing.
