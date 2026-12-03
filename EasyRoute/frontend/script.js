
// Get HTML elements
const startInput = document.getElementById("start-location");
const destinationInput = document.getElementById("destination");
const searchButton = document.getElementById("search-button");


// Initialize the map
const map = L.map("map").setView([13.7563, 100.5018], 13);

// Load OpenStreetMap tiles
L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
}).addTo(map);


// Store location markers and selected coordinates
let startMarker = null;
let destinationMarker = null;
let coordinateMarker = null;

// Store the calculated route
let routeLine = null;

let selectedStartCoords = null;
let selectedDestinationCoords = null;

// Track which location the user wants to select
let selectionMode = null;

// Map selection buttons
const selectStartButton =
    document.getElementById("select-start-button");

const selectDestinationButton =
    document.getElementById("select-destination-button");


// Search for a location and return its coordinates
async function findLocation(place) {

    const params = new URLSearchParams({
        format: "jsonv2",
        limit: "1",
        q: place,
        "accept-language": "th,en"
    });

    const url =
        "https://nominatim.openstreetmap.org/search?" + params;

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("Location search failed: " + response.status);
    }

    const results = await response.json();

    if (results.length === 0) {
        return null;
    }

    return [
        Number(results[0].lat),
        Number(results[0].lon)
    ];
}


// Calculate a pedestrian route using Valhalla
async function calculateRoute(startCoords, destinationCoords) {

    const response = await fetch(
        "https://valhalla1.openstreetmap.de/route",
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                locations: [
                    {
                        lat: startCoords[0],
                        lon: startCoords[1],
                        type: "break"
                    },
                    {
                        lat: destinationCoords[0],
                        lon: destinationCoords[1],
                        type: "break"
                    }
                ],
                costing: "pedestrian",
                units: "km",
                format: "osrm",
                shape_format: "geojson",
                directions_type: "none"
            })
        }
    );

    if (!response.ok) {
        throw new Error(
            "Routing request failed: " + response.status
        );
    }

    const data = await response.json();

    if (data.code !== "Ok" || !data.routes?.length) {
        throw new Error(
            data.message || "No pedestrian route found."
        );
    }

    const route = data.routes[0];

    if (!route.geometry?.coordinates?.length) {
        throw new Error("Route geometry is missing.");
    }

    // Remove previous route
    if (routeLine) {
        map.removeLayer(routeLine);
    }

    // Draw route on the map
    routeLine = L.geoJSON(route.geometry, {
        style: {
            color: "#2563eb",
            weight: 5,
            opacity: 0.8
        }
    }).addTo(map);

    // Show the entire route
    map.fitBounds(
        routeLine.getBounds(),
        { padding: [40, 40] }
    );

    return route;
}



// Select locations by clicking the map
map.on("click", function (event) {

    const lat = event.latlng.lat;
    const lng = event.latlng.lng;

    const coords = [lat, lng];

    // No selection mode: show coordinates
    if (!selectionMode) {

        if (coordinateMarker) {
            map.removeLayer(coordinateMarker);
        }

        coordinateMarker = L.marker(coords)
            .addTo(map)
            .bindPopup(
                "Latitude: " + lat.toFixed(6) +
                "<br>Longitude: " + lng.toFixed(6)
            )
            .openPopup();

        return;
    }

    // Select starting location
    if (selectionMode === "start") {

        selectedStartCoords = coords;

        startInput.value = lat.toFixed(6) + ", " + lng.toFixed(6);

        if (startMarker) map.removeLayer(startMarker);

        startMarker = L.marker(coords)
            .addTo(map)
            .bindPopup("Starting point selected from map");
    }

    // Select destination
    else if (selectionMode === "destination") {

        selectedDestinationCoords = coords;

        destinationInput.value = lat.toFixed(6) + ", " + lng.toFixed(6);

        if (destinationMarker) map.removeLayer(destinationMarker);

        destinationMarker = L.marker(coords)
            .addTo(map)
            .bindPopup("Destination selected from map");
    }

    selectionMode = null;
    map.getContainer().style.cursor = "";

});

// Activate starting location selection
selectStartButton.addEventListener("click", function () {

    selectionMode = "start";
    map.getContainer().style.cursor = "crosshair";

});

// Activate destination selection
selectDestinationButton.addEventListener("click", function () {

    selectionMode = "destination";
    map.getContainer().style.cursor = "crosshair";

});

// Clear selected coordinates when users manually edit inputs
startInput.addEventListener("input", function () {
    selectedStartCoords = null;
});

destinationInput.addEventListener("input", function () {
    selectedDestinationCoords = null;
});


// Find locations and calculate a route
searchButton.addEventListener("click", async function () {

    const start = startInput.value.trim();
    const destination = destinationInput.value.trim();

    if (start === "" || destination === "") {
        alert("Please enter both locations.");
        return;
    }

    searchButton.disabled = true;
    searchButton.textContent = "Calculating route...";

    const routeInfo = document.getElementById("route-info");
    routeInfo.textContent = "Finding locations...";

    try {

        // Get starting coordinates
        const startCoords =
            selectedStartCoords || await findLocation(start);

        if (!startCoords) {
            throw new Error("Starting location not found.");
        }

        // Respect Nominatim's request interval
        if (!selectedStartCoords && !selectedDestinationCoords) {
            await new Promise(resolve => setTimeout(resolve, 1000));
        }

        // Get destination coordinates
        const destinationCoords =
            selectedDestinationCoords || await findLocation(destination);

        if (!destinationCoords) {
            throw new Error("Destination not found.");
        }

        // Remove previous markers
        if (startMarker) map.removeLayer(startMarker);
        if (destinationMarker) map.removeLayer(destinationMarker);

        // Create safe popup content
        const startPopup = document.createElement("div");
        startPopup.textContent = "Starting point: " + start;

        const destinationPopup = document.createElement("div");
        destinationPopup.textContent = "Destination: " + destination;

        // Display new markers
        startMarker = L.marker(startCoords)
            .addTo(map)
            .bindPopup(startPopup);

        destinationMarker = L.marker(destinationCoords)
            .addTo(map)
            .bindPopup(destinationPopup);

        // Calculate the pedestrian route
        routeInfo.textContent = "Calculating pedestrian route...";

        const route = await calculateRoute(
            startCoords,
            destinationCoords
        );

        // Format distance
        const distance = route.distance >= 1000
            ? (route.distance / 1000).toFixed(2) + " km"
            : Math.round(route.distance) + " m";

        // Format estimated travel time
        const totalMinutes = Math.round(route.duration / 60);

        const duration = totalMinutes >= 60
            ? Math.floor(totalMinutes / 60) + " hr " +
              (totalMinutes % 60) + " min"
            : totalMinutes + " min";

        // Display route information
        routeInfo.textContent =
            "Distance: " + distance +
            " | Estimated walking time: " + duration;

    } catch (error) {

        routeInfo.textContent =
            "Could not calculate route: " + error.message;

        console.error(error);

    } finally {

        searchButton.disabled = false;
        searchButton.textContent = "Find accessible routes";

    }

});

