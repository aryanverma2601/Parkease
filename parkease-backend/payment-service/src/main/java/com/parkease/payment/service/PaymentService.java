package com.parkease.payment.service;

import com.parkease.payment.entity.Payment;
import java.util.List;
import java.util.Map;
import java.util.Optional;

public interface PaymentService {
    Payment processPayment(Payment payment);
    Map<String, Object> createGatewayOrder(Payment payment);
    Payment verifyGatewayPayment(Map<String, String> payload);
    String getGatewayKeyId();
    Optional<Payment> getByBooking(Integer bookingId);
    List<Payment> getByUser(Integer userId);
    Payment refundPayment(Integer paymentId);
    String getPaymentStatus(Integer paymentId);
    void updateStatus(Integer paymentId, String status);
    String generateReceipt(Integer paymentId);
    byte[] generateReceiptPdf(Integer paymentId);
    Double getTotalRevenue(Integer lotId);
    List<Payment> getTransactionHistory(Integer userId);
    List<Payment> getAllPayments();
}
