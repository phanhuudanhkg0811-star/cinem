package com.example.cinem.catalog.controller;

import com.example.cinem.catalog.dto.ShowtimeDTO;
import com.example.cinem.catalog.service.MovieCatalogService;
import com.example.cinem.common.response.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/v1/showtimes")
@RequiredArgsConstructor
public class ShowtimeController {

    private final MovieCatalogService movieCatalogService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<ShowtimeDTO>>> showtimes(
            @RequestParam Long movieId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return ResponseEntity.ok(ApiResponse.ok(movieCatalogService.showtimes(movieId, date)));
    }
}
