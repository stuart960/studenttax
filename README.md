# LSSA ATM

LSSA ATM is a school banking prototype using UGX. It includes:

- Admin page for student registration, deposits, fingerprint enrollment, and transaction viewing.
- Student page for account-number/PIN login, fingerprint login demo, transfers to fellow students, withdrawals, and receipt printing.
- Parent portal where a parent enters student account number, amount, and phone number before paying through the future Pesapal flow.
- Receipt archive for later access.
- UGX 150 transaction fee on deposits, transfers, withdrawals, and parent payments. The fee is credited to an admin-controlled fee account that can be withdrawn by admin.
- Supabase and Pesapal configuration placeholders.

This version is still a safe front-end prototype:

- Data is stored in browser `localStorage`.
- Parent Pesapal payment posts a demo deposit instead of charging real money.
- Fingerprint enrollment uses WebAuthn where available, but production verification requires a backend.
- Real Pesapal secrets and Supabase service-role keys must never be placed in browser JavaScript.

## Run Locally

Open `index.html` in a browser, or serve the folder with a static server. In this Codex session it is available at:

```text
http://127.0.0.1:8090
```

## Demo Logins

Admin:

```text
Account: ADMIN001
PIN: 0000
```

Students:

```text
Account: LSSA1001
PIN: 1234

Account: LSSA1002
PIN: 4321
```

## Next Production Step

The backend scaffold now lives in `netlify/functions`, with the Supabase schema in `supabase/schema.sql`. Deploy it through Netlify Functions, then connect the frontend forms to those endpoints.
