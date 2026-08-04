// Global Variables
let map;
let markerClusterGroup;
let allData = [];
let filteredData = [];
let selectedCctv = 'ALL'; // ALL, Y, N
let selectedTypes = new Set();
let searchQuery = '';

// Icons
const blueIcon = L.divIcon({
  className: 'custom-pin custom-pin-blue',
  html: '<i class="fa-solid fa-shield"></i>',
  iconSize: [22, 22],
  iconAnchor: [11, 11],
  popupAnchor: [0, -11]
});

const redIcon = L.divIcon({
  className: 'custom-pin custom-pin-red',
  html: '<i class="fa-solid fa-triangle-exclamation"></i>',
  iconSize: [22, 22],
  iconAnchor: [11, 11],
  popupAnchor: [0, -11]
});

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
  initMap();
  loadData();
  setupEventListeners();
});

// Initialize Leaflet Map
function initMap() {
  // Center of South Korea
  map = L.map('map', {
    center: [36.3, 127.8],
    zoom: 7,
    zoomControl: false
  });

  // Custom Zoom Control position
  L.control.zoom({ position: 'bottomright' }).addTo(map);

  // CartoDB Dark Matter tile layer for modern sleek aesthetic
  L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/">CARTO</a>',
    subdomains: 'abcd',
    maxZoom: 19
  }).addTo(map);

  // Initialize MarkerCluster Group
  markerClusterGroup = L.markerClusterGroup({
    chunkedLoading: true,
    chunkInterval: 100,
    chunkDelay: 50,
    maxClusterRadius: 50,
    spiderfyOnMaxZoom: true,
    showCoverageOnHover: false,
    zoomToBoundsOnClick: true
  });

  map.addLayer(markerClusterGroup);
}

// Load JSON Data
async function loadData() {
  try {
    const res = await fetch('data.json');
    if (!res.ok) throw new Error('data.json 로드 실패');
    allData = await res.json();
    
    // Initialize Facility Types set
    const typeCounts = {};
    allData.forEach(item => {
      const type = item.type || '기타';
      typeCounts[type] = (typeCounts[type] || 0) + 1;
      selectedTypes.add(type);
    });

    renderFacilityTypeCheckboxes(typeCounts);
    applyFilters();
  } catch (err) {
    console.error('Data loading error:', err);
    alert('데이터를 불러오는 중 오류가 발생했습니다: ' + err.message);
  }
}

// Render Facility Types Checkboxes in Sidebar
function renderFacilityTypeCheckboxes(typeCounts) {
  const container = document.getElementById('facilityTypeList');
  container.innerHTML = '';

  const sortedTypes = Object.keys(typeCounts).sort((a, b) => typeCounts[b] - typeCounts[a]);

  sortedTypes.forEach(type => {
    const item = document.createElement('label');
    item.className = 'checkbox-item';
    item.innerHTML = `
      <input type="checkbox" value="${type}" checked />
      <span class="checkbox-label-text">${type}</span>
      <span class="checkbox-count">${typeCounts[type].toLocaleString()}</span>
    `;

    const checkbox = item.querySelector('input');
    checkbox.addEventListener('change', (e) => {
      if (e.target.checked) {
        selectedTypes.add(type);
      } else {
        selectedTypes.delete(type);
      }
      applyFilters();
    });

    container.appendChild(item);
  });
}

// Setup Event Listeners for Controls & Filters
function setupEventListeners() {
  // Sidebar Toggle
  const sidebar = document.getElementById('sidebar');
  const toggleBtn = document.getElementById('sidebarToggleBtn');
  const floatingBtn = document.getElementById('floatingMenuBtn');

  toggleBtn.addEventListener('click', () => {
    sidebar.classList.add('collapsed');
  });

  floatingBtn.addEventListener('click', () => {
    sidebar.classList.remove('collapsed');
  });

  // CCTV Filter Pills
  const pillBtns = document.querySelectorAll('#cctvFilterGroup .pill-btn');
  pillBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      pillBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      selectedCctv = btn.getAttribute('data-cctv');
      applyFilters();
    });
  });

  // Search Input
  const searchInput = document.getElementById('searchInput');
  const clearSearchBtn = document.getElementById('clearSearchBtn');

  searchInput.addEventListener('input', (e) => {
    searchQuery = e.target.value.trim().toLowerCase();
    clearSearchBtn.style.display = searchQuery ? 'block' : 'none';
    applyFilters();
  });

  clearSearchBtn.addEventListener('click', () => {
    searchInput.value = '';
    searchQuery = '';
    clearSearchBtn.style.display = 'none';
    applyFilters();
  });

  // Select/Deselect All Facility Types
  const selectAllBtn = document.getElementById('selectAllTypesBtn');
  selectAllBtn.addEventListener('click', () => {
    const checkboxes = document.querySelectorAll('#facilityTypeList input[type="checkbox"]');
    const allChecked = selectedTypes.size === checkboxes.length;

    checkboxes.forEach(cb => {
      cb.checked = !allChecked;
      if (!allChecked) {
        selectedTypes.add(cb.value);
      } else {
        selectedTypes.delete(cb.value);
      }
    });

    selectAllBtn.textContent = allChecked ? '전체 선택' : '전체 해제';
    applyFilters();
  });
}

// Apply Filters & Update Map & Stats
function applyFilters() {
  filteredData = allData.filter(item => {
    // CCTV Filter
    if (selectedCctv !== 'ALL' && item.cctv !== selectedCctv) {
      return false;
    }

    // Facility Type Filter
    if (!selectedTypes.has(item.type)) {
      return false;
    }

    // Search Query Filter
    if (searchQuery) {
      const matchName = item.name.toLowerCase().includes(searchQuery);
      const matchAddr = item.addr.toLowerCase().includes(searchQuery);
      if (!matchName && !matchAddr) return false;
    }

    return true;
  });

  updateStats();
  renderMarkers();
}

// Update Statistics Dashboard
function updateStats() {
  let cctvYes = 0;
  let cctvNo = 0;

  filteredData.forEach(item => {
    if (item.cctv === 'Y') cctvYes++;
    else cctvNo++;
  });

  document.getElementById('statTotal').textContent = filteredData.length.toLocaleString();
  document.getElementById('statCctvYes').textContent = cctvYes.toLocaleString();
  document.getElementById('statCctvNo').textContent = cctvNo.toLocaleString();
}

// Render Markers on Map
function renderMarkers() {
  markerClusterGroup.clearLayers();

  const markers = [];

  filteredData.forEach(item => {
    const isCctvInstalled = item.cctv === 'Y';
    const icon = isCctvInstalled ? blueIcon : redIcon;

    const marker = L.marker([item.lat, item.lng], { icon: icon });

    // Custom Popup Content as required:
    // 1. 대상시설명
    // 2. 주소 (소재지도로명주소/지번주소)
    // 3. 보호구역도로폭
    // 4. 관할경찰서명
    const popupContent = `
      <div class="popup-card">
        <div class="popup-header">
          <div class="popup-title">${escapeHtml(item.name)}</div>
          <span class="popup-badge ${isCctvInstalled ? 'badge-blue' : 'badge-red'}">
            ${isCctvInstalled ? 'CCTV 설치 (Y)' : 'CCTV 미설치 (N)'}
          </span>
        </div>
        <div class="popup-body">
          <div class="popup-info-row">
            <i class="fa-solid fa-layer-group"></i>
            <span class="popup-info-label">시설종류:</span>
            <span class="popup-info-val">${escapeHtml(item.type)}</span>
          </div>
          <div class="popup-info-row">
            <i class="fa-solid fa-location-dot"></i>
            <span class="popup-info-label">주소:</span>
            <span class="popup-info-val">${escapeHtml(item.addr)}</span>
          </div>
          <div class="popup-info-row">
            <i class="fa-solid fa-ruler-horizontal"></i>
            <span class="popup-info-label">도로폭:</span>
            <span class="popup-info-val">${escapeHtml(item.road_width)}</span>
          </div>
          <div class="popup-info-row">
            <i class="fa-solid fa-building-columns"></i>
            <span class="popup-info-label">관할경찰서:</span>
            <span class="popup-info-val">${escapeHtml(item.police)}</span>
          </div>
        </div>
      </div>
    `;

    marker.bindPopup(popupContent, { maxWidth: 300 });
    markers.push(marker);
  });

  markerClusterGroup.addLayers(markers);
}

// Utility function to prevent XSS
function escapeHtml(str) {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
