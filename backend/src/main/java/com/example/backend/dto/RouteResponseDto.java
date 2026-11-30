package com.example.backend.dto;

import java.util.List;

public record RouteResponseDto(
        double distanceMeters,
        double durationSeconds,
        List<CoordinateDto> coordinates,
        List<RouteStepDto> steps,
        String disclaimer
) {
    public record CoordinateDto(double lat, double lon) {
    }

    public record RouteStepDto(
            String instruction,
            String roadName,
            double distanceMeters,
            double durationSeconds
    ) {
    }
}
