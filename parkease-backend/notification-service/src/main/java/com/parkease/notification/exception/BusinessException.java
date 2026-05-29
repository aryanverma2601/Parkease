package com.parkease.notification.exception;

/**
 * Thrown when a business rule is violated (e.g. spot already reserved,
 * duplicate license plate, expired booking).
 * Maps to HTTP 400 via GlobalExceptionHandler.
 */
public class BusinessException extends RuntimeException {
    public BusinessException(String message) {
        super(message);
    }
}
