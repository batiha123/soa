# WheelAccess — Wheelchair Accessibility Assistant

A full-stack Java SOA web application built with **Spring Boot** (REST web service) and **React + Vite + Leaflet** to help wheelchair users find accessible establishments worldwide and calculate wheelchair-friendly routes.

## Architecture

- **Frontend (`frontend/`)**: React (JavaScript) + Vite + Leaflet / React Leaflet (`http://localhost:5173`). Calls only the Spring Boot REST API.
- **Backend (`backend/`)**: Spring Boot 4.2.0 (Java 21, Maven, `http://localhost:8080`). Exposes REST endpoints and consumes two external web services via Spring `RestClient`:
  - **Overpass API** (`https://overpass-api.de/api/interpreter`) — nearby places, categories, keyword search, and wheelchair tags (`yes`, `limited`, `no`, unknown).
  - **OpenRouteService Directions API** (`https://api.heigit.org/openrouteservice/v2/directions/wheelchair/geojson`) — wheelchair-friendly routes, geometry, distance, duration, and optional incline/curb/surface restrictions.

## Backend REST Endpoints

- `GET /api/test` — Health/connection check.
- `GET /api/places?lat=...&lon=...&radius=1000&category=all&q=coffee` — Search nearby establishments by coordinates, radius, category, and optional keyword.
- `GET /api/places/accessible?lat=...&lon=...&radius=1500&category=cafe&excludeId=...` — Find nearby wheelchair-accessible alternatives in the same category.
- `POST /api/routes` — Calculate a wheelchair-friendly route between start and destination coordinates (supports optional `maxIncline`, `maxCurbHeight`, and `surfaceType`).

## How to Run

### 1. Start the Spring Boot Backend

Get a free API key from [OpenRouteService](https://openrouteservice.org/) and either set it as an environment variable or place it in a gitignored `backend/.env` file (`ORS_API_KEY=your_key_here`). Never commit it to Git.

**PowerShell (Windows):**
```powershell
cd backend
$env:ORS_API_KEY="your_openrouteservice_api_key_here"
.\mvnw.cmd spring-boot:run
```

### 2. Start the React Frontend

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser and click **Start Navigating**.
