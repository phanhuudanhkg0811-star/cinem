# 🍿 Point of Sale Bounded Context (`com.example.cinem.pos`)

Covers **UC16: Manage F&B POS** (Concession counter operations and inventory management).

---

## 📂 Subpackages & Core Classes:

* **`controller/`**:
  * `FnbPosController.java`: Mapped under `/api/v1/pos/fnb`:
    * `GET /menu`: Active concession menu (popcorn, soft drinks, combo packages).
    * `POST /orders`: Direct counter point-of-sale checkout (cash or card) for walk-in patrons.
    * `POST /orders/{orderCode}/fulfill`: Pickup fulfillment verification for online pre-ordered combos.
    * `PATCH /items/{id}/stock`: Inventory stock adjustments and audit updates.
* **`service/`** & **`service/impl/`**:
  * `FnbPosService.java`: Counter order processing, stock deduction, and receipt generation.
  * `InventoryService.java`: Concession inventory tracking with optimistic locking (`@Version`) and low-stock threshold alerting.
* **`repository/`**:
  * `FnbItemRepository.java`, `FnbOrderRepository.java`, `FnbOrderLineRepository.java`.
* **`entity/`**:
  * `FnbItem.java`, `FnbOrder.java`, `FnbOrderLine.java`.
* **`dto/`** (Java 21 Records):
  * `FnbItemDTO.java`, `PosOrderRequest.java`, `PosOrderResponseDTO.java`, `FulfillmentResultDTO.java`.

