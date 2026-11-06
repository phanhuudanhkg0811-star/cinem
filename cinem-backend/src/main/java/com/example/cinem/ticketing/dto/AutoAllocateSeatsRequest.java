package com.example.cinem.ticketing.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

public record AutoAllocateSeatsRequest(
        @Min(value = 2, message = "Số lượng vé nhóm tối thiểu là 2.")
        @Max(value = 8, message = "Số lượng vé nhóm tối đa là 8.")
        int groupSize,
        String preferredSeatType,
        String clientToken,
        Boolean autoLock
) {
    public boolean shouldAutoLock() {
        return autoLock != null && autoLock;
    }
}

