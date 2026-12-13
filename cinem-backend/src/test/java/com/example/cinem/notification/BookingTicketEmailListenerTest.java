package com.example.cinem.notification;

import com.example.cinem.notification.dto.BookingTicketEmail;
import com.example.cinem.notification.service.EmailService;
import com.example.cinem.notification.service.impl.BookingTicketEmailListener;
import org.junit.jupiter.api.Test;
import org.springframework.context.annotation.AnnotationConfigApplicationContext;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.event.TransactionalEventListenerFactory;
import org.springframework.transaction.support.AbstractPlatformTransactionManager;
import org.springframework.transaction.support.DefaultTransactionStatus;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;

class BookingTicketEmailListenerTest {

    @Test
    void onlyDeliversTheImmutableReceiptAfterCommit() {
        EmailService mail = mock(EmailService.class);
        try (AnnotationConfigApplicationContext context = context(mail)) {
            TransactionTemplate transaction = new TransactionTemplate(new InMemoryTransactionManager());
            var source = new ArrayList<>(List.of(new BookingTicketEmail.SeatTicket("A01", "TCK-TEST", 120000)));
            var receipt = new BookingTicketEmail(
                    "qa@example.test", "CNM-TEST", "The Odyssey", "IMAX", "IMAX",
                    Instant.parse("2026-12-13T11:00:00Z"), 120000, source);
            source.clear();
            assertThat(receipt.tickets()).hasSize(1);

            transaction.executeWithoutResult(status -> {
                context.publishEvent(receipt);
                verifyNoInteractions(mail);
            });

            verify(mail).sendBookingTicketEmail(receipt);
        }
    }

    @Test
    void doesNotSendWhenPaymentTransactionRollsBack() {
        EmailService mail = mock(EmailService.class);
        try (AnnotationConfigApplicationContext context = context(mail)) {
            TransactionTemplate transaction = new TransactionTemplate(new InMemoryTransactionManager());
            transaction.executeWithoutResult(status -> {
                context.publishEvent(new BookingTicketEmail(
                        "qa@example.test", "CNM-ROLLBACK", "Test", "1", "2D", null, 1, List.of()));
                status.setRollbackOnly();
            });
            verifyNoInteractions(mail);
        }
    }

    private static AnnotationConfigApplicationContext context(EmailService mail) {
        var context = new AnnotationConfigApplicationContext();
        context.registerBean(TransactionalEventListenerFactory.class);
        context.registerBean(BookingTicketEmailListener.class, () -> new BookingTicketEmailListener(mail));
        context.refresh();
        return context;
    }

    private static class InMemoryTransactionManager extends AbstractPlatformTransactionManager {
        @Override protected Object doGetTransaction() { return new Object(); }
        @Override protected void doBegin(Object transaction, TransactionDefinition definition) {}
        @Override protected void doCommit(DefaultTransactionStatus status) {}
        @Override protected void doRollback(DefaultTransactionStatus status) {}
    }
}
