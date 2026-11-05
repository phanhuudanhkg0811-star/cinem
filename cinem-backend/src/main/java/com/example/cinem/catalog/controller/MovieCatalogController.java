package com.example.cinem.catalog.controller;

import com.example.cinem.catalog.dto.GenreDTO;
import com.example.cinem.catalog.dto.GenreRequest;
import com.example.cinem.catalog.dto.MovieDetailDTO;
import com.example.cinem.catalog.dto.MovieRequest;
import com.example.cinem.catalog.dto.MovieStatusRequest;
import com.example.cinem.catalog.dto.MovieSummaryDTO;
import com.example.cinem.catalog.dto.PageResponse;
import com.example.cinem.catalog.entity.MovieStatus;
import com.example.cinem.catalog.service.MovieCatalogService;
import com.example.cinem.common.response.ApiResponse;
import com.example.cinem.common.security.UserPrincipal;
import com.example.cinem.common.security.annotation.PreAuthAdmin;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/v1/movies")
@RequiredArgsConstructor
public class MovieCatalogController {

    private final MovieCatalogService movieCatalogService;

    // ---- Public ----

    @GetMapping
    public ResponseEntity<ApiResponse<PageResponse<MovieSummaryDTO>>> search(
            @RequestParam(required = false) MovieStatus status,
            @RequestParam(required = false) String query,
            @RequestParam(required = false) Integer genreId,
            @RequestParam(required = false) String format,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "12") int limit) {
        return ResponseEntity.ok(ApiResponse.ok(
                movieCatalogService.search(status, query, genreId, format, page, limit)));
    }

    @GetMapping("/recommended")
    public ResponseEntity<ApiResponse<List<MovieSummaryDTO>>> recommended(
            @RequestParam(defaultValue = "4") int limit) {
        return ResponseEntity.ok(ApiResponse.ok(movieCatalogService.recommended(limit)));
    }

    @GetMapping("/genres")
    public ResponseEntity<ApiResponse<List<GenreDTO>>> listGenres() {
        return ResponseEntity.ok(ApiResponse.ok(movieCatalogService.listGenres()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<MovieDetailDTO>> getById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(movieCatalogService.getById(id)));
    }

    // ---- Management (staff) ----

    @GetMapping("/manage")
    @PreAuthAdmin
    public ResponseEntity<ApiResponse<PageResponse<MovieDetailDTO>>> manageSearch(
            @RequestParam(required = false) MovieStatus status,
            @RequestParam(required = false) String query,
            @RequestParam(required = false) Integer genreId,
            @RequestParam(required = false) String format,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "12") int limit) {
        return ResponseEntity.ok(ApiResponse.ok(
                movieCatalogService.manageSearch(status, query, genreId, format, page, limit)));
    }

    @PostMapping
    @PreAuthAdmin
    public ResponseEntity<ApiResponse<MovieDetailDTO>> create(
            @Valid @RequestBody MovieRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        MovieDetailDTO created = movieCatalogService.create(request, principal.getId());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Thêm phim thành công.", created));
    }

    @PutMapping("/{id}")
    @PreAuthAdmin
    public ResponseEntity<ApiResponse<MovieDetailDTO>> update(
            @PathVariable Long id,
            @RequestParam(defaultValue = "false") boolean confirmDurationChange,
            @Valid @RequestBody MovieRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Cập nhật phim thành công.",
                movieCatalogService.update(id, request, confirmDurationChange)));
    }

    @PatchMapping("/status")
    @PreAuthAdmin
    public ResponseEntity<ApiResponse<List<MovieDetailDTO>>> changeStatus(
            @Valid @RequestBody MovieStatusRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Cập nhật trạng thái thành công.",
                movieCatalogService.changeStatus(request.ids(), request.status())));
    }

    @DeleteMapping("/{id}")
    @PreAuthAdmin
    public ResponseEntity<ApiResponse<Void>> archive(@PathVariable Long id) {
        movieCatalogService.archive(id);
        return ResponseEntity.ok(ApiResponse.ok("Đã lưu trữ phim.", null));
    }

    @PostMapping("/genres")
    @PreAuthAdmin
    public ResponseEntity<ApiResponse<GenreDTO>> createGenre(@Valid @RequestBody GenreRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Thêm thể loại thành công.", movieCatalogService.createGenre(request.name())));
    }

    @PutMapping("/genres/{id}")
    @PreAuthAdmin
    public ResponseEntity<ApiResponse<GenreDTO>> renameGenre(
            @PathVariable Integer id,
            @Valid @RequestBody GenreRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Cập nhật thể loại thành công.",
                movieCatalogService.renameGenre(id, request.name())));
    }

    @DeleteMapping("/genres/{id}")
    @PreAuthAdmin
    public ResponseEntity<ApiResponse<Void>> deleteGenre(@PathVariable Integer id) {
        movieCatalogService.deleteGenre(id);
        return ResponseEntity.ok(ApiResponse.ok("Đã xóa thể loại.", null));
    }
}
