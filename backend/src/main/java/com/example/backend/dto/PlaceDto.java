package com.example.backend.dto;

public record PlaceDto(
        String id,
        String name,
        String category,
        String categoryLabel,
        double lat,
        double lon,
        AccessibilityStatus accessibility,
        String wheelchairDescription,
        String address,
        String openingHours,
        String phone,
        String website,
        String cuisine,
        Boolean accessibleToilets,
        double distanceMeters
) {
}
