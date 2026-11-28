# SAI SRI COMPUTERS — React Website

A responsive, single-page business website for **SAI SRI COMPUTERS**, Ravulapalem. Built with React, Vite, Lucide icons and plain CSS.

## Included sections

- Home / hero section
- About the business
- Products and services
- Responsive gallery with illustrative Unsplash photos, including CCTV/security cameras
- Swipeable services and gallery card sliders with previous/next arrows
- Opening hours
- Location and Google Maps directions
- Contact links: phone and WhatsApp
- Customer help chatbot for services, directions, opening hours, and contact details
- Chatbot header uses the shared mascot image
- Light/dark theme switch with the preference saved in the browser
- Optional-consent visitor analytics with a protected admin dashboard
- Collapsible mobile navigation menu with keyboard-accessible controls
- Mobile responsive layout

## Business details used

- **Business:** SAI SRI COMPUTERS
- **Categories:** Computer Accessories Shop, Computer Repair Service, Security System Installation Service, Computer Networking Service
- **Description:** Laptops, desktops, printers, toners, networking, CCTV cameras and software. Sales & service available.
- **Established:** 17 September 2010
- **Phone:** 094418 66777
- **WhatsApp:** https://wa.me/919441866777
- **Address:** NH 16 Road, Near SBH Bank, Ravulapalem, Andhra Pradesh 533238
- **Monday–Saturday:** 9:30 AM – 9:00 PM
- **Sunday:** 9:00 AM – 5:00 PM

## Run locally

1. Install **Node.js LTS** from https://nodejs.org/
2. Extract the project ZIP.
3. Open the extracted folder in VS Code.
4. Open the VS Code terminal (**Terminal → New Terminal**).
5. Run:

   ```bash
   npm install
   npm run dev
   ```

6. Open the local URL shown in the terminal (usually `http://localhost:5173`).

## Create a production build

```bash
npm run build
```

The production website will be generated in the `dist` folder. Upload the contents of `dist` to your hosting provider.

## Host on GitHub Pages

This project includes a GitHub Actions workflow that builds and publishes the website whenever you push to the `main` or `master` branch.

1. Create a new repository on GitHub.
2. In VS Code, open this project and use **Source Control → Initialize Repository**, then commit and publish the project to your new GitHub repository. Include `src`, `index.html`, `package.json`, `package-lock.json`, `vite.config.js` and `.github`; do not upload `node_modules`.
3. In the GitHub repository, open **Settings → Pages** and set the build and deployment source to **GitHub Actions**.
4. Push your commit. Open the repository's **Actions** tab and wait for **Deploy to GitHub Pages** to finish. The workflow will show your published website URL.

Future pushes to `main` or `master` will publish updates automatically.

## Visitor analytics setup (Supabase)

The analytics dashboard uses Supabase Auth and PostgreSQL. Tracking is disabled until a visitor accepts the analytics consent prompt. The site continues to work normally if Supabase has not been configured.

1. Create a free Supabase project at https://supabase.com/.
2. In the Supabase SQL Editor, run `supabase/migrations/20261128000000_visitor_analytics.sql`.
3. In **Authentication → Users**, create an administrator user with an email and password.
4. In the SQL Editor, assign the dashboard role to that account, replacing the email:

   ```sql
   update auth.users
   set raw_app_meta_data =
     coalesce(raw_app_meta_data, '{}'::jsonb) || '{"analytics_role":"admin"}'::jsonb
   where email = 'admin@example.com';
   ```

   Sign out and sign back in after changing the role so Supabase issues a fresh access token. Do not assign this role through user-editable metadata.
5. In **Project Settings → API**, copy the Project URL and the public anon/publishable key. Create `.env.local` from `.env.example` and fill in:

   ```env
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=your-public-anon-or-publishable-key
   ```

6. To deploy analytics through GitHub Pages, add repository **Actions variables** named `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` under **Settings → Secrets and variables → Actions → Variables**, then push a commit to trigger a new deployment. These are public client settings, not service credentials; database row-level security protects the stored records.
7. Open `https://srinu1372-beep.github.io/sai-sri-computers-website/#/admin/analytics` and sign in with the administrator account.

### Analytics and privacy notes

- The visitor ID is a random UUID stored in local browser storage only after consent. It is not created from an IP address or device fingerprint.
- The database stores page/section, timestamp, browser, operating system, device category and referrer hostname. Full referrer URLs, IP addresses, passwords, form contents and precise location are not stored by this app.
- The dashboard refreshes every 30 seconds; active visitors are sessions with a heartbeat in the last two minutes.
- Browser-based duration is approximate and can be shortened if a browser closes before its final event is sent.
- Country/state/city fields are available in the schema, but location is intentionally not inferred or sent to a third-party geolocation service. It will show as unavailable unless you add a location source that meets your privacy requirements.
- The consent choice can be changed through **Privacy settings** in the footer. Declining prevents new analytics events; previously stored aggregate/event records are not automatically deleted.
- The Supabase free plan has usage limits and can change over time. Review Supabase pricing and your applicable privacy/cookie requirements before launch.
- Never expose a Supabase `service_role` key in this frontend or in GitHub Pages build variables.

## Customization

- Edit business text and services in `src/main.jsx`.
- Replace `src/assets/sai-sri-computers-brand.jpg` to use a different brand logo.
- Change colors, spacing and responsive styling in `src/styles.css`.
- Customize dark theme colors in `src/theme.css`.
- Replace the CSS-built hero illustration or the image URLs in `galleryItems` in `src/main.jsx` with your own shop/product photos.
- Update the phone, WhatsApp URL or address constants near the top of `src/main.jsx` if the business details change.

## Notes

- Phone and WhatsApp links are already connected.
- The directions link opens Google Maps using the supplied address.
- The chatbot uses built-in FAQ responses and does not send customer messages to an external AI service.
- Opening hours are displayed as supplied. Confirm holiday hours separately.
- No contact form backend is included; WhatsApp is provided as the direct enquiry channel.
