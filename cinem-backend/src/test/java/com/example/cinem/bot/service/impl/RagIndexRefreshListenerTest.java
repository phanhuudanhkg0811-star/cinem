package com.example.cinem.bot.service.impl;

import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withServerError;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import static org.assertj.core.api.Assertions.assertThatCode;

import com.example.cinem.catalog.event.MovieChangedEvent;
import com.example.cinem.engagement.event.MovieReviewChangedEvent;
import com.example.cinem.revenue.event.PricingChangedEvent;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

class RagIndexRefreshListenerTest {

    private RestClient.Builder builder;
    private MockRestServiceServer server;

    @BeforeEach
    void setUp() {
        builder = RestClient.builder().baseUrl("http://rag:8001");
        server = MockRestServiceServer.bindTo(builder).build();
    }

    @Test
    void reviewChangeAsksRagToRefreshWithTheToken() {
        server.expect(requestTo("http://rag:8001/ingest?reason=review"))
                .andExpect(method(HttpMethod.POST))
                .andExpect(header("X-Ingest-Token", "s3cret"))
                .andRespond(withStatus(HttpStatus.ACCEPTED));

        new RagIndexRefreshListener(builder.build(), "s3cret").onReviewChanged(new MovieReviewChangedEvent(1L));

        server.verify();
    }

    @Test
    void movieAndPricingChangesUseTheirOwnReason() {
        server.expect(requestTo("http://rag:8001/ingest?reason=movie")).andRespond(withStatus(HttpStatus.ACCEPTED));
        server.expect(requestTo("http://rag:8001/ingest?reason=pricing")).andRespond(withStatus(HttpStatus.ACCEPTED));
        var listener = new RagIndexRefreshListener(builder.build(), "s3cret");

        listener.onMovieChanged(new MovieChangedEvent(5L, MovieChangedEvent.ChangeType.UPDATED));
        listener.onPricingChanged(new PricingChangedEvent("pricing_rules"));

        server.verify();
    }

    @Test
    void emptyTokenDisablesTheCall() {
        new RagIndexRefreshListener(builder.build(), "  ").onReviewChanged(new MovieReviewChangedEvent(1L));

        // No request expected: verify() fails if one was sent.
        server.verify();
    }

    @Test
    void ragErrorsAreOnlyLogged() {
        server.expect(requestTo("http://rag:8001/ingest?reason=review")).andRespond(withServerError());
        var listener = new RagIndexRefreshListener(builder.build(), "s3cret");

        assertThatCode(() -> listener.onReviewChanged(new MovieReviewChangedEvent(1L))).doesNotThrowAnyException();
        server.verify();
    }
}
