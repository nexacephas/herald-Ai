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

If you already ran the migration and see a `permission denied for table
profiles` error in Herald AI, run these grants in the Supabase SQL Editor.
They grant table access to signed-in users; the RLS policies still restrict
which rows and operations each role can use:

```sql
grant select, update on table public.profiles to authenticated;
grant select, insert, update on table public.church_settings to authenticated;
```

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
CLOUDFLARE_ACCOUNT_ID=your-cloudflare-account-id
CLOUDFLARE_API_TOKEN=your-workers-ai-api-token
```

Add `http://localhost:3000/auth/callback` to the Supabase project's allowed
redirect URLs. For deployment, add your Vercel domain's matching callback URL
and set `NEXT_PUBLIC_SITE_URL` to that domain. Cloudflare values are used only
by server routes and must never use a `NEXT_PUBLIC_` prefix.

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

## Phase 2: Flyer studio

After your admin has saved the brand kit, sign in and open **Create flyer**.
Choose a Sunday service, midweek service, programme, birthday, wedding,
thanksgiving, Christmas or Easter template. Edit the text, optionally upload a
photo, select one of the four output sizes and download the PNG.

Photo uploads stay in the browser and are included in the exported image;
they are only stored in Supabase when you choose **Save to History**. All
flyer text is drawn by the app and automatically wraps/fits within the layout.

### Phase 2 checks

- Check all eight templates and verify the headline, supporting message, date
  and venue fields update the live preview.
- Change between 1080×1080, 1080×1350, 1080×1920 and 1920×1080 and confirm the
  preview adapts to each aspect ratio.
- Upload a PNG, JPG or WebP photo under 10 MB; check that it appears in the
  preview and that removing it restores the graphic background.
- Download each size and verify the PNG dimensions match the selected size.
- Try a long headline and message; confirm the text wraps within the design.

## Mobile app navigation and installation

Signed-in pages use a compact top bar, profile sheet and fixed bottom tabs.
Admins see Brand and Team; members see the shared design tools and History.
The profile sheet includes a persistent Light/Dark appearance toggle. The
flyer editor switches between Edit and Preview on phones and keeps Download
above the bottom tab bar.

Herald AI includes a web manifest and home-screen icons. On Android, open the
site in Chrome and choose **Install app** or **Add to Home screen**. On iPhone
or iPad, open the site in Safari, tap **Share**, then choose **Add to Home
Screen**. The app opens in standalone display mode; it still requires an
internet connection for sign-in and Supabase features.

## Phase 3: Lyrics, scripture graphics and History

Before using the Phase 3 libraries, apply
[`supabase/migrations/0002_phase3.sql`](./supabase/migrations/0002_phase3.sql)
in the Supabase SQL Editor. Copy only the SQL statements from the file. This
migration adds the searchable song library, design history, RLS policies and
the private `design-assets` storage bucket. Do not rerun `0001_phase1.sql`.

### Lyric slides

Open **Create → Lyric slides**, paste lyrics or import a `.docx`/`.txt` file,
then split and review the slides. Herald AI does not fetch or generate lyrics.
Edit slide text, reorder, merge or split within a section, and append a repeated
chorus. Export a plain-text file with a blank line between slides or download
individual 1920×1080 PNGs in a ZIP. Songs can be saved to and searched in the
team library; designs can also be saved to History.

### Verse and quote graphics

Open **Create → Verse graphic**. Scripture lookups use the World English Bible
(WEB), a public-domain translation, through the authenticated server route.
Scripture is never generated by AI and cannot be edited in the graphic editor.
You can also type or paste your own quote and attribution. All text is drawn by
the app and auto-fitted; text that cannot fit is reported rather than clipped.
Source: [World English Bible copyright information](https://ebible.org/eng-web/copyright.htm).

### History

Saved flyers, lyric slide exports and verse/quote graphics appear under
**History**. Reopen returns to the editable design, Duplicate adds another
team-history entry, and the original export remains available to download.
Saved assets use private Supabase Storage with team-aware RLS and expiring
signed download links.

### Phase 3 checks

- Apply `0002_phase3.sql`, then save and search a song with lyrics containing
  words from its title and verses.
- Import a `.txt` and `.docx` song; check that line text and section boundaries
  are preserved, then edit/reorder slides and export both formats.
- Look up a WEB reference such as John 3:16 and verify its translation/source;
  invalid references should show an error. Create a quote graphic separately.
- Save each design type to History; reopen, duplicate and download its export.
- Switch Light/Dark from the profile sheet, reload, and confirm the choice
  persists on the device.

## Phase 4: AI writing and backgrounds

Apply
[`supabase/migrations/0003_phase4.sql`](./supabase/migrations/0003_phase4.sql)
after `0002_phase3.sql`. It adds the team-wide AI background library and its
RLS policies. The migration reuses the private `design-assets` bucket created
by Phase 3.

### Configure Cloudflare Workers AI

1. In Cloudflare, open **Workers AI → Use REST API** and create a Workers AI
   API token. The token needs **Workers AI - Read** and **Workers AI - Edit**
   permissions.
2. Copy your Cloudflare **Account ID** and add it and the API token to
   `.env.local` as `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN`.
3. Add both variables to Vercel's server-side environment settings. Do not
   expose the token in browser code or a `NEXT_PUBLIC_` variable. Restart the
   local dev server after changing `.env.local`.

Herald AI uses the current Cloudflare model IDs
[`@cf/meta/llama-3.3-70b-instruct-fp8-fast`](https://developers.cloudflare.com/workers-ai/models/llama-3.3-70b-instruct-fp8-fast/)
for writing and
[`@cf/black-forest-labs/flux-1-schnell`](https://developers.cloudflare.com/workers-ai/models/flux-1-schnell/)
for backgrounds. All model calls are server-side through one provider module.

The Cloudflare Workers AI free allocation is **10,000 Neurons per account per
day**, resetting at 00:00 UTC. It is shared across that Cloudflare account's
Workers AI usage. On the Free Workers plan, requests stop when the allowance
is exhausted; paid-plan overage is billed. Herald AI shows a friendly retry
message when Cloudflare reports a quota or rate limit. See Cloudflare's
[current pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/)
and [rate limits](https://developers.cloudflare.com/workers-ai/platform/limits/)
before increasing usage.

### AI writing and images

Open **Create → AI writing** for editable captions, hashtags, announcement
scripts or sermon summaries based on details and notes you provide. Review
names, dates and claims before publishing. AI writing does not generate lyrics
or scripture.

Open **Create → AI backgrounds** to generate a visual background from a
prompt. Prompts instruct FLUX to avoid text and people; review each generated
image before use. Save backgrounds to the team library, download them, or
choose **Use in flyer** to load one into the flyer editor. The app always draws
flyer text separately from AI-generated images.

### Phase 4 checks

- Apply `0003_phase4.sql` after the Phase 3 migration and configure the two
  server-only Cloudflare variables.
- Generate each AI writing type, edit the result, and copy it. Check invalid
  input and quota/configuration errors are shown clearly.
- Generate a background, review and save it, reload the library, then reuse it
  in the flyer editor.
- Confirm AI text/images work only for signed-in team members and that
  scripture and lyrics remain user/source-supplied rather than AI-generated.

## Environment variables

| Variable | Used by | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Browser and server | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Browser and server | Public Supabase key; protected by RLS |
| `SUPABASE_SECRET_KEY` | Server only | Sends admin invitations; bypasses RLS |
| `NEXT_PUBLIC_SITE_URL` | Server | Builds the auth invitation callback URL |
| `CLOUDFLARE_ACCOUNT_ID` | Server only | Cloudflare Workers AI account |
| `CLOUDFLARE_API_TOKEN` | Server only | Workers AI REST API token; Read and Edit permissions |

For older Supabase projects, `SUPABASE_SERVICE_ROLE_KEY` is also accepted as a
legacy alternative. Never expose either privileged key in a `NEXT_PUBLIC_`
variable or commit it to source control.
