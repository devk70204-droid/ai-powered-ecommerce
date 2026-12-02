# NEXORA Smart Search

## Overview

NEXORA Smart Search provides an interactive product
discovery experience using Next.js, Express,
TypeScript and MongoDB.

## Features

- Live product autocomplete
- Product image and price previews
- Keyword-based relevance ranking
- 300ms autocomplete debounce
- Abortable API requests
- Recent search history
- Trending search suggestions
- Keyboard navigation
- Aggregate search analytics
- Input validation and rate limiting
- Responsive search interface

## Architecture

SmartSearch frontend component
    -> Express search API
    -> MongoDB product catalogue
    -> Relevance ranking
    -> Product suggestions

Submitted searches
    -> Search tracking API
    -> SearchTerm collection
    -> Trending search endpoint

## API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /api/search/suggestions?q=watch | Autocomplete |
| GET | /api/search/trending | Trending searches |
| POST | /api/search/track | Search analytics |

## Search Ranking

Search ranking prioritizes exact product names,
prefix matches, partial matches, categories,
stock availability and product ratings.

A maximum of eight suggestions is returned.

## Search History

Recent searches are stored in browser localStorage.

Storage key: nexora-search-history-v1

The last eight searches are retained.
Users can clear their local search history.

## Search Analytics

MongoDB stores normalized search terms,
cumulative search counts and timestamps.

No user IDs are attached to search analytics.

Only matching product or category terms are tracked.

## Trending Searches

Trending searches use cumulative counts for terms
searched within the previous 30 days.

Popular catalogue categories are displayed when
search analytics are unavailable.

## Security

- Zod input validation
- Escaped regular expressions
- Query length restrictions
- API rate limiting
- Basic sensitive-input filtering

## Testing

Phase 9C backend validation:

- 13 out of 13 API tests passed.
- 95 catalogue products at the time of testing.
- Category and pagination regression tests passed.
- Search tracking and trending endpoints passed.

## Limitations

- Keyword-based rather than semantic search.
- No typo correction or synonym expansion.
- Ranking considers up to 100 matching records.
- Trending counts are cumulative.
- Rate limiting uses local process memory.
- Search history is shared within a browser profile.
- Sensitive-input filtering is not comprehensive.
- Search analytics may be influenced by automated requests.

## Future Improvements

- Semantic product search
- Redis-backed distributed rate limiting
- MongoDB Atlas Search
- Personalized AI recommendations
- Typo tolerance
- Time-bucketed search analytics
