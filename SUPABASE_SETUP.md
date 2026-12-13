# Supabase setup

1. Create a Supabase project.
2. In the SQL editor, run `supabase/schema.sql`.
3. Optionally run `supabase/seed.sql` to load the bundled 130-term dictionary.
4. Copy `auth-config.example.js` to `auth-config.js`.
5. Set the public project URL and public anon key in `auth-config.js`.
6. In Supabase Auth, enable the Google provider and add the Google OAuth
   client credentials.
7. Add the app's current page URL (for example, the production `index.html`
   URL or local development URL) to the Supabase Auth redirect allow list.
8. Create the first admin account through the app, then run this SQL:

```sql
update public.profiles
set role = 'admin'
where email = 'the-admin-email@example.com';
```

Never put the Supabase service-role key in `auth-config.js`, any frontend file,
or any PWA asset. The public anon key is intentionally safe for browser use
when the RLS policies in `schema.sql` are enabled.

Email confirmation and password recovery redirects are configured in the
Supabase Auth dashboard. The app uses the built-in Auth REST endpoints and
PostgREST, without an external JavaScript SDK.
