# DriveNest Support — AI Car Rental Customer Support System

DriveNest Support is a full-stack, AI-powered customer support workspace for car rentals. It combines a glassmorphic React + Vite frontend with an Express + Mongoose backend grounded in live database inventory, bookings, locations, policies, FAQs, and support tickets via the Gemini API (`@google/genai`).

## Folder Structure

```text
├── server.ts                         # Express + Vite full-stack entry point (port 3000)
├── server/
│   ├── config/
│   │   ├── db.ts                     # MongoDB connection + local persistent fallback
│   │   └── env.ts                    # Environment variables & ephemeral JWT fallback
│   ├── controllers/
│   │   ├── adminController.ts        # Business owner CRUD for fleet, hubs, policies, FAQs, tickets
│   │   ├── authController.ts         # Register, Login, Me, Logout, Admin Claim
│   │   ├── chatController.ts         # Conversations, SSE streaming chat, regenerate, feedback
│   │   └── rentalController.ts       # Cars, locations, bookings, policies, tickets
│   ├── middleware/
│   │   ├── auth.ts                   # JWT Bearer / HttpOnly cookie verification + CSRF checks
│   │   ├── errorHandler.ts           # NoSQL sanitization, validator errors, global error handler
│   │   └── rateLimit.ts              # Rate limiters for auth, chat, and API routes
│   ├── models/                       # Mongoose schemas with timestamps, indexes, and refs
│   │   ├── User.ts
│   │   ├── Car.ts
│   │   ├── Booking.ts
│   │   ├── Location.ts
│   │   ├── Policy.ts
│   │   ├── FAQ.ts
│   │   ├── Conversation.ts
│   │   ├── Message.ts
│   │   ├── SupportTicket.ts
│   │   ├── Feedback.ts
│   │   └── index.ts
│   ├── routes/
│   │   ├── adminRoutes.ts
│   │   ├── authRoutes.ts
│   │   ├── chatRoutes.ts
│   │   └── rentalRoutes.ts
│   ├── scripts/
│   │   └── importInventory.ts        # CLI JSON importer for real business data
│   ├── services/
│   │   ├── chatService.ts            # Gemini function-calling + SSE streaming support engine
│   │   └── dataStore.ts              # Unified repository over Mongoose / local disk store
│   └── utils/
│       ├── rentalMath.ts             # Quote math, code generation, sanitization, suggestions
│       └── rentalMath.test.ts        # node:test unit suite
└── src/
    ├── App.tsx                       # Router & strict Register -> Login -> Chat flow
    ├── index.css                     # Tailwind v4 + light/dark custom-variant + typography
    ├── components/
    │   ├── auth/
    │   │   ├── AnimatedCarShowcase.tsx
    │   │   └── TransitionSuccessModal.tsx
    │   ├── chat/
    │   │   ├── BookingModal.tsx
    │   │   ├── ChatSidebar.tsx
    │   │   ├── MessageBubble.tsx
    │   │   └── RichResponseCards.tsx
    │   └── common/
    │       ├── ErrorBoundary.tsx
    │       └── ProtectedRoute.tsx
    ├── context/
    │   ├── AuthContext.tsx
    │   ├── ThemeContext.tsx
    │   └── ToastContext.tsx
    ├── pages/
    │   ├── AdminPage.tsx
    │   ├── ChatPage.tsx
    │   ├── LoginPage.tsx
    │   └── RegisterPage.tsx
    ├── services/
    │   └── api.ts
    ├── types/
    │   └── index.ts
    └── utils/
        ├── formatters.tsx
        ├── validation.ts
        └── validation.test.ts
```

## Environment Variables (`.env`)

Copy `.env.example` to `.env` and configure:

- `GEMINI_API_KEY`: Server-side Gemini API key (`@google/genai`)
- `MONGODB_URI`: MongoDB Atlas or local connection string (e.g. `mongodb://localhost:27017/drivenest`). When omitted, DriveNest uses a persistent disk store at `.data/drivenest-store.json` starting completely empty.
- `JWT_SECRET`: Secret key for signing JWT auth tokens
- `JWT_EXPIRES_IN`: Standard token expiry (default `24h`; `30d` when Remember Me is checked)
- `ADMIN_SETUP_CODE`: Optional passcode required to claim business owner / admin access
- `CLIENT_URL` / `APP_URL`: Application URL (`http://localhost:3000`)
- `PORT`: Server port (`3000`)

## Install & Run

```bash
npm install
npm run test     # Run unit tests
npm run lint     # TypeScript check
npm run build    # Production Vite build
npm run dev      # Start full-stack Express + Vite server on http://localhost:3000
```

## Adding Real Business Data

DriveNest contains **zero mock or dummy data**. To populate real inventory, locations, policies, and FAQs:

1. **In-App Manager (`/admin`)**: Sign in, open **Fleet & Policy Manager** from the sidebar or user menu, claim business owner access, and add real pickup locations, vehicles, policies, and FAQs.
2. **CLI JSON Import**:
   ```bash
   npx tsx server/scripts/importInventory.ts --file ./my-real-inventory.json
   ```

## API Endpoints

### Auth
- `POST /api/auth/register` — Create customer account (bcrypt hashed password)
- `POST /api/auth/login` — Authenticate and issue JWT (HttpOnly cookie + Bearer token)
- `POST /api/auth/logout` — Clear session cookie
- `GET /api/auth/me` — Verify active session
- `POST /api/auth/claim-admin` — Claim business owner access (first-run or via `ADMIN_SETUP_CODE`)

### Chat (Protected)
- `GET /api/chat/conversations` — List & search user conversations
- `POST /api/chat/conversations` — Create conversation
- `PATCH /api/chat/conversations/:id` — Rename conversation
- `DELETE /api/chat/conversations/:id` — Delete conversation
- `DELETE /api/chat/conversations/:id/messages` — Clear chat history
- `GET /api/chat/conversations/:id/messages` — Load messages & feedback
- `POST /api/chat/conversations/:id/messages/stream` — SSE streaming AI response grounded in DB tools
- `POST /api/chat/conversations/:id/regenerate` — Regenerate last assistant response via SSE
- `POST /api/chat/messages/:messageId/feedback` — Save thumbs up/down feedback

### Rentals & Support (Protected)
- `GET /api/rental/cars` — Search available fleet
- `GET /api/rental/locations` — List pickup/drop-off hubs
- `GET /api/rental/policies` — Search policies & FAQs
- `GET /api/rental/bookings` — List authenticated user's bookings
- `POST /api/rental/bookings` — Create a confirmed booking
- `PATCH /api/rental/bookings/:bookingCode/cancel` — Cancel user's booking
- `GET /api/rental/tickets` — List user's support tickets
- `POST /api/rental/tickets` — Create a support ticket

### Admin (Protected + Admin Role)
- `GET /api/admin/overview` — Fetch all locations, cars, policies, FAQs, tickets
- `POST /api/admin/locations` / `DELETE /api/admin/locations/:id`
- `POST /api/admin/cars` / `DELETE /api/admin/cars/:id`
- `POST /api/admin/policies` / `DELETE /api/admin/policies/:id`
- `POST /api/admin/faqs` / `DELETE /api/admin/faqs/:id`
- `PATCH /api/admin/tickets/:id` — Update ticket status & notes
