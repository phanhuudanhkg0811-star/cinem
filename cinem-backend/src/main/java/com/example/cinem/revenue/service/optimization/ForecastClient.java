package com.example.cinem.revenue.service.optimization;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

import java.time.LocalDate;
import java.util.Map;

/**
 * HTTP client for the internal UC17 FastAPI forecast service.
 *
 * <p>The client returns the service's JSON data as text. Deserializing it is
 * intentionally left to the UC17 application service, where the response
 * DTOs and the public API contract are owned.</p>
 */
@Slf4j
@Component
public class ForecastClient {

    private static final int CONNECT_TIMEOUT_MS = 3_000;
    private static final int READ_TIMEOUT_MS = 20_000;
    private static final String UNAVAILABLE_MESSAGE =
            "Dịch vụ dự báo lịch chiếu UC17 chưa sẵn sàng.";

    private final RestClient restClient;

    public ForecastClient(
            @Value("${UC17_BASE_URL:http://localhost:8002}") String baseUrl) {
        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(CONNECT_TIMEOUT_MS);
        requestFactory.setReadTimeout(READ_TIMEOUT_MS);

        this.restClient = RestClient.builder()
                .baseUrl(baseUrl)
                .requestFactory(requestFactory)
                .build();
    }

    /**
     * Requests a proposed schedule for a Monday.
     */
    public String propose(LocalDate weekStart) {
        return execute("POST /propose", () -> restClient.post()
                .uri("/propose")
                .contentType(MediaType.APPLICATION_JSON)
                .accept(MediaType.APPLICATION_JSON)
                .body(Map.of("weekStart", weekStart.toString()))
                .retrieve()
                .body(String.class));
    }

    /**
     * Requests the recent weekday/slot occupancy heatmap.
     */
    public String heatmap(int days) {
        return execute("GET /heatmap", () -> restClient.get()
                .uri(uriBuilder -> uriBuilder
                        .path("/heatmap")
                        .queryParam("days", days)
                        .build())
                .accept(MediaType.APPLICATION_JSON)
                .retrieve()
                .body(String.class));
    }

    /**
     * Requests model readiness and metadata.
     */
    public String modelInfo() {
        return execute("GET /model", () -> restClient.get()
                .uri("/model")
                .accept(MediaType.APPLICATION_JSON)
                .retrieve()
                .body(String.class));
    }

    private String execute(String operation, ForecastRequest request) {
        try {
            return request.execute();
        } catch (ResourceAccessException ex) {
            log.warn("UC17 forecast request failed: {}", operation, ex);
            throw new ForecastUnavailableException(UNAVAILABLE_MESSAGE, ex);
        } catch (RestClientResponseException ex) {
            if (ex.getStatusCode().value() == HttpStatus.SERVICE_UNAVAILABLE.value()) {
                log.warn("UC17 forecast service returned 503 for {}", operation);
                throw new ForecastUnavailableException(UNAVAILABLE_MESSAGE, ex);
            }
            // Keep 400 (and other non-503 responses) for the application service
            // to translate according to the public UC17 contract.
            throw ex;
        }
    }

    @FunctionalInterface
    private interface ForecastRequest {
        String execute();
    }
}
