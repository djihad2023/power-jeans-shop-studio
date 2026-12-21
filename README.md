# Power Jeans — online boutique and staff dashboard

Online store for Power Jeans (menswear, Jijel, Algeria): a customer storefront with guest checkout and cash on delivery, and a separate staff dashboard for products, categories, orders, messages and store settings.

The project was first written as a React + Express + MongoDB app and was migrated to Lovable. The screens are the original ones; the Express/MongoDB server was replaced by Lovable Cloud (database, sign-in and file storage). There is no separate backend process, `MONGODB_URI` or `JWT_SECRET` any more.

## Technologies

- React 19, TanStack Start (routing and server functions), Vite
- Tailwind CSS v4 (design tokens in `src/styles.css`)
- Lovable Cloud: Postgres database with row-level access rules, email + password sign-in, private image storage
- lucide-react icons, zod validation, vitest

## Project structure

```text
src/
  routes/            one file per page; each only mounts a screen
    api/public/images/$name.ts   serves uploaded product/banner images
  storefront/        customer screens (home, shop, product, cart, checkout, confirmation, about, contact)
  admin/             staff dashboard screens (overview, orders, products, categories, messages, settings, sign-in)
  context/           cart, store settings, staff session, toasts
  api/client.ts      the single data layer used by every screen
  lib/               router adapter, hosted image lookup, contact form server function
  assets/legacy/     pointers to the original store photos
  test/              automated tests
drizzle/migrations/  database schema, access rules and starter catalogue
.lovable/migrate-external-project/ledger.json   migration checklist
```

## Prerequisites

- Node.js 20+ and [bun](https://bun.sh)
- The project's Lovable Cloud backend (already connected; its public settings are in `.env`)

## Installation and running

```sh
bun install
bun run dev      # storefront and dashboard on one address
bun run test     # automated tests
bun run build    # production build
```

Publishing is done from the Lovable editor (Publish).

## Environment variables

`.env` holds only public values written by Lovable Cloud and must stay committed:

| Variable | Purpose |
| --- | --- |
| `VITE_SUPABASE_URL` | backend address used by the browser |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | public key (safe in the browser) |
| `VITE_SUPABASE_PROJECT_ID` | backend project id |

Private keys are managed by Lovable (Project Settings → Secrets) and are never in the repository. See `.env.example`.

## Database

Tables: `categories`, `products`, `orders`, `contact_messages`, `settings` (one row), `profiles`, `user_roles`, `admin_invites`.

- Record ids are 24-character hex strings, the same form as the original MongoDB ids, so old records can be imported unchanged.
- Visitors can read active products, active categories and the store settings. Orders and messages are readable by staff only.
- Prices, stock checks, delivery fees and order references are decided in the database (`place_order`), never in the browser. Cancelling an order puts its items back in stock (`admin_update_order_status`).
- Schema changes are made through Lovable; do not edit `drizzle/` by hand.

### Starter data (seed)

The original `seed.js` was turned into the first migration: it loads 6 categories, 12 products and the store settings (delivery fees for 28 Jijel communes, banners, addresses). A migration runs once, so it never creates duplicates. There is no seed command to run.

## Staff dashboard

Address: `/admin` (sign-in at `/admin/login`).

### Creating the first administrator

No password is stored in the code or in the seed.

1. The person's email is added to the staff invite list (`admin_invites`) with a role: `owner`, `admin` or `manager`. Ask Lovable in chat to add an email.
2. That person opens `/admin/login`, chooses **First time here? Verify your email and choose a password**, and submits.
3. They open the verification link sent to their inbox, then sign in.

Access is granted only when the verified email is on the invite list. Anyone else who signs up gets no access.

### What staff can do

- Overview: total sales, orders by status, products, low stock, recent orders (live figures)
- Products: add, edit, delete, upload up to 8 images (JPG, PNG, WEBP, AVIF, 6 MB each), price, sale price, category, stock, featured / on sale / new / popular, activate or deactivate
- Categories: add, edit, delete (only when empty), cover image, display order
- Orders: list, search, filter by status and date, open details, call or WhatsApp the customer, change status (Pending, Confirmed, Preparing, Out for delivery, Delivered, Cancelled), archive, delete. New orders are flagged.
- Messages: contact form messages; each one is also emailed to the Lovable project owner
- Settings: store details, social links, delivery fees, delivery availability per commune, banners, password change

## Data layer (replaces the old REST API)

Screens call `api.*` in `src/api/client.ts`, which keeps the old endpoint names and response shapes:

| Old endpoint | Now |
| --- | --- |
| `GET /api/settings`, `PUT /api/settings` | `api.getSettings`, `api.updateSettings` |
| `GET /api/categories`, admin CRUD | `api.getCategories`, `api.getAdminCategories`, `api.createCategory`, `api.updateCategory`, `api.deleteCategory` |
| `GET /api/products`, `GET /api/products/:idOrSlug`, admin CRUD | `api.getProducts`, `api.getProduct`, `api.getAdminProducts`, `api.createProduct`, `api.updateProduct`, `api.deleteProduct` |
| `POST /api/orders` | `api.createOrder` → database function `place_order` |
| `GET /api/orders/track/:ref` | `api.trackOrder` → `get_order_by_ref` (address hidden, phone masked) |
| admin order routes | `api.getAdminOrders`, `api.getAdminOrder`, `api.updateOrderStatus`, `api.archiveOrder`, `api.deleteOrder`, `api.markAllOrdersSeen` |
| `GET /api/dashboard/stats` | `api.getDashboardStats` → `admin_dashboard_stats` |
| `POST /api/contact`, admin message routes | `api.submitContact` (server function), `api.getContactMessages`, `api.markMessageRead` |
| `POST /api/auth/login`, `PUT /api/auth/password` | Lovable Cloud sign-in (`src/context/AuthContext.jsx`), `api.changePassword` |
| `GET /uploads/products/:file` | `GET /api/public/images/:file` |

## Not carried over

- Request rate limits on sign-in, orders and the contact form.
- Old staff passwords and sessions.
