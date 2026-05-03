# E-commerce API (Express + MongoDB)

JavaScript (ESM) REST API with JWT role-based access (`customer` | `admin`), Mongoose models for the full store schema, and authenticated server cart plus `POST /api/cart/merge` for syncing a guest cart from frontend localStorage after login.

## Setup

1. Copy `.env.example` to `.env` and set `MONGODB_URI`, `JWT_SECRET`, and optionally `ADMIN_REGISTER_SECRET`.
2. `npm install`
3. `npm run dev` (or `npm start`)

## Auth

- `POST /api/auth/register` — body: `{ name, email, password, phone? }`. Defaults to `role: customer`. To register an admin, send JSON `"role":"admin"` and header `x-admin-register-secret` matching `ADMIN_REGISTER_SECRET` (must be set in `.env`).
- `POST /api/auth/login` — body: `{ email, password }`. Returns `{ token, user }`.
- Send `Authorization: Bearer <token>` for protected routes.

## Guest cart

Guests keep the cart in **localStorage** only. After login, call **`POST /api/cart/merge`** with `{ items: [...] }` (each line: `productId`, `variantId`, `quantity`, optional denormalized fields). The server re-validates price and stock and merges into the user’s single cart document.

## Main endpoints

| Area | Path | Notes |
|------|------|--------|
| Health | `GET /health` | |
| Products (public) | `GET /api/products`, `GET /api/products/:idOrSlug` | Active catalog; `q` search |
| Products (admin) | `/api/admin/products` | CRUD |
| Categories (public) | `GET /api/categories`, `GET /api/categories/tree`, `GET /api/categories/:idOrSlug` | |
| Categories (admin) | `/api/admin/categories` | CRUD |
| Cart | `/api/cart/*` | JWT customer/admin |
| Wishlist | `/api/wishlist/*` | JWT |
| Orders | `POST/GET /api/orders`, `GET /api/orders/:id` | Checkout from server cart |
| Orders (admin) | `GET /api/admin/orders`, `PATCH /api/admin/orders/:id` | |
| Addresses | `/api/addresses` | JWT |
| Reviews | `GET /api/reviews/product/:productId` | Public approved |
| Reviews | `/api/reviews/me`, `POST/PATCH/DELETE /api/reviews...` | JWT |
| Reviews (admin) | `/api/admin/reviews` | Moderation |
| Payments | `/api/payments`, `/api/payments/by-order/:orderId` | JWT |
| Payments (admin) | `/api/admin/payments` | |
| Coupons | `GET /api/coupons/validate?code=` | Public |
| Coupons (admin) | `/api/admin/coupons` | CRUD |
| Notifications | `/api/notifications` | JWT list / mark read |
| Notifications (admin) | `/api/admin/notifications` | Create / list / delete |
| Users | `GET/PATCH /api/users/me` | JWT |
| Users (admin) | `GET/PATCH /api/users`, `/api/users/:id` | |

## Checkout body (`POST /api/orders`)

Requires a non-empty server cart. Body fields include `shippingAddress` (snapshot), `paymentMethod` (`COD` | `card` | `easypaisa` | `jazzcash`), optional `couponCode`, `deliveryFee`, `tax`, `deliverySlot`, `notes`. Clears the cart and creates a matching `Payment` row in a transaction.
