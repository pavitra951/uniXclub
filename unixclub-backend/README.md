# uniXclub Backend

Express + MongoDB backend for the uniXclub platform.

## Current implementation notes

- Paid event support is implemented as a verification workflow, not a live payment gateway integration.
- Student registrations for paid events are stored with payment metadata and remain pending until an admin verifies or rejects the payment.
- Password reset OTP can be sent by email, SMS, or both.
- SMS delivery currently expects Twilio-compatible credentials through environment variables.

## Required environment variables

Copy `.env.example` to `.env` and fill in your local credentials.

## Development

```bash
npm install
npm start
```
