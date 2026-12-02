# AI-Powered E-Commerce

An independent development workspace for an AI-assisted e-commerce application.

## Current status

This repository currently contains a **Phase 0 infrastructure and backend starter overlay**, not a working or complete store. The Express application, Next.js storefront, ML service and mobile application still need to be added. The backend server file is meant to integrate with a future backend application and cannot run by itself.

## Technology roadmap

- Next.js, TypeScript, Tailwind CSS
- Node.js, Express, MongoDB, Redis
- Python, FastAPI, recommendation models
- React Native
- Docker and cloud deployment

See [docs/START-HERE.md](docs/START-HERE.md) for the current file inventory, local database setup and implementation plan.

## Security

Never commit real environment files, access tokens, payment credentials or JWT signing secrets. Use test-mode payments in development.

## Phase 8 - Shopping Cart and Order Management

Implemented:

- Persistent shopping cart
- Quantity and inventory management
- Functional checkout
- Demo Cash on Delivery
- Transaction-based order creation
- Duplicate order protection
- Customer order history
- Individual order details
- Account dashboard integration
- Order confirmation navigation

See [Order Management Documentation](docs/ORDER-MANAGEMENT.md).

The project remains under active development.
AI recommendations, online payments, mobile applications,
and production deployment are planned for later phases.

## Smart Search

NEXORA includes an interactive product discovery system
with live autocomplete and aggregate search analytics.

- Product suggestions with images and prices
- Debounced search requests
- Recent search history
- Trending search suggestions
- Keyboard navigation
- Relevance-based product ranking

See [Smart Search Documentation](docs/SMART-SEARCH.md)
for implementation details and API endpoints.

## Persistent Wishlist

NEXORA supports persistent customer wishlists with:

- Guest localStorage persistence
- MongoDB-backed authenticated wishlists
- Automatic guest-to-account merging
- Account isolation and duplicate prevention
- Synchronized product heart buttons
- Live wishlist navigation count
- Responsive wishlist page
- Direct shopping cart integration
- JWT-protected and rate-limited API endpoints

See [Wishlist Architecture](docs/WISHLIST.md)
for implementation details and known limitations.

## Verified Product Reviews

NEXORA includes a complete verified-purchase
review and rating system featuring:

- Genuine customer ratings
- Delivered-order purchase verification
- Review submission, editing and deletion
- Interactive star rating selection
- Rating distributions and average calculation
- Filtering, sorting and pagination
- Transactional product rating synchronization
- Duplicate review prevention
- Review ownership and privacy controls
- Automated concurrent regression tests

See [Review System Documentation](docs/REVIEWS.md)
for architecture, API endpoints and limitations.
