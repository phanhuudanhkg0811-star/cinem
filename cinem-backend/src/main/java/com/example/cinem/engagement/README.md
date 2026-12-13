# 🤖 Customer Engagement & AI Bounded Context (`com.example.cinem.engagement`)

Covers **UC06: Chat with CinemBot (RAG Chatbot)**, **UC07: Read AI Review Summary**, **UC09: Write Verified Review**, and **UC10: Manage Membership & Points**.

---

## 📂 Subpackages & Core Classes:

* **`controller/`**:
  * `BotController.java`: Mapped under `/api/v1/bot`:
    * `POST /chat`: Dispatches a prompt to the RAG service and returns the normalized answer payload.
  * `MovieReviewController.java`: Mapped under `/api/v1/movies/{movieId}/reviews`:
    * `GET /`: Verified customer reviews with pagination.
    * `GET /eligibility`: Returns whether the signed-in customer may review the movie.
    * `GET /ai-summary`: Spoiler-free AI summary (pros, cons, consensus).
    * `POST /`: Submits review gated by ticket ownership verification.
  * `LoyaltyPointController.java`: Mapped under `/api/v1/loyalty`:
    * `GET /me`: Current points balance and tier (Silver, Gold, Platinum).
    * `POST /redeem`: Redeems points for concession vouchers.
* **`service/`** & **`service/impl/`**:
  * `CinemBotRagService.java`: Relays the question to the Python RAG service, which creates the query embedding, searches the PostgreSQL pgvector HNSW store, and returns a grounded Google Gemini answer (`temperature = 0.2`).
  * `GeminiClientService.java`: Google Gemini REST client / SDK integration.
  * `MovieReviewService.java`: Manages reviews and profanity filtering.
  * `ReviewAiSummaryService.java`: Generates or reads the cached review summary on demand; Gemini is optional and the local aggregation fallback keeps the endpoint usable.
  * `LoyaltyPointService.java`: Accrues 5% transaction points and handles atomic redemption ledgers.
* **`repository/`**:
  * `KnowledgeDocumentRepository.java`, `KnowledgeEmbeddingRepository.java`.
  * `ChatSessionRepository.java`, `ChatMessageRepository.java`.
  * `MovieReviewRepository.java`, `ReviewAiSummaryRepository.java`.
  * `LoyaltyAccountRepository.java`, `LoyaltyTransactionRepository.java`.
* **`entity/`**:
  * `KnowledgeDocument.java`, `KnowledgeEmbedding.java`.
  * `ChatSession.java`, `ChatMessage.java`.
  * `MovieReview.java`, `ReviewAiSummary.java`.
  * `LoyaltyAccount.java`, `LoyaltyTransaction.java`.
* **`dto/`** (Java 21 Records):
  * `BotChatRequest.java`, `BotChatResponse.java`, `CreateReviewRequest.java`, `ReviewAiSummaryDTO.java`, `LoyaltyProfileResponseDTO.java`, `RedeemRewardRequestDTO.java`.

