# NEXORA Catalogue Management

## Catalogue Overview

| Metric | Value |
|---|---:|
| Total products | 95 |
| Products with image files | 95 |
| Products without images | 0 |
| Image coverage | 100% |

## Product Categories

| Category | Products |
|---|---:|
| Accessories | 7 |
| Beauty & Personal Care | 8 |
| Electronics | 26 |
| Fashion | 2 |
| Footwear | 3 |
| Home | 1 |
| Home & Living | 17 |
| Men's Fashion | 13 |
| Sports & Fitness | 5 |
| Women's Fashion | 13 |

## Implemented Features

- MongoDB product catalogue
- Dynamic category navigation
- Category-wise product counts
- Keyword-based product search
- Price and rating filters
- Stock availability filtering
- Product sorting and pagination
- Product detail pages
- Shopping cart integration
- Customer order management
- Local product image storage
- Image attribution documentation

## API Endpoints

- GET /api/products
- GET /api/products/:id
- GET /api/categories

## Seed the Catalogue

From the backend directory:

    npm run build
    npx tsx src/seedCatalogue.ts

The seeder inserts missing products without overwriting existing records.

## Synchronize the Seed Dataset

    npx tsx src/syncCatalogue.ts

This exports the current database catalogue, including current stock values.
Review the exported dataset before distributing it.

## Clean Unused Images

    npx tsx src/cleanupUnusedImages.ts

Unused downloader-managed images are moved into local backups.
Images referenced by products and orders are preserved.

## Image Licensing

See IMAGE-CREDITS.md for attribution records.

See IMAGE-LICENSE-REVIEW.json for records requiring additional review.

Product images are illustrative. Verify redistribution rights before deployment.

## Security

Environment variables, local database backups and temporary image review
files must not be committed to GitHub.
