package com.example.backend.dto;

public record RouteRequestDto(
        Double startLat,
        Double startLon,
        Double endLat,
        Double endLon,
        Integer maxIncline,
        Double maxCurbHeight,
        String surfaceType
) {
}
