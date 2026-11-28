# SAI SRI COMPUTERS — React Website

A responsive, single-page business website for **SAI SRI COMPUTERS**, Ravulapalem. Built with React, Vite, Lucide icons and plain CSS.

## Included sections

- Home / hero section
- About the business
- Products and services
- Responsive gallery with illustrative Unsplash photos
- Opening hours
- Location and Google Maps directions
- Contact links: phone and WhatsApp
- Customer help chatbot for services, directions, opening hours, and contact details
- Chatbot header uses the shared mascot image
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

## Customization

- Edit business text and services in `src/main.jsx`.
- Change colors, spacing and responsive styling in `src/styles.css`.
- Replace the CSS-built hero illustration or the image URLs in `galleryItems` in `src/main.jsx` with your own shop/product photos.
- Update the phone, WhatsApp URL or address constants near the top of `src/main.jsx` if the business details change.

## Notes

- Phone and WhatsApp links are already connected.
- The directions link opens Google Maps using the supplied address.
- The chatbot uses built-in FAQ responses and does not send customer messages to an external AI service.
- Opening hours are displayed as supplied. Confirm holiday hours separately.
- No contact form backend is included; WhatsApp is provided as the direct enquiry channel.
