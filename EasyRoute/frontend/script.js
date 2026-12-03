
// =========================
// 1. Get HTML Elements
// =========================

const startInput = document.getElementById("start-location");
const destinationInput = document.getElementById("destination");
const searchButton = document.getElementById("search-button");


// =========================
// 2. Search Button Event
// =========================

searchButton.addEventListener("click", function () {

    // Get user input
    const start = startInput.value.trim();
    const destination = destinationInput.value.trim();

    // Check empty inputs
    if (start === "" || destination === "") {
        alert("Please enter both locations.");
        return;
    }

    // Temporary result
    alert(
        "Starting location: " + start +
        "\nDestination: " + destination
    );

});

// =========================
// 3. Initialize Map
// =========================

const map = L.map("map").setView([13.7563, 100.5018], 13);

// =========================
// 4. Add OpenStreetMap Tiles
// =========================

L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
}).addTo(map);

// =========================
// 5. Add Map Marker
// =========================

const marker = L.marker([13.7563, 100.5018]).addTo(map);
marker.bindPopup("EasyRoute starting location").openPopup();
