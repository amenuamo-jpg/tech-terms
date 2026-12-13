# TechTerms security model

TechTerms uses a bundled, immutable `terms.json` dataset. The application has no
public write endpoint, database credentials, or user account system. Every
dictionary entry is read-only in the browser.

- Public users can only read the bundled dataset.
- The public dictionary bundle is immutable and the app performs no public
  write operations.
- Supabase Auth uses email/password sessions stored on the device. The public
  anon key is used only with RLS-protected REST requests.
- Admin operations are restricted by `is_admin()` policies and the
  `profiles.role = 'admin'` check.
- User progress and analytics are isolated by `auth.uid()`.
- User input is normalized and length-limited before filtering.
- Dynamic content is bound with `textContent` and DOM node creation, never
  `innerHTML`.
- A strict Content Security Policy is supplied by the HTML meta policy and
  deployment headers.
- Bookmarks are stored only in the current browser's `localStorage`.
- Community submission and moderation features are intentionally omitted;
  there is no unauthenticated submission path.
