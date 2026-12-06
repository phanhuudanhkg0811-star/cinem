package com.example.cinem.revenue.service.optimization;

/**
 * Raised when the internal UC17 forecast service cannot serve a request.
 *
 * <p>This exception is deliberately kept inside the revenue bounded context.
 * The UC17 controller will translate it to HTTP 503 without changing the
 * global exception handler.</p>
 */
public class ForecastUnavailableException extends RuntimeException {

    public ForecastUnavailableException(String message, Throwable cause) {
        super(message, cause);
    }
}
