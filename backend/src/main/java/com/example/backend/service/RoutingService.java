package com.example.backend.service;

import com.example.backend.dto.RouteRequestDto;
import com.example.backend.dto.RouteResponseDto;
import com.example.backend.dto.RouteResponseDto.CoordinateDto;
import com.example.backend.dto.RouteResponseDto.RouteStepDto;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.server.ResponseStatusException;

@Service
public class RoutingService {

    private static final String DISCLAIMER =
            "This wheelchair-friendly route is a recommendation based on available map data "
                    + "and cannot guarantee complete accessibility on site.";

    // Simple records matching OpenRouteService GeoJSON response (just like Atelier 6!)
    record OrsResponse(List<OrsFeature> features) {}
    record OrsFeature(OrsGeometry geometry, OrsProperties properties) {}
    record OrsGeometry(List<List<Double>> coordinates) {}
    record OrsProperties(OrsSummary summary, List<OrsSegment> segments) {}
    record OrsSummary(double distance, double duration) {}
    record OrsSegment(List<OrsStep> steps) {}
    record OrsStep(String instruction, String name, double distance, double duration) {}

    private final RestClient restClient;
    private final String orsUrl;
    private final String apiKey;

    @Autowired
    public RoutingService(
            @Value("${wheelaccess.ors.url:https://api.heigit.org/openrouteservice/v2/directions/wheelchair/geojson}") String orsUrl,
            @Value("${wheelaccess.ors.api-key:}") String apiKey) {
        this(buildRestClient(), orsUrl, apiKey);
    }

    // Extra constructor used by unit tests
    public RoutingService(RestClient restClient, String orsUrl, String apiKey) {
        this.restClient = restClient;
        this.orsUrl = orsUrl;
        this.apiKey = apiKey;
    }

    public RouteResponseDto calculateWheelchairRoute(RouteRequestDto req) {
        if (apiKey == null || apiKey.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "OpenRouteService API key is missing. Set ORS_API_KEY and restart Spring Boot.");
        }
        if (req.startLat() == null || req.startLon() == null || req.endLat() == null || req.endLon() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Start and destination coordinates are required.");
        }

        // OpenRouteService expects [longitude, latitude]
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("coordinates", List.of(
                List.of(req.startLon(), req.startLat()),
                List.of(req.endLon(), req.endLat())
        ));

        Map<String, Object> restrictions = new LinkedHashMap<>();
        if (req.maxIncline() != null) restrictions.put("maximum_incline", req.maxIncline());
        if (req.maxCurbHeight() != null) restrictions.put("maximum_sloped_kerb", req.maxCurbHeight());
        if (req.surfaceType() != null && !req.surfaceType().isBlank()) restrictions.put("surface_type", req.surfaceType());
        if (!restrictions.isEmpty()) {
            body.put("options", Map.of("profile_params", Map.of("restrictions", restrictions)));
        }

        OrsResponse response;
        try {
            response = restClient.post()
                    .uri(orsUrl)
                    .header("Authorization", apiKey.trim())
                    .contentType(MediaType.APPLICATION_JSON)
                    .accept(MediaType.parseMediaType("application/geo+json"), MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve()
                    .body(OrsResponse.class);
        } catch (RestClientResponseException ex) {
            int code = ex.getStatusCode().value();
            if (code == 404) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "No wheelchair route found between these two points.");
            }
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "OpenRouteService error (HTTP " + code + ").");
        } catch (RestClientException ex) {
            throw new ResponseStatusException(HttpStatus.GATEWAY_TIMEOUT,
                    "Could not reach OpenRouteService.");
        }

        if (response == null || response.features() == null || response.features().isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "No route returned.");
        }

        OrsFeature feature = response.features().get(0);

        // Convert GeoJSON [lon, lat] back to (lat, lon) for Leaflet
        List<CoordinateDto> coords = feature.geometry().coordinates().stream()
                .map(pair -> new CoordinateDto(pair.get(1), pair.get(0)))
                .toList();

        List<RouteStepDto> steps = feature.properties().segments() == null ? List.of()
                : feature.properties().segments().stream()
                .flatMap(seg -> seg.steps().stream())
                .map(s -> new RouteStepDto(s.instruction(), "-".equals(s.name()) ? "" : s.name(), s.distance(), s.duration()))
                .toList();

        OrsSummary summary = feature.properties().summary();
        return new RouteResponseDto(
                Math.round(summary.distance() * 10.0) / 10.0,
                Math.round(summary.duration() * 10.0) / 10.0,
                coords,
                steps,
                DISCLAIMER
        );
    }

    private static RestClient buildRestClient() {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(8));
        factory.setReadTimeout(Duration.ofSeconds(15));
        return RestClient.builder().requestFactory(factory).build();
    }
}
