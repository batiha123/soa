package com.example.backend.service;

import com.example.backend.dto.AccessibilityStatus;
import com.example.backend.dto.PlaceDto;
import com.example.backend.dto.PlacesResponseDto;
import java.time.Duration;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.server.ResponseStatusException;

@Service
public class OverpassService {

    // Simple records matching the JSON returned by Overpass API (just like Atelier 6!)
    record OverpassResponse(List<OsmElement> elements) {}
    record OsmElement(String type, long id, Double lat, Double lon, OsmCenter center, Map<String, String> tags) {}
    record OsmCenter(double lat, double lon) {}

    private final RestClient restClient;
    private final List<String> endpoints;
    private int workingEndpointIndex = 0;

    @Autowired
    public OverpassService(
            @Value("${wheelaccess.overpass.url:https://overpass-api.de/api/interpreter}") String primaryUrl,
            @Value("${wheelaccess.overpass.fallback-urls:https://overpass.openstreetmap.fr/api/interpreter}") String fallbackUrls) {
        this(buildRestClient(), buildEndpointList(primaryUrl, fallbackUrls));
    }

    // Extra constructor used by unit tests
    public OverpassService(RestClient restClient, List<String> endpoints) {
        this.restClient = restClient;
        this.endpoints = endpoints;
    }

    public PlacesResponseDto findPlaces(
            double lat, double lon, int radius, String category, String q, AccessibilityStatus filter) {

        int safeRadius = Math.max(100, Math.min(radius, 5000));
        String cat = category == null ? "all" : category.trim().toLowerCase(Locale.ROOT);
        String keyword = q == null ? "" : q.trim().replaceAll("[^\\p{L}\\p{N}\\s\\-']", "");

        if ("none".equals(cat) && keyword.isEmpty()) {
            return new PlacesResponseDto(lat, lon, safeRadius, "none", "", 0, List.of());
        }

        String effectiveCat = "none".equals(cat) ? "all" : cat;
        String query = buildOverpassQuery(lat, lon, safeRadius, effectiveCat, keyword, false);
        List<PlaceDto> places = queryAndMap(query, lat, lon, safeRadius, effectiveCat, keyword);

        if (filter != null) {
            places = places.stream().filter(p -> p.accessibility() == filter).toList();
        }
        return new PlacesResponseDto(lat, lon, safeRadius, cat, keyword, places.size(), places);
    }

    public PlacesResponseDto findAccessibleAlternatives(
            double lat, double lon, int radius, String category, String excludeId) {

        int safeRadius = Math.max(100, Math.min(radius, 5000));
        String cat = (category == null || "none".equalsIgnoreCase(category)) ? "all" : category.toLowerCase(Locale.ROOT);
        String query = buildOverpassQuery(lat, lon, safeRadius, cat, "", true);

        List<PlaceDto> places = queryAndMap(query, lat, lon, safeRadius, cat, "").stream()
                .filter(p -> p.accessibility() == AccessibilityStatus.ACCESSIBLE)
                .filter(p -> excludeId == null || !p.id().equals(excludeId))
                .toList();

        return new PlacesResponseDto(lat, lon, safeRadius, cat, "", places.size(), places);
    }

    // Calls Overpass API over the internet (automatically tries backup mirror if primary is busy)
    private OverpassResponse callOverpassApi(String overpassQuery) {
        MultiValueMap<String, String> formData = new LinkedMultiValueMap<>();
        formData.add("data", overpassQuery);

        for (int i = 0; i < endpoints.size(); i++) {
            int idx = (workingEndpointIndex + i) % endpoints.size();
            try {
                OverpassResponse response = restClient.post()
                        .uri(endpoints.get(idx))
                        .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                        .accept(MediaType.APPLICATION_JSON)
                        .body(formData)
                        .retrieve()
                        .body(OverpassResponse.class);
                workingEndpointIndex = idx;
                return response;
            } catch (RestClientException ignored) {
                // Try next Overpass mirror
            }
        }
        throw new ResponseStatusException(
                HttpStatus.GATEWAY_TIMEOUT,
                "Could not reach Overpass API right now. Please try again in a few seconds.");
    }

    private List<PlaceDto> queryAndMap(
            String query, double centerLat, double centerLon, int radius, String cat, String keyword) {

        OverpassResponse response = callOverpassApi(query);
        if (response == null || response.elements() == null) {
            return List.of();
        }

        return response.elements().stream()
                .map(el -> toPlaceDto(el, centerLat, centerLon, cat, keyword))
                .filter(Objects::nonNull)
                .filter(p -> p.distanceMeters() <= radius)
                .sorted(Comparator.comparingDouble(PlaceDto::distanceMeters))
                .toList();
    }

    private PlaceDto toPlaceDto(OsmElement el, double centerLat, double centerLon, String cat, String keyword) {
        Double lat = el.lat() != null ? el.lat() : (el.center() != null ? el.center().lat() : null);
        Double lon = el.lon() != null ? el.lon() : (el.center() != null ? el.center().lon() : null);
        Map<String, String> tags = el.tags();
        if (lat == null || lon == null || tags == null) {
            return null;
        }
        if (!tags.containsKey("amenity") && !tags.containsKey("shop") && !tags.containsKey("tourism")) {
            return null;
        }

        String detectedCat = detectCategory(tags, cat);
        String label = formatCategoryLabel(detectedCat);
        String name = tags.getOrDefault("name", tags.getOrDefault("brand", "Unnamed " + label));

        if (!keyword.isEmpty() && !"all".equals(cat)) {
            String low = keyword.toLowerCase(Locale.ROOT);
            boolean match = name.toLowerCase(Locale.ROOT).contains(low)
                    || tags.getOrDefault("cuisine", "").toLowerCase(Locale.ROOT).contains(low)
                    || cat.equals(inferCategory(keyword));
            if (!match) return null;
        }

        String street = ((tags.getOrDefault("addr:housenumber", "") + " " + tags.getOrDefault("addr:street", "")).trim());
        String address = street.isEmpty() ? tags.get("addr:city") : street;
        double dist = Math.round(distanceMeters(centerLat, centerLon, lat, lon) * 10.0) / 10.0;
        Boolean toilets = "yes".equalsIgnoreCase(tags.get("toilets:wheelchair")) ? Boolean.TRUE
                : "no".equalsIgnoreCase(tags.get("toilets:wheelchair")) ? Boolean.FALSE : null;

        return new PlaceDto(
                el.type() + "/" + el.id(), name, detectedCat, label, lat, lon,
                parseWheelchair(tags.get("wheelchair")), tags.get("wheelchair:description"),
                address, tags.get("opening_hours"), tags.get("phone"), tags.get("website"),
                tags.get("cuisine"), toilets, dist
        );
    }

    private String buildOverpassQuery(double lat, double lon, int radius, String cat, String keyword, boolean accessibleOnly) {
        double dLat = radius / 111320.0;
        double dLon = radius / (111320.0 * Math.max(0.1, Math.cos(Math.toRadians(lat))));
        String bbox = String.format(Locale.US, "(%.6f,%.6f,%.6f,%.6f)", lat - dLat, lon - dLon, lat + dLat, lon + dLon);
        String wc = accessibleOnly ? "[\"wheelchair\"=\"yes\"]" : "";

        StringBuilder q = new StringBuilder("[out:json][timeout:12];\n(\n");
        if (!keyword.isEmpty() && "all".equals(cat)) {
            q.append("  nwr[\"name\"~\"").append(keyword).append("\",i]").append(wc).append(bbox).append(";\n");
            String guessed = inferCategory(keyword);
            if (guessed != null) {
                for (String sel : categorySelectors(guessed)) {
                    q.append("  nwr").append(sel).append(wc).append(bbox).append(";\n");
                }
            }
        } else {
            for (String sel : categorySelectors(cat)) {
                q.append("  nwr").append(sel).append(wc).append(bbox).append(";\n");
            }
        }
        return q.append(");\nout center 150;").toString();
    }

    private List<String> categorySelectors(String cat) {
        return switch (cat) {
            case "restaurant" -> List.of("[\"amenity\"~\"^(restaurant|fast_food)$\"]");
            case "supermarket" -> List.of("[\"shop\"~\"^(supermarket|convenience)$\"]");
            case "pharmacy" -> List.of("[\"amenity\"=\"pharmacy\"]");
            case "hospital" -> List.of("[\"amenity\"~\"^(hospital|clinic|doctors)$\"]");
            case "cafe" -> List.of("[\"amenity\"=\"cafe\"]");
            case "hotel" -> List.of("[\"tourism\"~\"^(hotel|hostel|guest_house)$\"]");
            case "shop" -> List.of("[\"shop\"][\"name\"]");
            case "public_facility" -> List.of("[\"amenity\"~\"^(library|townhall|post_office|bank|toilets|police|museum)$\"]");
            default -> List.of(
                    "[\"amenity\"~\"^(restaurant|fast_food|pharmacy|hospital|clinic|cafe|library|bank|post_office|toilets)$\"]",
                    "[\"shop\"~\"^(supermarket|convenience|bakery|mall|clothes|books)$\"]",
                    "[\"tourism\"~\"^(hotel|hostel|museum)$\"]");
        };
    }

    private String inferCategory(String keyword) {
        String k = keyword.toLowerCase(Locale.ROOT);
        if (k.contains("coffee") || k.contains("cafe") || k.contains("café")) return "cafe";
        if (k.contains("pharm") || k.contains("drug")) return "pharmacy";
        if (k.contains("market") || k.contains("grocery")) return "supermarket";
        if (k.contains("hosp") || k.contains("clinic") || k.contains("doctor")) return "hospital";
        if (k.contains("restaur") || k.contains("food") || k.contains("pizza")) return "restaurant";
        if (k.contains("hotel") || k.contains("hostel")) return "hotel";
        return null;
    }

    private AccessibilityStatus parseWheelchair(String tag) {
        if (tag == null) return AccessibilityStatus.UNKNOWN;
        return switch (tag.trim().toLowerCase(Locale.ROOT)) {
            case "yes", "designated" -> AccessibilityStatus.ACCESSIBLE;
            case "limited" -> AccessibilityStatus.PARTIALLY_ACCESSIBLE;
            case "no" -> AccessibilityStatus.INACCESSIBLE;
            default -> AccessibilityStatus.UNKNOWN;
        };
    }

    private String detectCategory(Map<String, String> tags, String fallback) {
        String a = tags.getOrDefault("amenity", "");
        String s = tags.getOrDefault("shop", "");
        String t = tags.getOrDefault("tourism", "");
        if (a.equals("restaurant") || a.equals("fast_food")) return "restaurant";
        if (a.equals("cafe")) return "cafe";
        if (a.equals("pharmacy")) return "pharmacy";
        if (a.equals("hospital") || a.equals("clinic") || a.equals("doctors")) return "hospital";
        if (s.equals("supermarket") || s.equals("convenience")) return "supermarket";
        if (t.equals("hotel") || t.equals("hostel") || t.equals("guest_house")) return "hotel";
        if (!s.isEmpty()) return "shop";
        if (!a.isEmpty() || t.equals("museum")) return "public_facility";
        return "all".equals(fallback) ? "other" : fallback;
    }

    private String formatCategoryLabel(String cat) {
        return switch (cat) {
            case "restaurant" -> "Restaurant";
            case "supermarket" -> "Supermarket";
            case "pharmacy" -> "Pharmacy";
            case "hospital" -> "Hospital";
            case "cafe" -> "Café";
            case "hotel" -> "Hotel";
            case "shop" -> "Shop";
            case "public_facility" -> "Public Facility";
            default -> "Establishment";
        };
    }

    private double distanceMeters(double lat1, double lon1, double lat2, double lon2) {
        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        return 6371000.0 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }

    private static RestClient buildRestClient() {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(6));
        factory.setReadTimeout(Duration.ofSeconds(12));
        return RestClient.builder().requestFactory(factory).defaultHeader("User-Agent", "WheelAccess/1.0").build();
    }

    private static List<String> buildEndpointList(String primary, String fallbacks) {
        List<String> list = new java.util.ArrayList<>();
        list.add(primary.trim());
        for (String u : fallbacks.split(",")) {
            if (!u.isBlank()) list.add(u.trim());
        }
        return list;
    }
}
