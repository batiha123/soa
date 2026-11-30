package com.example.backend;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.example.backend.dto.AccessibilityStatus;
import com.example.backend.dto.PlacesResponseDto;
import com.example.backend.dto.RouteRequestDto;
import com.example.backend.service.OverpassService;
import com.example.backend.service.RoutingService;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.test.web.client.match.MockRestRequestMatchers;
import org.springframework.test.web.client.response.MockRestResponseCreators;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;

class WheelAccessServiceTests {

    @Test
    void overpassParsesNodesWaysAccessibilityAndSortsByDistance() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer mockServer = MockRestServiceServer.bindTo(builder).build();
        OverpassService service = new OverpassService(
                builder.build(),
                List.of("https://overpass-api.de/api/interpreter"));

        String sampleOverpassJson = """
                {
                  "elements": [
                    {
                      "type": "way",
                      "id": 200,
                      "center": { "lat": 48.8600, "lon": 2.3522 },
                      "tags": {
                        "name": "Cafe Soleil",
                        "amenity": "cafe",
                        "wheelchair": "limited",
                        "addr:housenumber": "12",
                        "addr:street": "Rue de Rivoli"
                      }
                    },
                    {
                      "type": "node",
                      "id": 100,
                      "lat": 48.8568,
                      "lon": 2.3523,
                      "tags": {
                        "name": "Green Coffee",
                        "amenity": "cafe",
                        "wheelchair": "yes"
                      }
                    },
                    {
                      "type": "node",
                      "id": 300,
                      "lat": 48.8580,
                      "lon": 2.3522,
                      "tags": {
                        "name": "Old Bistro",
                        "amenity": "cafe"
                      }
                    }
                  ]
                }
                """;

        mockServer.expect(MockRestRequestMatchers.requestTo("https://overpass-api.de/api/interpreter"))
                .andRespond(MockRestResponseCreators.withSuccess(sampleOverpassJson, MediaType.APPLICATION_JSON));

        PlacesResponseDto response = service.findPlaces(48.8566, 2.3522, 1000, "cafe", "", null);

        assertThat(response.total()).isEqualTo(3);
        assertThat(response.places().get(0).name()).isEqualTo("Green Coffee");
        assertThat(response.places().get(0).accessibility()).isEqualTo(AccessibilityStatus.ACCESSIBLE);
        assertThat(response.places().get(1).accessibility()).isEqualTo(AccessibilityStatus.UNKNOWN);
        assertThat(response.places().get(2).accessibility()).isEqualTo(AccessibilityStatus.PARTIALLY_ACCESSIBLE);
        assertThat(response.places().get(2).address()).isEqualTo("12 Rue de Rivoli");
        mockServer.verify();
    }

    @Test
    void routingServiceRequiresApiKey() {
        RoutingService service = new RoutingService(
                RestClient.builder().build(),
                "https://api.heigit.org/openrouteservice/v2/directions/wheelchair/geojson",
                "");

        RouteRequestDto request = new RouteRequestDto(48.8575, 2.3514, 48.8592, 2.3470, null, null, null);

        assertThatThrownBy(() -> service.calculateWheelchairRoute(request))
                .isInstanceOf(ResponseStatusException.class)
                .satisfies(ex -> assertThat(((ResponseStatusException) ex).getStatusCode())
                        .isEqualTo(HttpStatus.SERVICE_UNAVAILABLE));
    }

    @Test
    void routingServiceConvertsGeoJsonLonLatToLeafletLatLon() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer mockServer = MockRestServiceServer.bindTo(builder).build();
        RoutingService service = new RoutingService(
                builder.build(),
                "https://api.heigit.org/openrouteservice/v2/directions/wheelchair/geojson",
                "test-key");

        String sampleOrsGeoJson = """
                {
                  "type": "FeatureCollection",
                  "features": [
                    {
                      "type": "Feature",
                      "geometry": {
                        "type": "LineString",
                        "coordinates": [
                          [2.3514, 48.8575],
                          [2.3470, 48.8592]
                        ]
                      },
                      "properties": {
                        "summary": { "distance": 418.0, "duration": 278.1 },
                        "segments": [
                          {
                            "steps": [
                              {
                                "distance": 418.0,
                                "duration": 278.1,
                                "instruction": "Head west on Rue de Rivoli",
                                "name": "Rue de Rivoli"
                              }
                            ]
                          }
                        ]
                      }
                    }
                  ]
                }
                """;

        mockServer.expect(MockRestRequestMatchers.requestTo(
                        "https://api.heigit.org/openrouteservice/v2/directions/wheelchair/geojson"))
                .andRespond(MockRestResponseCreators.withSuccess(
                        sampleOrsGeoJson,
                        MediaType.parseMediaType("application/geo+json")));

        var route = service.calculateWheelchairRoute(
                new RouteRequestDto(48.8575, 2.3514, 48.8592, 2.3470, 6, 0.06, "paved"));

        assertThat(route.distanceMeters()).isEqualTo(418.0);
        assertThat(route.coordinates().get(0).lat()).isEqualTo(48.8575);
        assertThat(route.coordinates().get(0).lon()).isEqualTo(2.3514);
        assertThat(route.steps()).hasSize(1);
        mockServer.verify();
    }
}
