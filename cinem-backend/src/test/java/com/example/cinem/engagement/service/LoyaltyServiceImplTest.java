package com.example.cinem.engagement.service;

import com.example.cinem.engagement.entity.LoyaltyAccount;
import com.example.cinem.engagement.entity.LoyaltyTransaction;
import com.example.cinem.engagement.repository.LoyaltyAccountRepository;
import com.example.cinem.engagement.repository.LoyaltyTransactionRepository;
import com.example.cinem.engagement.service.impl.LoyaltyServiceImpl;
import com.example.cinem.identity.entity.User;
import com.example.cinem.identity.repository.UserRepository;
import com.example.cinem.pos.repository.CouponRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class LoyaltyServiceImplTest {

    @Mock
    private LoyaltyAccountRepository loyaltyAccountRepository;

    @Mock
    private LoyaltyTransactionRepository loyaltyTransactionRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private CouponRepository couponRepository;

    private LoyaltyServiceImpl loyaltyService;

    @BeforeEach
    void setUp() {
        loyaltyService = new LoyaltyServiceImpl(
                loyaltyAccountRepository,
                loyaltyTransactionRepository,
                userRepository,
                couponRepository
        );
    }

    @Test
    void accumulatePoints_createsNewAccountIfNotFound() {
        Long userId = 6L;
        User user = User.builder().id(userId).fullName("Test User").build();
        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(loyaltyAccountRepository.findById(userId)).thenReturn(Optional.empty());
        when(loyaltyAccountRepository.save(any(LoyaltyAccount.class))).thenAnswer(inv -> inv.getArgument(0));

        // 185,000 VND -> 5% = 9,250 VND -> 9 points
        loyaltyService.accumulatePoints(userId, 1L, "CNM-TEST-001", 185000);

        ArgumentCaptor<LoyaltyAccount> accountCaptor = ArgumentCaptor.forClass(LoyaltyAccount.class);
        verify(loyaltyAccountRepository, atLeastOnce()).save(accountCaptor.capture());
        LoyaltyAccount saved = accountCaptor.getValue();
        assertThat(saved.getUserId()).isEqualTo(userId);
        assertThat(saved.getCurrentPoints()).isEqualTo(9);
        assertThat(saved.getMembershipTier()).isEqualTo("SILVER");

        ArgumentCaptor<LoyaltyTransaction> txnCaptor = ArgumentCaptor.forClass(LoyaltyTransaction.class);
        verify(loyaltyTransactionRepository).save(txnCaptor.capture());
        assertThat(txnCaptor.getValue().getPointDelta()).isEqualTo(9);
    }

    @Test
    void accumulatePoints_upgradesTierToGold() {
        Long userId = 4L;
        User user = User.builder().id(userId).fullName("Test User").build();
        LoyaltyAccount existing = LoyaltyAccount.builder()
                .userId(userId)
                .currentPoints(145)
                .membershipTier("SILVER")
                .isNewRecord(false)
                .build();

        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(loyaltyAccountRepository.findById(userId)).thenReturn(Optional.of(existing));
        when(loyaltyAccountRepository.save(any(LoyaltyAccount.class))).thenAnswer(inv -> inv.getArgument(0));

        // 200,000 VND -> 5% = 10 points -> total 155 points -> GOLD
        loyaltyService.accumulatePoints(userId, 2L, "CNM-TEST-002", 200000);

        ArgumentCaptor<LoyaltyAccount> accountCaptor = ArgumentCaptor.forClass(LoyaltyAccount.class);
        verify(loyaltyAccountRepository).save(accountCaptor.capture());
        assertThat(accountCaptor.getValue().getCurrentPoints()).isEqualTo(155);
        assertThat(accountCaptor.getValue().getMembershipTier()).isEqualTo("GOLD");
    }
}

