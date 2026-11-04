package com.example.cinem.catalog.service;

import com.example.cinem.catalog.dto.CreateRoomRequest;
import com.example.cinem.catalog.dto.RoomDTO;
import com.example.cinem.catalog.dto.RoomMatrixDTO;
import com.example.cinem.catalog.dto.UpdateLayoutRequest;
import com.example.cinem.catalog.dto.UpdateRoomRequest;

import java.util.List;

public interface ScreeningRoomService {

    List<RoomDTO> list();

    RoomMatrixDTO matrix(Long id);

    RoomMatrixDTO create(CreateRoomRequest request);

    RoomDTO update(Long id, UpdateRoomRequest request);

    RoomMatrixDTO updateLayout(Long id, UpdateLayoutRequest request);

    RoomDTO changeStatus(Long id, String status);
}
