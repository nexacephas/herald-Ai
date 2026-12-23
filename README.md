# Herald AI

A private, mobile-first workspace for a church media team, built with Next.js,
TypeScript, Tailwind CSS and Supabase.

## Phase 1 setup

### 1. Create a Supabase project

In the Supabase dashboard, create a project and copy its project URL,
publishable key and secret key. Keep the secret key private; it is used only
on the server to send member invitations. Older projects can use their
legacy `service_role` key by setting `SUPABASE_SERVICE_ROLE_KEY` instead.

In **Authentication → Providers → Email**, disable public sign-ups. Members
will join through admin invitations.

### 2. Apply the database migration

Open [`supabase/migrations/0001_phase1.sql`](./supabase/migrations/0001_phase1.sql)
in VS Code. Copy only the SQL statements from that file—not this Markdown
link—into the Supabase project's **SQL Editor**, then run them. The migration
creates team profiles, church settings, role helpers, RLS policies, the auth
profile trigger and the private logo bucket.

### 3. Create the first admin

In **Authentication → Users**, add the first admin user. The migration creates
a `member` profile for existing auth users and its trigger handles new ones.
In SQL Editor, promote the first admin, replacing the email below:

```sql
update public.profiles
set role = 'admin'
where email = lower('admin@example.com');
```

Admins can then invite members from **Team** in Herald AI and promote trusted
members to admin.

### 4. Configure local environment

Copy `.env.example` to `.env.local` and fill in the values:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
SUPABASE_SECRET_KEY=your-supabase-secret-key
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Add `http://localhost:3000/auth/callback` to the Supabase project's allowed
redirect URLs. For deployment, add your Vercel domain's matching callback URL
and set `NEXT_PUBLIC_SITE_URL` to that domain.

### 5. Run locally

Use Node.js 22.18 or newer for dependency compatibility.

```bash
npm install
npm run dev
```

Open `http://localhost:3000` and sign in with the first admin account.

## Phase 1 checks

- An unauthenticated visitor sees the sign-in page; there is no public
  registration flow.
- A non-invited account cannot access protected team pages without a profile.
- An admin can save the church name, logo, colours, fonts, service times,
  address and social handles.
- Logo upload accepts PNG, JPG and WebP files up to 5 MB and uses private
  Supabase Storage with team-aware RLS.
- An admin can invite a member, view team roles and change another member's
  role. The current admin cannot change their own role or remove the last
  remaining admin.
- A member can access the workspace but cannot access admin settings.

## Environment variables

| Variable | Used by | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Browser and server | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Browser and server | Public Supabase key; protected by RLS |
| `SUPABASE_SECRET_KEY` | Server only | Sends admin invitations; bypasses RLS |
| `NEXT_PUBLIC_SITE_URL` | Server | Builds the auth invitation callback URL |

For older Supabase projects, `SUPABASE_SERVICE_ROLE_KEY` is also accepted as a
legacy alternative. Never expose either privileged key in a `NEXT_PUBLIC_`
variable or commit it to source control.
