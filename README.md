# Egeza: community task platform

Get help. Give help. Get paid safely.

Egeza connects people who post local tasks with trusted doers. Every payment is held in escrow
and released only when the work is approved (or automatically after 48 hours). Disputes follow the
3-tier process from the brief: automated evidence check, in-app mediation, then Egeza Support.

## What's in this version (v1.1, working prototype)
- **Three languages:** English, Amharic (አማርኛ) and Afaan Oromoo, switchable on the welcome screen and in Account. Notifications, chat events and wallet history are translated too.
- **Responsive on every screen:** small phones (320px), large phones, tablets (centred dialogs) and desktop (side navigation + multi-column task grid).
- Post a task in 3 steps (what, where/when, budget) and fund escrow (telebirr, CBE Birr, Chapa, wallet)
- Browse and search open tasks with categories, Near me / Remote and sorting
- Offers with custom prices (escrow tops up or refunds automatically on accept)
- Task chat with photo sharing
- Mark complete with photo proof, notes and GPS check-in; 48h auto-approval timer
- Disputes: Tier 1 automated checks (evidence, timestamp, geolocation) with auto-settlement,
  Tier 2 mediation (guided checklist + settlement split buttons), Tier 3 Support decision.
  Escrow is locked throughout. Auto-escalation after 12h / 24h.
- Wallet: balance, escrow, payouts with 5% service fee, top up and withdraw
- Reviews and ratings, verified badges, public profiles, notifications
- Demo controls: switch between sample users, fast-forward the clock, reset data

Data is stored on the device (localStorage) and payments are simulated. To go live, connect a backend
(see "Next steps").

## Platforms
- Android: `Egeza.apk` (Capacitor native wrapper, Android 8.0+)
- iPhone: the web app (`dist/`), installable from Safari via Share → Add to Home Screen (PWA, works offline)

## Develop
```bash
npm install
npm run dev               # local dev server
npm run build             # PWA web build → dist/  (host on any static host: Netlify, Vercel, GitHub Pages)
NATIVE=1 npx vite build   # web build for the Android app → dist-native/
npx cap sync android      # copy into the Android project (needs Node 24+)
cd android && ./gradlew assembleRelease   # signed APK (needs android/keystore.properties + keystore)
```

## Next steps to production
1. Backend + auth: Firebase or Supabase (accounts, phone OTP via SMS, real-time sync between users)
2. Payments: Chapa or telebirr checkout to fund escrow; payouts via their transfer APIs
   (Stripe Connect if you launch outside Ethiopia)
3. Push notifications: Firebase Cloud Messaging; SMS alerts for escrow events
4. Evidence storage: S3 / Cloud Storage with write-once buckets; WebSocket chat for mediation
5. Admin web dashboard for the Support team; KYC / ID verification

## Security notes (v1.1)
- Every action re-checks who is acting and the task state (only the poster can accept offers, approve or cancel; only the assigned doer can submit completion; only parties can dispute or chat; only the other party can accept a settlement; only Support can issue Tier 3 decisions). Escrow can never be paid out twice.
- Amounts are validated (positive, max ETB 1,000,000, rounded to cents); text inputs have length limits; only image data is accepted as photo proof.
- Private chats, disputes and the Support desk are hidden from people who are not part of them.
- The website ships a strict Content-Security-Policy and no-referrer policy; external links open with `noopener`.
- Android: backups disabled (`allowBackup=false`), release build is signed and minified, WebView debugging is off in release.
- `npm audit`: 0 vulnerabilities in shipped dependencies (4 moderate in build-only tooling).
- **Important:** this prototype stores data on the device. Before real money is involved, the same rules must be enforced on a server
  (Firebase/Supabase security rules or an API), with real authentication (phone OTP) and payment webhooks from Chapa/telebirr.
  Client-side checks alone can be bypassed by a determined user.

## Tests
- `scripts/guards.test.ts`: 31 security and business-rule tests (unauthorised actions, double payouts, bad amounts, timers).
- `scripts/e2e.cjs`: full browser flow (post → offer → accept → complete → dispute → settle → payout) in all three languages
  at 320px, 360px, 390px, 768px and 1280px widths, with checks for errors, untranslated text and horizontal overflow.
