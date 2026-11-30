package com.example.backend.dto;

import java.util.List;

public record PlacesResponseDto(
        double centerLat,
        double centerLon,
        int radius,
        String category,
        String query,
        int total,
        List<PlaceDto> places
) {
}
