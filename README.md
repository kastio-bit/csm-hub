# CSM-HUB

Student platform for the College of Computer Sciences and Mathematics. Static front end (GitHub Pages) with Supabase as the backend.

## Setup
1. Supabase dashboard, SQL Editor: paste and run `supabase/schema.sql`.
2. Authentication, Providers, Email: turn off "Confirm email" (access is gated by admin approval instead).
3. Open the site, create an account, then run the `update ... role = 'admin'` line at the end of `schema.sql` with your email.
4. Push this folder to GitHub, then Settings, Pages, deploy from the main branch.

`js/config.js` holds only the project URL and the publishable key. Never commit a `sb_secret_` key.
