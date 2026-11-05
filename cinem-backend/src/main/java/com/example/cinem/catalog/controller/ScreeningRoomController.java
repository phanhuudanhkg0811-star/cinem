package com.example.cinem.catalog.controller;

import com.example.cinem.catalog.dto.CreateRoomRequest;
import com.example.cinem.catalog.dto.RoomDTO;
import com.example.cinem.catalog.dto.RoomMatrixDTO;
import com.example.cinem.catalog.dto.RoomStatusRequest;
import com.example.cinem.catalog.dto.UpdateLayoutRequest;
import com.example.cinem.catalog.dto.UpdateRoomRequest;
import com.example.cinem.catalog.service.ScreeningRoomService;
import com.example.cinem.common.response.ApiResponse;
import com.example.cinem.common.security.annotation.PreAuthStaff;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/v1/rooms")
@RequiredArgsConstructor
public class ScreeningRoomController {

    private final ScreeningRoomService roomService;

    // ---- Public ----

    @GetMapping
    public ResponseEntity<ApiResponse<List<RoomDTO>>> list() {
        return ResponseEntity.ok(ApiResponse.ok(roomService.list()));
    }

    @GetMapping("/{id}/matrix")
    public ResponseEntity<ApiResponse<RoomMatrixDTO>> matrix(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(roomService.matrix(id)));
    }

    // ---- Management (staff) ----

    @PostMapping
    @PreAuthStaff
    public ResponseEntity<ApiResponse<RoomMatrixDTO>> create(@Valid @RequestBody CreateRoomRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Thêm phòng chiếu thành công.", roomService.create(request)));
    }

    @PutMapping("/{id}")
    @PreAuthStaff
    public ResponseEntity<ApiResponse<RoomDTO>> update(
            @PathVariable Long id,
            @Valid @RequestBody UpdateRoomRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Cập nhật phòng chiếu thành công.", roomService.update(id, request)));
    }

    @PutMapping("/{id}/layout")
    @PreAuthStaff
    public ResponseEntity<ApiResponse<RoomMatrixDTO>> updateLayout(
            @PathVariable Long id,
            @Valid @RequestBody UpdateLayoutRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Cập nhật sơ đồ ghế thành công.", roomService.updateLayout(id, request)));
    }

    @PatchMapping("/{id}/status")
    @PreAuthStaff
    public ResponseEntity<ApiResponse<RoomDTO>> changeStatus(
            @PathVariable Long id,
            @Valid @RequestBody RoomStatusRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Cập nhật trạng thái phòng thành công.",
                roomService.changeStatus(id, request.status())));
    }
}
