package com.parkease.payment.service;

import com.parkease.payment.entity.Payment;
import com.parkease.payment.repository.PaymentRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

/**
 * Unit tests for {@link PaymentServiceImpl}.
 */
@ExtendWith(MockitoExtension.class)
@DisplayName("PaymentService Unit Tests")
class PaymentServiceImplTest {

    @Mock private PaymentRepository repository;
    @InjectMocks private PaymentServiceImpl service;

    private Payment samplePayment;

    @BeforeEach
    void setUp() {
        samplePayment = Payment.builder()
                .paymentId(1)
                .bookingId(1)
                .userId(1)
                .amount(100.0)
                .mode(Payment.PaymentMode.UPI)
                .status(Payment.PaymentStatus.PAID)
                .transactionId("TXN12345")
                .currency("INR")
                .build();
    }

    @Test
    @DisplayName("processPayment() should set status PAID with transactionId")
    void processPayment_marksPaid() {
        Payment input = Payment.builder()
                .bookingId(1).userId(1).amount(150.0).mode(Payment.PaymentMode.CARD)
                .build();
        when(repository.save(any(Payment.class))).thenAnswer(inv -> {
            Payment p = inv.getArgument(0);
            p.setPaymentId(2);
            return p;
        });

        Payment result = service.processPayment(input);

        assertEquals(Payment.PaymentStatus.PAID, result.getStatus());
        assertNotNull(result.getTransactionId(), "Should generate a transaction id");
    }

    @Test
    @DisplayName("processPayment() should reject when payment is already pending for booking")
    void processPayment_rejectsPendingPaymentForBooking() {
        Payment pending = Payment.builder()
                .paymentId(9)
                .bookingId(1)
                .status(Payment.PaymentStatus.PENDING)
                .build();
        Payment input = Payment.builder()
                .bookingId(1).userId(1).amount(150.0).mode(Payment.PaymentMode.CASH)
                .build();
        when(repository.findAllByBookingId(1)).thenReturn(List.of(pending));

        RuntimeException ex = assertThrows(RuntimeException.class, () -> service.processPayment(input));

        assertTrue(ex.getMessage().contains("already pending"));
        verify(repository, never()).save(any());
    }

    @Test
    @DisplayName("refundPayment() should mark PAID payment as REFUNDED")
    void refundPayment_marksRefunded() {
        when(repository.findById(1)).thenReturn(Optional.of(samplePayment));
        when(repository.save(any(Payment.class))).thenAnswer(inv -> inv.getArgument(0));

        Payment result = service.refundPayment(1);

        assertEquals(Payment.PaymentStatus.REFUNDED, result.getStatus());
    }

    @Test
    @DisplayName("getByUser() should delegate to repository")
    void getByUser_delegates() {
        when(repository.findByUserId(1)).thenReturn(List.of(samplePayment));
        assertEquals(1, service.getByUser(1).size());
    }

    @Test
    @DisplayName("getPaymentStatus() should return the current status name")
    void getStatus_returnsCurrent() {
        when(repository.findById(1)).thenReturn(Optional.of(samplePayment));
        assertEquals("PAID", service.getPaymentStatus(1));
    }

    @Test
    @DisplayName("generateReceipt() should include transaction id and amount")
    void generateReceipt_includesTxnAndAmount() {
        when(repository.findById(1)).thenReturn(Optional.of(samplePayment));

        String receipt = service.generateReceipt(1);

        assertTrue(receipt.contains("TXN12345"));
        assertTrue(receipt.contains("100"));
    }
}
