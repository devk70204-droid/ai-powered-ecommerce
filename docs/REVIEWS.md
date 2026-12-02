# NEXORA Product Reviews and Ratings

## Overview

NEXORA implements verified-purchase customer reviews
using Next.js, Express, TypeScript and MongoDB.

Reviews are associated with real delivered orders.
Product ratings are calculated from submitted reviews,
rather than seeded demonstration ratings.

## Features

- Interactive one-to-five-star rating selection
- Verified purchase eligibility
- One review per customer per product
- Review creation, editing and deletion
- Average rating calculation
- Rating distribution
- Rating-based filtering
- Review sorting and pagination
- Live product rating updates
- Responsive review interface
- Guest and authenticated customer states

## Database Architecture

The Review model contains:

- User reference
- Product reference
- Verified order reference
- Integer rating from 1 to 5
- Review title
- Review comment
- Verified purchase status
- Creation and update timestamps

A unique compound index on user and product
prevents duplicate customer reviews.

## Purchase Verification

A customer must have a delivered order containing
the product before submitting a review.

Order eligibility is checked on the backend.

The client cannot assign review ownership or
verified purchase status.

## API Endpoints

| Method | Endpoint | Authentication |
|--------|----------|----------------|
| GET | /api/reviews/:productId | Public |
| GET | /api/reviews/:productId/eligibility | Required |
| POST | /api/reviews/:productId | Required |
| PATCH | /api/reviews/:productId/:reviewId | Required |
| DELETE | /api/reviews/:productId/:reviewId | Required |

## Query Parameters

- page: page number
- limit: maximum reviews per page
- rating: integer from 1 to 5
- sort: newest, oldest, highest or lowest

The frontend displays five reviews per page.

Filtered review results preserve the overall
product rating summary.

## Rating Aggregation

The rating summary includes:

- Average rating
- Total review count
- Distribution for each star rating

The average is calculated from actual review records
and rounded to one decimal place.

MongoDB transactions update review records and
the associated product rating together.

Products without reviews have rating zero and
reviewCount zero.

## Security

- JWT authentication
- Server-side purchase verification
- Review ownership validation
- MongoDB ObjectId validation
- Strict Zod request validation
- Unique compound database index
- Review-specific API rate limiting
- Reduced public reviewer name disclosure
- No public customer email or order details

## Frontend Components

- StarRating.tsx
- RatingSummary.tsx
- ReviewCard.tsx
- ReviewForm.tsx
- ProductReviews.tsx

## Backend Components

- models/Review.ts
- routes/reviews.ts
- services/reviewRatings.ts

## Development Testing

The review regression script creates isolated
development products, users and orders.

Run from the backend directory:

    npx tsx src/scripts/reviewRegression.ts

For browser pagination testing:

    npx tsx src/scripts/reviewRegression.ts --pagination-preview

Temporary fixture records are removed after testing.

Do not execute fixture scripts against production data.

## Catalogue Consistency

Run:

    npx tsx src/scripts/verifyReviewConsistency.ts

This checks product ratings, review counts,
temporary products and orphan product reviews.

The rating migration script reconciles legacy
catalogue ratings with actual review records.

## Known Limitations

- Review moderation and abuse reporting are pending.
- Rate limiting currently uses local IP-based storage.
- Authentication is not persistent across full refreshes.
- Verified purchase status is checked when reviews are created.
- Already-authorized writes may complete after logout.
- Refund and return-based review eligibility is not implemented.
- Production-scale load testing remains pending.
- Fixture cleanup cannot be guaranteed after forced termination.
- Public review text may contain information voluntarily
  disclosed by customers.

## Future Improvements

- Review moderation dashboard
- Review abuse reporting
- Helpful review voting
- Customer review images
- Review sentiment analysis
- AI-generated review summaries
- Redis-backed distributed rate limiting
- Production monitoring
