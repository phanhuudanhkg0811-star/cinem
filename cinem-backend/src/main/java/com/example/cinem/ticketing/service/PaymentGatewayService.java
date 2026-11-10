package com.example.cinem.ticketing.service;

import com.example.cinem.ticketing.dto.CreatePaymentUrlRequest;
import com.example.cinem.ticketing.dto.MockPaymentCompleteRequest;
import com.example.cinem.ticketing.dto.PaymentCallbackResultDTO;
import com.example.cinem.ticketing.dto.PaymentUrlResponse;

import java.util.Map;

public interface PaymentGatewayService {

    PaymentUrlResponse createPaymentUrl(CreatePaymentUrlRequest request, Long userId);

    PaymentCallbackResultDTO processVnPayCallback(Map<String, String> params);

    PaymentCallbackResultDTO processMockPayment(MockPaymentCompleteRequest request);

    Map<String, String> processVnPayIpn(Map<String, String> params);
}

