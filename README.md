# Da Gurkha Liverpool

Website for **Da Gurkha Fine Dining**, a Nepalese restaurant at 114 South Road, Waterloo, Liverpool.

**Live site:** [dagurkhafinedining.com](https://dagurkhafinedining.com)

## Pages

| Page | Route | Content |
| --- | --- | --- |
| Home | `/` | About the restaurant, food and review carousels, team, opening hours, map |
| Menu | `/menu` | Full menu in tabs: Chef Specials, Starters, Main Courses, Fresh from Grill, Rice, Breads and Sides, Vegan, Kids |
| Contact | `/contact` | Contact details and a form with two modes: message or table booking request |

## Features

- **Message and booking request form.** One form with two modes. The customer sends a general message or a table booking request. Each submission goes to the restaurant inbox by email. The customer gets an automatic confirmation email. A booking request is not a reservation system: the staff read the email and confirm the booking themselves.
- **Booking rules on the server.** The party size must be 1–20 people. The date must not be in the past and must not be a Monday (the restaurant is closed). The time must be a 15-minute slot from 16:00 to 22:00. The phone number must have a valid format.
- **Form protection.** Google reCAPTCHA v2, two hidden honeypot fields, input validation (`validator`) and a limit of 5 submissions per IP address in 15 minutes (`express-rate-limit`).
- **Security headers.** Helmet sets HTTP security headers and a Content Security Policy.
- **Front end.** Mobile navigation overlay, parallax hero image, food and review carousels, loading screen, and a "Book a table" button that opens the booking form directly (`/contact#booking`).
- **SEO.** Page titles and `sitemap.xml`.

## Table ordering by QR code (built, not in use)

The code also includes a table ordering system. It is complete, but the restaurant does not use it, so it is not active.

1. The guest scans a QR code on the table. The code opens `/scan`.
2. The server makes a JWT token that expires after 15 minutes and redirects the guest to `/order`. Without a valid token, `/order` shows an error page.
3. The guest enters the table number, selects dishes from the menu and adds comments.
4. The server emails the order with a 4-digit order number to the restaurant. If the guest gives an email address, they get a copy.

`src/generate_qr.js` makes the QR code image (`qrcode` package).

## Tech stack

- Node.js and Express
- HTML, CSS and vanilla JavaScript
- Nodemailer, Helmet, express-rate-limit, validator, jsonwebtoken, qrcode, dotenv
- Hosting: Render

## Project structure

```
DagGurkhaLiverpool/
├── server/
│   └── server.js        # Express server: page routes, contact/booking form, QR ordering
├── public/              # HTML pages, CSS, fonts, images (content/), sitemap.xml
├── src/
│   ├── script.js        # Navigation, carousels, form toggle and submit
│   ├── order.js         # QR ordering page logic
│   └── generate_qr.js   # Makes the QR code image
└── package.json
```

## Run locally

1. Install the dependencies:
   ```bash
   npm install
   ```
2. Make a `.env` file in the project root:
   ```
   EMAIL_USER=your-gmail-address
   EMAIL_PASS=your-gmail-app-password
   JWT_SECRET=any-long-random-string
   RESTAURANT_ORDER_EMAIL=optional-inbox-for-orders
   ```
   `EMAIL_PASS` must be a Gmail App Password. `JWT_SECRET` is necessary only for QR ordering. If `RESTAURANT_ORDER_EMAIL` is not set, orders go to `EMAIL_USER`.
3. Start the server:
   ```bash
   node server/server.js
   ```
4. Open http://localhost:3000.

## Author

Built and maintained by [Dmytro Honchar](https://getdima.co.uk).
