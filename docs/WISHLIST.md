# NEXORA Persistent Wishlist System

## Overview

The NEXORA wishlist allows customers to save products
for later using a persistent, account-aware architecture.

Guest customers use browser localStorage.
Authenticated customers use MongoDB-backed wishlists.

## Features

- Reusable wishlist heart component
- Live navigation wishlist count
- Homepage and product detail synchronization
- Guest wishlist persistence
- Automatic guest-to-account synchronization
- Account-specific wishlist isolation
- Dedicated responsive wishlist page
- Product images, prices and discounts
- Add-to-cart integration
- Stock availability validation
- Empty, loading and error states
- Duplicate prevention
- API rate limiting

## Technology Stack

- Next.js
- React Context API
- TypeScript
- Tailwind CSS
- Express.js
- MongoDB
- Mongoose
- JWT
- Zod
- Express Rate Limit

## Backend Architecture

Wishlist records contain:

- User ObjectId
- Product ObjectId
- Creation timestamp
- Update timestamp

A unique compound index on user and product
prevents duplicate wishlist records.

All wishlist routes require authentication.

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/wishlist | Retrieve customer wishlist |
| PUT | /api/wishlist/:id | Save a product |
| DELETE | /api/wishlist/:id | Remove a product |
| POST | /api/wishlist/merge | Merge guest wishlist |
| DELETE | /api/wishlist | Clear customer wishlist |

Authenticated requests use an Authorization
header containing a Bearer access token.

## Guest Storage

Storage key:

    nexora-guest-wishlist-v1

The browser stores validated product identifiers,
with a maximum of 200 guest products.

## Login Synchronization

1. Read guest wishlist identifiers.
2. Authenticate the customer.
3. Submit guest identifiers to the merge endpoint.
4. Validate products on the server.
5. Merge without duplicate records.
6. Return the account wishlist.
7. Remove successfully processed guest entries.

Logout switches the wishlist back to guest scope.

## Frontend Files

- frontend/src/context/WishlistContext.tsx
- frontend/src/components/WishlistHeart.tsx
- frontend/src/components/WishlistButton.tsx
- frontend/src/app/wishlist/page.tsx

## Backend Files

- backend/src/models/Wishlist.ts
- backend/src/routes/wishlist.ts

## Security

- JWT authentication
- User-scoped database operations
- ObjectId validation
- Zod payload validation
- Unique database index
- Merge request size limit
- Wishlist API rate limiting

## Shopping Cart Integration

Saved products can be added directly to the cart.

Adding a product to the cart does not remove it
from the wishlist.

The frontend checks available stock against
existing cart quantities.

The checkout backend performs authoritative
stock and pricing validation.

## Testing

Regression coverage includes:

- Unauthorized access
- Invalid authentication tokens
- Product identifier validation
- Missing products
- Duplicate prevention
- Repeated merge requests
- Customer account isolation
- Individual product removal
- Complete wishlist clearing
- Guest persistence
- Storefront synchronization
- Shopping cart integration
- TypeScript and ESLint validation
- Next.js production build

## Known Limitations

- Authentication currently resets on full browser refresh.
- Authenticated wishlist changes are not automatically
  synchronized across browser tabs.
- Guest storage depends on browser localStorage availability.
- Product details are fetched in batches of eight.
- Authenticated wishlist size has no dedicated total cap.
- Rate limiting uses a development IP-based configuration.
- Production HTTPS and distributed rate limiting
  are deferred to deployment.
- Production load testing remains pending.

## Future Improvements

- Persistent authentication sessions
- Shared Redis-backed rate limiting
- Bulk product detail endpoint
- Wishlist price-drop notifications
- AI-powered recommendations
- Cross-device live synchronization
- Production monitoring
