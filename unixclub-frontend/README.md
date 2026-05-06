# uniXclub Frontend

React + Vite frontend for the uniXclub student club platform.

## Current implementation notes

- The Unix Club branding currently uses the existing `unixclub.jpeg` asset because no separate replacement logo asset has been added to this repo yet.
- Paid events are implemented as a gateway-ready verification workflow. Students can submit payment details during registration, and admins verify or reject the payment before final approval.
- A live payment gateway such as Razorpay, Stripe, or PhonePe is not wired yet.
- SMS OTP flows in the UI depend on backend SMS credentials being configured. The backend currently expects Twilio-style environment variables.

## Available flows

- Student registration and login
- Forgot-password OTP via email, SMS, or both
- Event registration
- Attendance submission
- Admin-side payment verification
- Admin-side certificate approval and PDF generation

## Development

```bash
npm install
npm run dev
```
