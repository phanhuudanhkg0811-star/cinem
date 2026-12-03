# 🤖 Customer Engagement & AI Bounded Context (`com.example.cinem.engagement`)

Covers **UC06: Chat with CinemBot (RAG Chatbot)**, **UC07: Read AI Review Summary**, **UC09: Write Verified Review**, and **UC10: Manage Membership & Points**.

---

## 📂 Subpackages & Core Classes:

* **`controller/`**:
  * `CinemBotChatController.java`: Mapped under `/api/v1/bot/chat`:
    * `POST /prompt`: Dispatches prompt to RAG pipeline and returns streamed answers via Server-Sent Events (`SseEmitter`).
    * `POST /sessions/{sessionId}/escalate`: Escalates support inquiry to staff queue.
  * `MovieReviewController.java`: Mapped under `/api/v1/movies/{movieId}/reviews`:
    * `GET /`: Verified customer reviews with pagination.
    * `GET /ai-summary`: Spoiler-free AI summary (pros, cons, consensus).
    * `POST /`: Submits review gated by ticket ownership verification.
  * `LoyaltyPointController.java`: Mapped under `/api/v1/loyalty`:
    * `GET /account`: Current points balance and tier (Silver, Gold, Platinum).
    * `POST /redeem`: Redeems points for concession vouchers.
* **`service/`** & **`service/impl/`**:
  * `CinemBotRagService.java`: Relays the question to the Python RAG service, which creates the query embedding, searches the PostgreSQL pgvector HNSW store, and returns a grounded Google Gemini answer (`temperature = 0.2`).
  * `GeminiClientService.java`: Google Gemini REST client / SDK integration.
  * `MovieReviewService.java`: Manages reviews, profanity filtering, and triggers nightly 02:00 AM AI review summarization cron job.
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
  * `ChatPromptRequest.java`, `BotAnswerDTO.java`, `ReviewRequest.java`, `AiSummaryDTO.java`, `LoyaltyAccountDTO.java`, `RedeemRequest.java`.

