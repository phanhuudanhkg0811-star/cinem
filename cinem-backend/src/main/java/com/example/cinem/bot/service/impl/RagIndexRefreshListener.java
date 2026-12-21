package com.example.cinem.bot.service.impl;

import com.example.cinem.catalog.event.MovieChangedEvent;
import com.example.cinem.engagement.event.MovieReviewChangedEvent;
import com.example.cinem.revenue.event.PricingChangedEvent;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

/**
 * Tells the CinemBot RAG service that indexed data changed, so a new review,
 * movie or price reaches the bot within a minute instead of at its next
 * periodic re-ingest.
 *
 * <p>Runs after the transaction commits and on the async executor, so the
 * user's request never waits for RAG and a rollback never triggers a refresh.
 * RAG folds requests that arrive close together into one ingest. Failures are
 * only logged: the periodic re-ingest in RAG still catches up. Disabled when
 * {@code cinem.rag.ingest-token} is empty.
 */
@Component
@Slf4j
public class RagIndexRefreshListener {

    private final RestClient restClient;
    private final String ingestToken;

    @Autowired
    public RagIndexRefreshListener(
            @Value("${cinem.rag.base-url:http://localhost:8001}") String ragBaseUrl,
            @Value("${cinem.rag.ingest-token:}") String ingestToken) {
        this(buildClient(ragBaseUrl), ingestToken);
    }

    RagIndexRefreshListener(RestClient restClient, String ingestToken) {
        this.restClient = restClient;
        this.ingestToken = ingestToken == null ? "" : ingestToken.trim();
    }

    private static RestClient buildClient(String ragBaseUrl) {
        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(2000);
        requestFactory.setReadTimeout(3000);
        return RestClient.builder().baseUrl(ragBaseUrl).requestFactory(requestFactory).build();
    }

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
    public void onMovieChanged(MovieChangedEvent event) {
        requestRefresh("movie");
    }

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
    public void onReviewChanged(MovieReviewChangedEvent event) {
        requestRefresh("review");
    }

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
    public void onPricingChanged(PricingChangedEvent event) {
        requestRefresh("pricing");
    }

    void requestRefresh(String reason) {
        if (ingestToken.isEmpty()) {
            return;
        }
        try {
            restClient.post()
                    .uri("/ingest?reason={reason}", reason)
                    .header("X-Ingest-Token", ingestToken)
                    .retrieve()
                    .toBodilessEntity();
        } catch (RestClientException ex) {
            log.warn("Could not ask RAG to refresh its index after a {} change: {}", reason, ex.getMessage());
        }
    }
}
