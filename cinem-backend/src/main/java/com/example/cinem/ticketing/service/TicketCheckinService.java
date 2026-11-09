package com.example.cinem.ticketing.service;

import com.example.cinem.ticketing.dto.CheckinResultDTO;

/** UC15: admits customers at the gate by scanning the e-ticket QR or typing the ticket code. */
public interface TicketCheckinService {

    CheckinResultDTO checkInByQr(String qrPayload, String gateId, Long staffId);

    CheckinResultDTO checkInByCode(String ticketCode, String gateId, Long staffId);
}
