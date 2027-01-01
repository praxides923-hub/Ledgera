# Ledgera integration setup and blockers

**Last checked:** 1 January 2027  
**Project:** Ledgera (dsgbcajhoyinolpawida)  
**Client site:** https://praxides923-hub.github.io/Ledgera/client.html

This document separates code support from a real provider connection. A provider is only **Connected** after its credentials/consent are configured and a live test succeeds.

## Current verified state

- Supabase Auth is the account system used by the client workspace. Email/password sign-in code is present.
- Google OAuth code is present in client.html, but Google is not configured in the Supabase Auth project. This is why Supabase can return an unsupported/not-enabled provider error.
- The private client-uploads Storage bucket exists and is marked non-public. Its policies restrict uploads to a user's own folder and reads to that user or an authorised Ledgera owner/worker.
- Row Level Security is enabled on the main Ledgera tables.
- Supabase Vault is installed. A Vault-backed credential-reference table and server-role-only store/read/revoke functions are now deployed. No provider credentials have been stored yet. Never put provider secrets in browser JavaScript or ordinary client-readable tables.
- The ledgera_connections table currently has zero rows. It stores basic connection status/scopes only; provider credentials and provider-specific adapters have not yet been connected.
- The gateway currently recognises provider names but refuses writes until a real adapter and approval workflow exist.
- The current AI analysis function uses sample data. A live model key and a server-side AI adapter are still required.
- Security hardening migration 20270101033545_ledgera_restrict_privileged_rpc_execution was applied and committed. Anonymous access to trigger functions and membership helper RPCs was removed. Three signed-in-only SECURITY DEFINER functions remain flagged because they are intentionally used by RLS or owner-checked review operations; they still need a deeper schema-level review before production customer data.

## Owner actions required

### 1. Google sign-in (the immediate blocker)

1. Open [Google Auth Platform clients](https://console.cloud.google.com/auth/clients) and select/create a Google Cloud project.
2. Create an OAuth Client ID with application type **Web application**.
3. Add this authorised JavaScript origin:
   https://praxides923-hub.github.io
4. Add this authorised redirect URI:
   https://dsgbcajhoyinolpawida.supabase.co/auth/v1/callback
5. Save the Google Client ID and Client Secret.
6. In Supabase Dashboard → Authentication → Sign In / Providers → Google, enable Google and enter those two values.
7. In Supabase Dashboard → Authentication → URL Configuration, allow this redirect URL:
   https://praxides923-hub.github.io/Ledgera/client.html
8. If the Google consent screen is in Testing mode, add the Google account used for testing as a test user.

**Common rejection reasons**
- Unsupported provider / provider is not enabled: Google is still disabled in Supabase or the settings were not saved.
- redirect_uri_mismatch: the callback URL in Google Cloud does not exactly match the Supabase callback above.
- invalid_client: the Client ID/Secret pair is wrong, incomplete, or from a different Google project.
- App blocked / access denied during testing: the account is not on the OAuth test-user list, or Google requires additional consent-screen verification.

Email/password sign-in can still be used while Google is being configured.

### 2. Live AI model (OpenAI)

ChatGPT access is not the same as API access. Ledgera needs a separate API project/key, and API usage is billed separately from a ChatGPT subscription.

Owner action:
1. Create a project API key in the [OpenAI API dashboard](https://platform.openai.com/api-keys).
2. Prefer a restricted project/service-account key with a usage budget.
3. In Supabase Dashboard → Edge Functions → Secrets, add it as OPENAI_API_KEY.

Do not paste the secret into chat, GitHub, or client.html. After the secret exists, the server-side AI adapter can be deployed and tested.

### 3. Google Sheets

Owner action:
- Enable the Google Sheets API in the same or a dedicated Google Cloud project.
- Configure OAuth consent and grant only the minimum scopes needed. Google recommends narrow scopes such as drive.file where they fit the workflow.
- Authorise the Google account whose spreadsheets Ledgera should access.

Google sign-in and Google Sheets data access are separate permissions. A successful Google login does not automatically grant spreadsheet access.

### 4. Excel and Power BI

Owner action:
- Create a Microsoft Entra app registration.
- Provide its tenant ID, application/client ID, and a client secret or certificate through the secure backend setup.
- Grant only the Microsoft Graph/Power BI permissions the chosen workflow needs.
- For Power BI service-principal access, a Power BI administrator must enable the relevant tenant setting and grant the service principal access to the intended workspace.

Some Power BI embedded production scenarios require paid capacity/licensing. We must confirm the intended scenario before enabling a paid feature.

### 5. Tableau

Owner action:
- Provide the Tableau Cloud/Server site URL and site content URL.
- Create a dedicated integration identity and a Personal Access Token (PAT), or configure the supported OAuth route.
- Grant only the workbooks/projects Ledgera should read.

### 6. Xero, QuickBooks and Zoho

Owner action:
- Create the developer app for each accounting platform.
- Supply the client ID and client secret in the secure backend configuration.
- Register the exact OAuth redirect URL provided by the Ledgera adapter.
- Authorise the relevant organisation/company and minimum scopes.

QuickBooks has separate development/sandbox and production credentials. Production access may require Intuit review/approval.

### 7. ERPNext

Owner action:
- Provide the HTTPS URL of the ERPNext instance.
- Create a dedicated API integration user with least-privilege roles.
- Generate that user's API Key and API Secret.
- Add both to secure backend storage; do not use the Administrator password.

### 8. n8n, Make and Zapier

Owner action:
- Provide the active instance/workspace URL and the specific workflow webhook URL or API credentials.
- Use a dedicated credential with the minimum required permissions.
- n8n's public REST API is not available on its Cloud free trial; a webhook-based workflow or a supported plan/self-hosted instance may be needed.

### 9. Twilio, WATI and Africa's Talking

Owner action:
- Create the provider account and complete any required business/number verification.
- For Twilio, provide the account identifier and a restricted API key/secret; configure the approved SMS or WhatsApp sender.
- For WATI, provide its workspace/API endpoint and API token.
- For Africa's Talking, provide the username, API key and any approved sender ID.
- WhatsApp messaging also requires an eligible WhatsApp Business account/number and the provider's approval process.

### 10. M-Pesa (Safaricom Daraja)

Owner action:
1. Register at the [Safaricom Daraja developer portal](https://developer.safaricom.co.ke/).
2. Create a sandbox app and obtain the Consumer Key and Consumer Secret.
3. Confirm the intended API (for example, STK Push, C2B confirmation, or transaction status).
4. For production, complete Safaricom's go-live requirements and provide the approved PayBill/Till/shortcode and required callback details.

We can build and test against the sandbox first. Live money movement must remain disabled until the business account, callbacks, reconciliation, approvals and production credentials have been verified.

### 11. MaxiPay — identity needs confirmation

There are several unrelated payment products using the name “MaxiPay”. Do not send credentials or build against the wrong provider. The owner must provide the exact official website/app URL or a screenshot showing the provider's legal name and developer/API page.

## Secret-handling rules

- Never send API keys, client secrets, passwords, M-Pesa passkeys, Twilio tokens, or refresh tokens in ChatGPT messages.
- Never put secrets in GitHub files, HTML, JavaScript, screenshots, or client-visible database rows.
- Use Supabase Auth for user identity, RLS for row-level access, private Storage for files, and Supabase Vault / Edge Function secrets for provider credentials.
- Use dedicated integration accounts, least-privilege scopes, test/sandbox environments first, and rotate/revoke credentials if they are exposed.
- Do not enable unattended payments, payouts, bulk messages, or destructive writes until the provider adapter, approval gate, idempotency, audit trail and rollback/reconciliation tests pass.

## Implementation order

1. Fix Google sign-in and verify a client can create/sign in to an account.
2. Implement the first provider adapter and connection verification using the Vault-backed secret store.
3. Connect one AI provider and verify a real request.
4. Connect M-Pesa sandbox and payment reconciliation.
5. Connect n8n + messaging (Twilio/WATI/Africa's Talking).
6. Connect ERPNext and accounting platforms.
7. Connect Microsoft/Power BI, Tableau and the remaining data sources.
8. Run the security review and end-to-end tests before inviting real customers.
