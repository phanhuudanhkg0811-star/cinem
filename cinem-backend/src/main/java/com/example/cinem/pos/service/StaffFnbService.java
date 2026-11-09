package com.example.cinem.pos.service;

import com.example.cinem.catalog.dto.PageResponse;
import com.example.cinem.pos.dto.FnbLookupRequest;
import com.example.cinem.pos.dto.FnbPickupDTO;

import java.time.LocalDate;

/** UC16 staff F&B handover station: lookup, confirm handover, history. */
public interface StaffFnbService {

    /** Read-only: never checks a ticket in. */
    FnbPickupDTO lookup(FnbLookupRequest request);

    FnbPickupDTO fulfill(String receiptCode, Long staffId);

    /**
     * @param status ALL (or null), PENDING or FULFILLED
     * @param from   inclusive start date (Vietnam time), may be null
     * @param to     inclusive end date (Vietnam time), may be null
     * @param page   1-based
     */
    PageResponse<FnbPickupDTO> listOrders(String status, LocalDate from, LocalDate to, String keyword,
                                          int page, int limit);
}
