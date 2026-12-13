# Point-of-sale bounded context

Package `com.example.cinem.pos` implements UC16 customer F&B ordering and staff
F&B pickup/fulfillment. The current implementation is an order and handover
workflow; it is not a separate cash-register inventory application.

## Controllers and paths

- `FnbController` -> `/api/v1/fnb`: available items, coupons, coupon
  validation, customer/guest order creation and lookup, and the signed-in
  customer's order history.
- `StaffFnbController` -> `/api/v1/staff/fnb` (staff role): order lookup,
  fulfillment, and paged handover history.

## Implementation structure

- `FnbService`/`FnbServiceImpl` owns customer order validation and persistence.
- `StaffFnbService`/`StaffFnbServiceImpl` owns staff lookup and fulfillment.
- `FnbItem`, `FnbOrder`, and `FnbOrderLine` are the persistence entities;
  `FnbItemRepository`, `FnbOrderRepository`, and `FnbOrderLineRepository` are
  their repositories.
- DTOs include `FnbItemResponse`, `FnbOrderResponse`, `CouponResponse`,
  `FnbPickupDTO`, and the request records used by the controllers.

The frontend counterparts are `fnbService.js` and `staffFnbService.js`; the
pages are under `ticket-frontend/src/pages/customer` and `.../staff`, not a
frontend `pos/` directory.
