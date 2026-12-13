# Reusable components (`src/components`)

Components are grouped by the UI domain they serve. Route-level orchestration
belongs in `src/pages`; API calls belong in `src/services`.

```
src/components/
├── admin/       # Admin layout, forms, charts, room editor, UC17 panel
├── bot/         # CinemBot widget, messages, and source accordion
├── common/      # Date/select controls, dialogs, pagination, toast, modals
├── home/        # Hero, offers, membership, movie rails, quick booking
├── layout/      # CustomerLayout, Navbar, Footer
├── movie/       # Cards, reviews, film strip, AI review summary
├── staff/       # Staff navigation and F&B handover status
└── ticket/      # Ticket stub, F&B receipt, guest order lookup
```

Notable current components include:

- `admin/ShowtimeOptimizationPanel.jsx`: UC17 proposal, heatmap, model-status,
  and apply controls used by the admin showtime page;
- `admin/SeatLayoutEditor.jsx`: room seat-layout editing;
- `bot/CinemBotWidget.jsx`: customer-facing CinemBot entry point;
- `movie/MovieReviewsSection.jsx`: review, eligibility, and AI summary UI;
- `staff/FnbHandoverStatus.jsx`: staff F&B handover state; and
- `ticket/TicketStub.jsx`: customer ticket presentation.

Shared UI components use the existing CSS files and do not own backend
transactions. Role guards and route boundaries live in `src/routes`.
