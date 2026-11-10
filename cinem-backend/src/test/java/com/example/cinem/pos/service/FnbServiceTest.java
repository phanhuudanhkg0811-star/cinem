package com.example.cinem.pos.service;

import com.example.cinem.common.exception.ResourceNotFoundException;
import com.example.cinem.identity.entity.User;
import com.example.cinem.identity.repository.UserRepository;
import com.example.cinem.notification.service.EmailService;
import com.example.cinem.pos.dto.CreateFnbOrderRequest;
import com.example.cinem.pos.dto.FnbOrderResponse;
import com.example.cinem.pos.entity.FnbItem;
import com.example.cinem.pos.entity.FnbOrder;
import com.example.cinem.pos.entity.FnbOrderLine;
import com.example.cinem.pos.repository.CouponRepository;
import com.example.cinem.pos.repository.FnbItemRepository;
import com.example.cinem.pos.repository.FnbOrderRepository;
import com.example.cinem.pos.service.impl.FnbServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class FnbServiceTest {

    @Mock
    private FnbItemRepository fnbItemRepository;

    @Mock
    private FnbOrderRepository fnbOrderRepository;

    @Mock
    private CouponRepository couponRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private EmailService emailService;

    private FnbServiceImpl fnbService;

    @BeforeEach
    void setUp() {
        fnbService = new FnbServiceImpl(
                fnbItemRepository,
                fnbOrderRepository,
                couponRepository,
                userRepository,
                emailService
        );
    }

    @Test
    void getMyOrders_returnsListForUser() {
        Long userId = 4L;
        User user = User.builder().id(userId).fullName("Test User").email("u@test.com").build();
        FnbOrder order = FnbOrder.builder()
                .id(1L)
                .posReceiptCode("FNB-12345678")
                .user(user)
                .totalAmount(80000)
                .discountAmount(0)
                .fulfillmentStatus("PENDING")
                .createdAt(Instant.now())
                .orderLines(new ArrayList<>())
                .build();

        when(fnbOrderRepository.findByUserIdOrderByCreatedAtDesc(userId)).thenReturn(List.of(order));

        List<FnbOrderResponse> responses = fnbService.getMyOrders(userId, "ALL");
        assertThat(responses).hasSize(1);
        assertThat(responses.get(0).posReceiptCode()).isEqualTo("FNB-12345678");
        assertThat(responses.get(0).fulfillmentStatus()).isEqualTo("PENDING");
    }

    @Test
    void lookupGuestOrder_successWhenMatched() {
        FnbOrder order = FnbOrder.builder()
                .id(2L)
                .posReceiptCode("FNB-88889999")
                .guestName("Guest")
                .guestEmail("guest@test.com")
                .totalAmount(55000)
                .discountAmount(0)
                .fulfillmentStatus("PENDING")
                .createdAt(Instant.now())
                .orderLines(new ArrayList<>())
                .build();

        when(fnbOrderRepository.findByPosReceiptCodeAndGuestEmailIgnoreCase("FNB-88889999", "guest@test.com"))
                .thenReturn(Optional.of(order));

        FnbOrderResponse response = fnbService.lookupGuestOrder("FNB-88889999", "guest@test.com");
        assertThat(response.posReceiptCode()).isEqualTo("FNB-88889999");
        assertThat(response.customerEmail()).isEqualTo("guest@test.com");
    }

    @Test
    void lookupGuestOrder_throwsWhenNotFound() {
        when(fnbOrderRepository.findByPosReceiptCodeAndGuestEmailIgnoreCase("FNB-NOTFOUND", "unknown@test.com"))
                .thenReturn(Optional.empty());

        assertThatThrownBy(() -> fnbService.lookupGuestOrder("FNB-NOTFOUND", "unknown@test.com"))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void fulfillOrder_updatesStatusToFulfilled() {
        FnbOrder order = FnbOrder.builder()
                .id(3L)
                .posReceiptCode("FNB-FULFILL1")
                .fulfillmentStatus("PENDING")
                .totalAmount(60000)
                .discountAmount(0)
                .orderLines(new ArrayList<>())
                .build();

        when(fnbOrderRepository.findByPosReceiptCode("FNB-FULFILL1")).thenReturn(Optional.of(order));
        when(fnbOrderRepository.save(any(FnbOrder.class))).thenAnswer(inv -> inv.getArgument(0));

        FnbOrderResponse response = fnbService.fulfillOrder("FNB-FULFILL1", 3L);
        assertThat(response.fulfillmentStatus()).isEqualTo("FULFILLED");
        verify(fnbOrderRepository).save(order);
    }

    @Test
    void createFnbOrder_triggersEmailReceipt() {
        FnbItem item = FnbItem.builder()
                .id(10L)
                .itemName("Popcorn")
                .itemType("POPCORN")
                .unitPrice(50000)
                .stockQuantity(100)
                .isAvailable(true)
                .build();

        when(fnbItemRepository.findAllById(List.of(10L))).thenReturn(List.of(item));
        when(fnbOrderRepository.save(any(FnbOrder.class))).thenAnswer(inv -> {
            FnbOrder o = inv.getArgument(0);
            o.setId(100L);
            return o;
        });

        CreateFnbOrderRequest request = new CreateFnbOrderRequest(
                "Guest User",
                "0901234567",
                "guest@example.com",
                null,
                "MOMO",
                List.of(new CreateFnbOrderRequest.OrderItemDto(10L, 1))
        );

        FnbOrderResponse response = fnbService.createFnbOrder(request, null);
        assertThat(response).isNotNull();
        assertThat(response.customerEmail()).isEqualTo("guest@example.com");

        verify(emailService).sendFnbOrderReceipt(any(FnbOrder.class));
    }
}
