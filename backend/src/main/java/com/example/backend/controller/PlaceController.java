package com.example.backend.controller;

import com.example.backend.dto.AccessibilityStatus;
import com.example.backend.dto.PlacesResponseDto;
import com.example.backend.service.OverpassService;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/places")
@CrossOrigin(origins = "http://localhost:5173")
public class PlaceController {

    private final OverpassService overpassService;

    public PlaceController(OverpassService overpassService) {
        this.overpassService = overpassService;
    }

    @GetMapping
    public PlacesResponseDto getPlaces(
            @RequestParam double lat,
            @RequestParam double lon,
            @RequestParam(defaultValue = "1000") int radius,
            @RequestParam(defaultValue = "all") String category,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) AccessibilityStatus accessibility) {
        return overpassService.findPlaces(lat, lon, radius, category, q, accessibility);
    }

    @GetMapping("/accessible")
    public PlacesResponseDto getAccessibleAlternatives(
            @RequestParam double lat,
            @RequestParam double lon,
            @RequestParam(defaultValue = "1500") int radius,
            @RequestParam(defaultValue = "all") String category,
            @RequestParam(required = false) String excludeId) {
        return overpassService.findAccessibleAlternatives(lat, lon, radius, category, excludeId);
    }
}
