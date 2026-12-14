package com.example.cinem.notification.service.impl;

import com.example.cinem.notification.dto.BookingTicketEmail;
import com.example.cinem.notification.service.EmailService;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
@RequiredArgsConstructor
public class BookingTicketEmailListener {
    private final EmailService emailService;

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onBookingPaid(BookingTicketEmail email) {
        emailService.sendBookingTicketEmail(email);
    }
}
