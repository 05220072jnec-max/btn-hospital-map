// Hospital Location Map of Bhutan


// Create map

const map = L.map("map").setView([27.5, 90.4], 8);


// Add basemap

const osm = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  attribution: "© OpenStreetMap contributors"
}).addTo(map);


// Create layer groups

const dzongkhagLayer = L.layerGroup().addTo(map);
const healthLayer = L.layerGroup().addTo(map);



// Zoom function

function zoomToBhutan() {
  map.setView([27.5, 90.4], 8);
}

// Load both GeoJSONs and process
Promise.all([
  fetch("Data/bhutan_dzong_web.geojson").then(response => response.json()),
  fetch("Data/bhutan_health_center.geojson").then(response => response.json())
])
.then(([dzongkhagData, healthData]) => {
  // Process dzongkhag layer
  L.geoJSON(dzongkhagData, {
    style: {
      color: "black",
      weight: 1,
      fillColor: "orange",
      fillOpacity: 0.3
    },
    onEachFeature: function(feature, layer) {
      const name = feature.properties?.adm1_name || feature.properties?.Dzongkhag || feature.properties?.dzongkhag || "Dzongkhag Boundary";
      // Count health centers in this dzongkhag
      let count = 0;
      healthData.features.forEach(healthFeature => {
        // Assuming MultiPoint with one point
        const point = healthFeature.geometry.coordinates[0];
        if (turf.booleanPointInPolygon(point, feature)) {
          count++;
        }
      });
      layer.bindPopup(`<strong>${name}</strong><br/>Health Centers: ${count}`);
      layer.on('mouseover', function(e) { this.openPopup(); });
      layer.on('mouseout', function(e) { this.closePopup(); });
    }
  }).addTo(dzongkhagLayer);

  // Process health layer
  L.geoJSON(healthData, {
    pointToLayer: function(feature, latlng) {
      return L.circleMarker(latlng, {
        radius: 6,
        color: "red",
        fillColor: "red",
        fillOpacity: 0.8
      });
    },
    onEachFeature: function(feature, layer) {
      const props = feature.properties || {};
      const name = props.name_new || props.name_old || "Health Center";
      const type = props.type_new || props.type_old || "Health Facility";
      const dzongkhag = props.dzongkhag ? `Dzongkhag: ${props.dzongkhag}` : "";
      const village = props.village ? `Village: ${props.village}` : "";
      const status = props.status_1 ? `Status: ${props.status_1}` : "";
      const beds = props.no__of_bed ? `Beds: ${props.no__of_bed}` : "";
      const popupContent = `
        <strong>${name}</strong><br/>
        ${type}<br/>
        ${dzongkhag}<br/>
        ${village}<br/>
        ${status}
        ${beds}<br/>
        Lat: ${feature.geometry.coordinates[0][1].toFixed(6)}<br/>
        Lng: ${feature.geometry.coordinates[0][0].toFixed(6)}
      `;
      layer.bindPopup(popupContent);
    }
  }).addTo(healthLayer);

  // Create dzongkhags list for search
  let dzongkhags = dzongkhagData.features.map(feature => {
    const name = feature.properties?.adm1_name || feature.properties?.Dzongkhag || "Unknown";
    let count = 0;
    healthData.features.forEach(healthFeature => {
      const point = healthFeature.geometry.coordinates[0];
      if (turf.booleanPointInPolygon(point, feature)) {
        count++;
      }
    });
    const centroid = turf.centroid(feature);
    const lat = centroid.geometry.coordinates[1];
    const lng = centroid.geometry.coordinates[0];
    return { name, count, lat, lng, feature };
  });

  // Search functionality
  document.getElementById('searchBtn').addEventListener('click', function() {
    const query = document.getElementById('searchInput').value.toLowerCase().trim();
    const dzong = dzongkhags.find(d => d.name.toLowerCase().includes(query));
    if (dzong) {
      const geoJsonLayer = L.geoJSON(dzong.feature);
      map.fitBounds(geoJsonLayer.getBounds());
      L.popup()
        .setLatLng([dzong.lat, dzong.lng])
        .setContent(`<strong>${dzong.name}</strong><br/>Health Centers: ${dzong.count}<br/>Lat: ${dzong.lat.toFixed(6)}<br/>Lng: ${dzong.lng.toFixed(6)}`)
        .openOn(map);
    } else {
      alert('Dzongkhag not found. Please check the name.');
    }
  });
})
.catch(error => console.error("Error loading data:", error));


// Layer control

const overlayMaps = {
  "Dzongkhag Boundary": dzongkhagLayer,
  "Health Centers": healthLayer
};

L.control.layers(null, overlayMaps).addTo(map);