# LSSA ATM Deployment And Integration Checklist

## Recommended Build Path

For a real online version, the best option is a full-stack app:

- Frontend: the current LSSA ATM interface.
- Backend: Node.js/Express, Next.js API routes, Laravel, or Django.
- Database: Supabase Postgres.
- Auth: account number + PIN plus WebAuthn fingerprint/passkey login.
- Payments: Pesapal through backend API routes only.
- Hosting: Vercel, Render, Railway, Fly.io, Supabase Edge Functions, or a VPS.

Static hosting alone is fine for the demo, but not enough for real money, fingerprints, or secure Pesapal keys.

## Supabase Tables

Suggested starting schema:

```sql
create table students (
  id uuid primary key default gen_random_uuid(),
  account_number text unique not null,
  full_name text not null,
  class_name text not null,
  pin_hash text not null,
  balance_ugx bigint not null default 0,
  created_at timestamptz not null default now()
);

create table transactions (
  id uuid primary key default gen_random_uuid(),
  student_account text not null references students(account_number),
  type text not null,
  description text not null,
  amount_ugx bigint not null,
  created_by text not null,
  created_at timestamptz not null default now()
);

create table system_accounts (
  id uuid primary key default gen_random_uuid(),
  account_number text unique not null,
  name text not null,
  balance_ugx bigint not null default 0,
  controlled_by text not null,
  created_at timestamptz not null default now()
);

create table receipts (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid references transactions(id),
  student_account text not null,
  receipt_html text not null,
  created_at timestamptz not null default now()
);

create table webauthn_credentials (
  id uuid primary key default gen_random_uuid(),
  owner_type text not null,
  owner_account text not null,
  credential_id text unique not null,
  public_key text not null,
  created_at timestamptz not null default now()
);
```

Use Row Level Security. Keep admin-only writes behind backend routes or Supabase policies that cannot be bypassed.

## Pesapal Flow

Backend routes to build:

- `POST /.netlify/functions/auth-login` logs in admins and students.
- `POST /.netlify/functions/admin-register-student` registers students.
- `POST /.netlify/functions/admin-deposit` posts admin deposits.
- `POST /.netlify/functions/admin-fee-withdraw` withdraws from the admin fee account.
- `POST /.netlify/functions/student-transfer` transfers funds between students.
- `POST /.netlify/functions/student-withdraw` creates withdrawal receipts.
- `GET /.netlify/functions/transactions` returns transaction history.
- `GET /.netlify/functions/receipts` returns stored receipts.
- `POST /.netlify/functions/pesapal-order` creates a Pesapal order from parent portal input.
- `GET /.netlify/functions/pesapal-callback` handles the parent returning from checkout.
- `POST /.netlify/functions/pesapal-ipn` receives Pesapal payment notifications.
- `POST /.netlify/functions/webauthn-register-options` creates fingerprint registration options.
- `POST /.netlify/functions/webauthn-register-verify` verifies fingerprint registration.
- `POST /.netlify/functions/webauthn-login-options` creates fingerprint login options.
- `POST /.netlify/functions/webauthn-login-verify` verifies fingerprint login.

Flow:

1. Parent enters student account, UGX amount, and telephone number.
2. Frontend sends those details to your backend.
3. Backend validates the student account and creates a Pesapal order.
4. Parent pays on Pesapal.
5. Pesapal sends IPN to your backend.
6. Backend verifies the payment with Pesapal.
7. Backend updates Supabase balance, transaction, and receipt records.

## Fingerprint Login

Browsers expose fingerprint login through WebAuthn/passkeys. Production requires:

- Backend-created registration challenge.
- Backend-created login challenge.
- Stored credential public key in Supabase.
- Server-side verification of every login attempt.

The prototype has the UI and browser enrollment path, but it does not perform production-grade verification yet.

## Receipt Storage

Receipts should be stored in Supabase:

- As rows in a `receipts` table for searching.
- Optionally as generated PDFs in a private Supabase Storage bucket.
- Linked to the transaction and student account.

## Domain Hosting

1. Deploy the frontend and backend.
2. Add your domain to the host.
3. Point DNS records to the host.
4. Enable HTTPS.
5. Add environment variables from `.env.example`.
6. Set Pesapal callback and IPN URLs to the live domain.
7. Test Pesapal sandbox before going live.

## Production Banking Requirements

Before real use, add:

- PIN hashing, never plain text PINs.
- Admin roles and approval controls.
- UGX 150 transaction fees posted atomically with each payment, withdrawal, transfer, or deposit.
- Audit logs for every action.
- Rate limits and fraud monitoring.
- Backups and recovery procedures.
- Legal, school policy, privacy, and financial compliance review.
