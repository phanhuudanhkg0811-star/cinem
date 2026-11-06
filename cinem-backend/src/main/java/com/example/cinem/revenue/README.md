# 📈 Revenue Optimization & Analytics Bounded Context (`com.example.cinem.revenue`)

Covers **UC13: Manage Flexible Pricing**, **UC17: AI Showtime Optimization**, and **UC18 (Dashboard): Executive Analytics Dashboard**.

---

## 📂 Subpackages & Core Classes:

* **`controller/`**:
  * `PricingRuleController.java`: Mapped under `/api/v1/pricing` (admin only):
    * `GET /rules`, `POST /rules`, `PUT /rules/{id}`: List, create and update pricing rules.
    * `PATCH /rules/{id}/status`: Activates or deactivates a rule (no delete).
    * `POST /rules/preview?excludeId=`: Conflict and sample-price preview for a draft rule.
    * `GET /base-matrix`, `PUT /base-matrix`: Reads and updates the base price matrix.
    * `POST /estimate`: Real-time ticket tariff preview calculator.
  * `ShowtimeOptimizationController.java`: Mapped under `/api/v1/admin/ai/schedule-optimization`:
    * `POST /propose`: Triggers AI constraint optimization proposal for a target date ($\le 15\text{s}$).
    * `POST /apply`: Applies AI suggested schedule to active showtimes.
  * `AnalyticsDashboardController.java`: Mapped under `/api/v1/admin/analytics`:
    * `GET /overview`: Executive KPIs (gross revenue, tickets sold, occupancy rate).
    * `GET /export`: Exports financial breakdown report (Excel / PDF).
* **`service/`** & **`service/impl/`**:
  * `PricingCalculationService.java`: Computes final seat price:  
    $$\text{Price} = \text{round}_{1000}\big(\text{ShowtimeBase} + (\text{SeatPrice}_{\text{table}} - \text{StandardPrice}_{\text{table}}) + \sum\text{Surcharges} - \text{Discount}\big)$$
  * `AIShowtimeOptimizerService.java`: Machine learning demand forecasting based on historical sales and genre trends.
  * `RevenueAnalyticsService.java`: Aggregates box office and concession sales into daily reports.
* **`repository/`**:
  * `PricingRuleRepository.java`, `RevenueReportRepository.java`.
* **`entity/`**:
  * `PricingRule.java`, `RevenueReport.java`.
* **`dto/`** (Java 21 Records):
  * `PricingRuleRequest.java`, `CalculatedPriceDTO.java`, `OptimizationPlanDTO.java`, `RevenueOverviewDTO.java`.

