package com.example.cinem.common.exception;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

import static org.assertj.core.api.Assertions.assertThat;

class GlobalExceptionHandlerTest {

    @Test
    void unexpectedErrorDoesNotExposeInternalDetails() {
        var response = new GlobalExceptionHandler()
                .handleGeneralException(new IllegalStateException("internal diagnostic detail"));

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.INTERNAL_SERVER_ERROR);
        assertThat(response.getBody()).isNotNull();
        assertThat(response.getBody().success()).isFalse();
        assertThat(response.getBody().message()).isEqualTo("Đã xảy ra lỗi hệ thống. Vui lòng thử lại sau.");
        assertThat(response.getBody().data()).isNull();
    }
}
