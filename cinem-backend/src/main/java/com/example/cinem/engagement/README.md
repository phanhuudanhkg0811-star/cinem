# Customer engagement bounded context

Package `com.example.cinem.engagement` implements reviews, AI review-summary
support, and loyalty/membership behavior for UC07, UC09, and UC10. CinemBot
transport is deliberately kept in the separate top-level `bot` package; its
retrieval implementation lives in `RAG/`.

## Controllers and paths

- `MovieReviewController` -> `/api/v1/movies/{movieId}/reviews`: paged review
  reads, review eligibility, AI summary, and verified review submission.
- `LoyaltyController` -> `/api/v1/loyalty`: current profile and reward
  redemption.

`com.example.cinem.bot.controller.BotController` exposes UC06 at
`/api/v1/bot/chat` and delegates to the RAG service; it is documented in the
backend module README rather than being claimed as an engagement controller.

## Implementation structure

- `MovieReviewService` owns ticket-ownership eligibility, review persistence,
  and profanity filtering.
- `ReviewAiSummaryService` serves cached/generated summaries and has a local
  aggregation fallback when Gemini is unavailable.
- `LoyaltyService` owns points, tiers, transaction ledgers, and reward
  redemption.
- Repositories and entities cover reviews, summaries, loyalty accounts, and
  loyalty transactions. DTOs include `MovieReviewsResponseDTO`,
  `ReviewAiSummaryDTO`, `LoyaltyProfileResponseDTO`, and the reward request/
  response records.

The frontend counterparts are `reviewService.js` and `loyaltyService.js`.
