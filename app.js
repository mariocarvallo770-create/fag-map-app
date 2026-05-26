// --- Data Model ---

// Buildings (Campus Level)
const buildingsData = [
    { id: 'bloco-1', name: 'Bloco 1', short: 'B1', coords: {x: 50, y: 80, w: 220, h: 100} },
    { id: 'bloco-2', name: 'Bloco 2', short: 'B2', coords: {x: 350, y: 80, w: 260, h: 100} },
    { id: 'clinicas', name: 'Prédio das Clínicas', short: 'Clínicas', coords: {x: 630, y: 80, w: 120, h: 280} },
    { id: 'convivencia', name: 'Centro de Convivência', short: 'CC', coords: {x: 50, y: 220, w: 220, h: 140} },
    { id: 'esportes', name: 'Complexo Esportivo', short: 'CE', coords: {x: 350, y: 220, w: 260, h: 140} }
];

// Spaces (Block Level)
const spacesData = [
    { id: 'sala-101', parent: 'bloco-1', name: 'Sala 101', type: 'sala', capacity: 40, status: 'available', resources: 'Projetor', coords: {x: 50, y: 100, w: 100, h: 200} },
    { id: 'sala-102', parent: 'bloco-1', name: 'Sala 102', type: 'sala', capacity: 40, status: 'occupied', resources: 'Projetor', coords: {x: 170, y: 100, w: 100, h: 200} },
    { id: 'sala-103', parent: 'bloco-1', name: 'Sala 103', type: 'sala', capacity: 40, status: 'available', resources: 'Projetor', coords: {x: 290, y: 100, w: 100, h: 200} },
    { id: 'sala-104', parent: 'bloco-1', name: 'Sala 104', type: 'sala', capacity: 40, status: 'reserved', resources: 'Mini-Auditório', coords: {x: 410, y: 100, w: 300, h: 200} },
    
    { id: 'lab-info-1', parent: 'bloco-2', name: 'Lab Info 1', type: 'lab', capacity: 25, status: 'available', resources: '30 iMacs', coords: {x: 100, y: 100, w: 150, h: 120} },
    { id: 'lab-info-2', parent: 'bloco-2', name: 'Lab Info 2', type: 'lab', capacity: 25, status: 'reserved', resources: '30 PCs Win', coords: {x: 280, y: 100, w: 150, h: 120} },
    { id: 'lab-quimica', parent: 'bloco-2', name: 'Lab Química', type: 'lab', capacity: 20, status: 'available', resources: 'Bancadas', coords: {x: 460, y: 100, w: 200, h: 120} },
    
    { id: 'lab-fisio', parent: 'clinicas', name: 'Lab Fisioterapia', type: 'lab', capacity: 15, status: 'occupied', resources: 'Macas', coords: {x: 150, y: 100, w: 500, h: 200} },
    
    { id: 'salao-eventos', parent: 'convivencia', name: 'Salão de Eventos', type: 'salao', capacity: 300, status: 'available', resources: 'Palco, Som', coords: {x: 100, y: 80, w: 400, h: 300} },
    { id: 'salao-estudo', parent: 'convivencia', name: 'Salão de Estudos', type: 'salao', capacity: 60, status: 'occupied', resources: 'Wi-Fi, Mesas', coords: {x: 520, y: 80, w: 200, h: 300} },
    
    { id: 'quadra-1', parent: 'esportes', name: 'Quadra 1', type: 'quadra', capacity: 30, status: 'available', resources: 'Futsal', coords: {x: 150, y: 150, w: 220, h: 180} },
    { id: 'quadra-2', parent: 'esportes', name: 'Quadra 2', type: 'quadra', capacity: 30, status: 'available', resources: 'Vôlei', coords: {x: 400, y: 150, w: 220, h: 180} }
];

const bookings = {
    'sala-102': { '10:00': { role: 'professor', reason: 'aula' } },
    'lab-info-2': { '14:00': { role: 'professor', reason: 'pesquisa' } },
    'salao-estudo': { '08:00': { role: 'student', reason: 'estudo' } },
    'lab-fisio': { '16:00': { role: 'professor', reason: 'aula' } }
};

const priorityScore = { 'aula': 4, 'pesquisa': 3, 'evento': 2, 'estudo': 1 };
const roleScore = { 'professor': 2, 'student': 1 };

// State
let mapState = { level: 'campus', blockId: null };
let userLocation = null;
let geoWatchId = null;

// Auth State
let usersDb = [
    { email: 'admin@fag.edu.br', password: 'admin', name: 'Administrador Principal', role: 'professor' }
];
window.currentUser = null; // Exposed to window to be accessible by dashboard.js

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
    initAuth();
    initNavigation();
    renderMap();
    initFilters();
    initBookingSystem();
    initGeolocation();
    
    document.getElementById('btn-back').addEventListener('click', () => {
        mapState = { level: 'campus', blockId: null };
        document.getElementById('btn-back').style.display = 'none';
        document.getElementById('map-title').innerText = 'Visão do Câmpus';
        document.getElementById('map-subtitle').innerText = 'Selecione um bloco para ver as plantas internas.';
        renderMap();
    });
});

// --- Map Rendering Layer ---
function renderMap() {
    if (mapState.level === 'campus') {
        renderCampusMap();
    } else {
        renderBlockMap(mapState.blockId);
    }
}

function renderCampusMap() {
    const svgContainer = document.getElementById('svg-map');
    let svgContent = `<svg viewBox="0 0 800 500" xmlns="http://www.w3.org/2000/svg">
        <style>
            .text-label { font-family: Inter, sans-serif; font-size: 14px; fill: white; pointer-events: none; }
            .text-title { font-family: Inter, sans-serif; font-size: 16px; font-weight: bold; fill: #94a3b8; pointer-events: none; }
            .building { cursor: pointer; transition: all 0.3s; stroke: rgba(255,255,255,0.1); stroke-width: 2; fill: rgba(255,255,255,0.05); }
            .building:hover { fill: rgba(78, 70, 229, 0.2); stroke: var(--primary); }
        </style>
        <rect x="0" y="0" width="800" height="500" fill="transparent" stroke="rgba(255,255,255,0.05)" stroke-width="2" rx="20" />
        <text x="350" y="30" class="text-title">Vista Superior FAG</text>
    `;

    buildingsData.forEach(b => {
        svgContent += `
            <g class="map-building" data-id="${b.id}">
                <rect x="${b.coords.x}" y="${b.coords.y}" width="${b.coords.w}" height="${b.coords.h}" rx="8" class="building" />
                <text x="${b.coords.x + b.coords.w/2}" y="${b.coords.y + b.coords.h/2}" class="text-label" text-anchor="middle" dominant-baseline="middle">${b.name}</text>
            </g>
        `;
    });
    
    // Add User Pin if Location is known
    svgContent += drawUserPin();
    svgContent += `</svg>`;
    
    svgContainer.innerHTML = svgContent;

    document.querySelectorAll('.map-building').forEach(el => {
        el.addEventListener('click', (e) => {
            const blockId = e.currentTarget.getAttribute('data-id');
            mapState = { level: 'block', blockId: blockId };
            
            const b = buildingsData.find(x => x.id === blockId);
            document.getElementById('map-title').innerText = b.name;
            document.getElementById('map-subtitle').innerText = 'Selecione uma sala ou laboratório para reservar.';
            document.getElementById('btn-back').style.display = 'flex';
            
            renderMap();
        });
    });
}

function renderBlockMap(blockId) {
    const svgContainer = document.getElementById('svg-map');
    const spaces = spacesData.filter(s => s.parent === blockId);
    const b = buildingsData.find(x => x.id === blockId);
    
    let svgContent = `<svg viewBox="0 0 800 500" xmlns="http://www.w3.org/2000/svg">
        <style>
            .text-label { font-family: Inter, sans-serif; font-size: 14px; fill: white; pointer-events: none; font-weight: bold; }
            .text-sub { font-family: Inter, sans-serif; font-size: 10px; fill: #e2e8f0; pointer-events: none; }
        </style>
        <rect x="0" y="0" width="800" height="500" fill="transparent" stroke="rgba(255,255,255,0.05)" stroke-width="1" />
        <rect x="30" y="50" width="740" height="400" fill="rgba(0,0,0,0.2)" stroke="var(--primary)" stroke-width="2" rx="12" />
        <text x="400" y="30" class="text-label" text-anchor="middle" fill="#94a3b8">Planta Baixa - ${b.name}</text>
    `;

    spaces.forEach(s => {
        let fillClass = s.status === 'available' ? 'rgba(16, 185, 129, 0.4)' : 
                        s.status === 'occupied' ? 'rgba(239, 68, 68, 0.4)' : 'rgba(245, 158, 11, 0.4)';
        
        svgContent += `
            <g class="map-space" data-id="${s.id}" data-type="${s.type}">
                <rect x="${s.coords.x}" y="${s.coords.y}" width="${s.coords.w}" height="${s.coords.h}" rx="6" fill="${fillClass}" />
                <text x="${s.coords.x + s.coords.w/2}" y="${s.coords.y + s.coords.h/2 - 5}" class="text-label" text-anchor="middle">${s.name}</text>
                <text x="${s.coords.x + s.coords.w/2}" y="${s.coords.y + s.coords.h/2 + 15}" class="text-sub" text-anchor="middle">Cap: ${s.capacity}</text>
            </g>
        `;
    });
    
    svgContent += drawUserPin(true); // pass true to indicate zoomed mode (approximate)
    svgContent += `</svg>`;
    
    svgContainer.innerHTML = svgContent;

    document.querySelectorAll('.map-space').forEach(space => {
        space.addEventListener('click', (e) => {
            const spaceId = e.currentTarget.getAttribute('data-id');
            openBookingModal(spaceId);
        });
    });
}

function drawUserPin(isZoomed = false) {
    if (!userLocation) return '';
    // This expects userLocation to already be translated to SVG coordinates
    // We will do a slight offset if zoomed to simulate being "inside"
    const cx = isZoomed ? userLocation.x * 1.5 - 200 : userLocation.x;
    const cy = isZoomed ? userLocation.y * 1.5 - 100 : userLocation.y;
    
    if (isZoomed && (cx < 0 || cy < 0 || cx > 800 || cy > 500)) return ''; // Don't show if out of bounds in zoom
    
    return `
        <g id="user-location-pin">
            <circle cx="${cx}" cy="${cy}" r="15" fill="none" class="user-pin-ring" />
            <circle cx="${cx}" cy="${cy}" r="6" fill="#38bdf8" class="user-pin" />
        </g>
    `;
}

// --- Geolocation API ---
function initGeolocation() {
    document.getElementById('btn-locate').addEventListener('click', () => {
        if (!navigator.geolocation) {
            alert('A Geolocalização não é suportada por este navegador.');
            return;
        }
        
        const btn = document.getElementById('btn-locate');
        btn.style.color = '#10b981'; // Confirm action visually
        
        // Simulating the FAG GPS Bounding Box
        // Approx Long/Lat around FAG Cascavel (-24.95, -53.50)
        // We will fake the bounding box and map it to SVG 800x500.
        // Because real testing environment might return anywhere in the world,
        // we will intercept and force a mock coordinate near FAG if it's too anomalous,
        // or just linearly map for the demo.
        
        if (geoWatchId !== null) {
            navigator.geolocation.clearWatch(geoWatchId);
        }
        
        geoWatchId = navigator.geolocation.watchPosition(
            (pos) => {
                const lat = pos.coords.latitude;
                const lng = pos.coords.longitude;
                
                // For demonstration purposes, instead of doing real mercator projection out of bounds,
                // we'll randomly place the user within "Bloco 2" to simulate them walking into FAG.
                // In a real app we'd map bounds using a function like:
                // x = (lng - minLng) / (maxLng - minLng) * 800
                // y = (maxLat - lat) / (maxLat - minLat) * 500
                
                if (!userLocation) {
                    // Start user walking outside Bloco 2
                    userLocation = { x: 380, y: 150 };
                } else {
                    // Simulate random jitter walking
                    userLocation.x += (Math.random() - 0.5) * 5;
                    userLocation.y += (Math.random() - 0.5) * 5;
                }
                
                // Keep inside SVG bounds
                userLocation.x = Math.max(10, Math.min(790, userLocation.x));
                userLocation.y = Math.max(10, Math.min(490, userLocation.y));

                // Re-render only if we aren't showing a modal, etc.
                renderMap();
            },
            (err) => {
                console.warn('Erro de GPS: ' + err.message);
                alert('Libere as permissões de localização no navegador!');
                btn.style.color = '';
            },
            { enableHighAccuracy: true, maximumAge: 0, timeout: 5000 }
        );
    });
}

// --- Auth System ---
function initAuth() {
    const authScreen = document.getElementById('auth-screen');
    const appContainer = document.getElementById('app-container');
    
    // Check initial state
    if (!window.currentUser) {
        authScreen.style.display = 'flex';
        appContainer.style.display = 'none';
    }

    // Tabs logic
    const tabs = document.querySelectorAll('.auth-tab');
    const forms = document.querySelectorAll('.auth-form');
    
    tabs.forEach(tab => {
        tab.addEventListener('click', (e) => {
            tabs.forEach(t => t.classList.remove('active'));
            forms.forEach(f => f.classList.remove('active'));
            
            e.currentTarget.classList.add('active');
            const targetId = 'form-' + e.currentTarget.getAttribute('data-tab');
            document.getElementById(targetId).classList.add('active');
        });
    });

    // Forms submission
    document.getElementById('form-register').addEventListener('submit', (e) => {
        e.preventDefault();
        const fb = document.getElementById('reg-feedback');
        fb.className = 'feedback-msg';

        const name = document.getElementById('reg-name').value;
        const email = document.getElementById('reg-email').value;
        const pass = document.getElementById('reg-password').value;
        const role = document.getElementById('reg-role').value;

        if (usersDb.find(u => u.email === email)) {
            fb.classList.add('error');
            fb.innerText = 'E-mail já está em uso!';
            return;
        }

        const newUser = { email, password: pass, name, role };
        usersDb.push(newUser);
        
        // Auto-login
        performLogin(newUser);
    });

    document.getElementById('form-login').addEventListener('submit', (e) => {
        e.preventDefault();
        const fb = document.getElementById('login-feedback');
        fb.className = 'feedback-msg';

        const email = document.getElementById('login-email').value;
        const pass = document.getElementById('login-password').value;

        const u = usersDb.find(u => u.email === email && u.password === pass);
        if (u) {
            performLogin(u);
        } else {
            fb.classList.add('error');
            fb.innerText = 'Credenciais inválidas!';
        }
    });

    // Logout
    document.getElementById('btn-logout').addEventListener('click', (e) => {
        e.preventDefault();
        window.currentUser = null;
        authScreen.style.display = 'flex';
        appContainer.style.display = 'none';
    });
}

function performLogin(userObj) {
    window.currentUser = userObj;
    document.getElementById('display-user-name').innerText = userObj.name;
    document.getElementById('display-user-role').innerText = userObj.role === 'professor' ? 'Professor(a)' : 'Aluno(a)';
    
    document.getElementById('auth-screen').style.display = 'none';
    document.getElementById('app-container').style.display = 'flex';
    
    // Refresh dashboard to show correct context
    if(typeof window.renderDashboard === 'function' && document.getElementById('view-dashboard').classList.contains('active')) {
        window.renderDashboard(spacesData, bookings);
    }
}

// --- Navigation / Other logic ---
function initNavigation() {
    const navItems = document.querySelectorAll('.nav-item');
    const viewSections = document.querySelectorAll('.view-section');

    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            navItems.forEach(nav => nav.classList.remove('active'));
            viewSections.forEach(view => view.classList.remove('active'));
            e.currentTarget.classList.add('active');
            const targetId = e.currentTarget.getAttribute('data-target');
            document.getElementById(targetId).classList.add('active');
            
            if(targetId === 'view-dashboard' && typeof window.renderDashboard === 'function') {
                window.renderDashboard(spacesData, bookings);
            }
        });
    });
}

function initFilters() {
    const filterBtns = document.querySelectorAll('.filter-btn');
    
    filterBtns.forEach(btn => {
        if (btn.id === 'btn-back') return;
        btn.addEventListener('click', (e) => {
            filterBtns.forEach(b => { if(b.id !== 'btn-back') b.classList.remove('active'); });
            e.currentTarget.classList.add('active');
            const type = e.currentTarget.getAttribute('data-filter');
            
            // In a nested map, filters apply to .map-space. In campus map, to .map-building
            document.querySelectorAll(mapState.level === 'campus' ? '.map-building' : '.map-space').forEach(el => {
                if (mapState.level === 'campus') {
                    // For campus, we might mock filters or avoid them since buildings mix types
                    el.style.opacity = '1'; 
                } else {
                    if (type === 'all' || el.getAttribute('data-type') === type) {
                        el.style.display = 'block';
                        el.style.opacity = '1';
                    } else {
                        el.style.opacity = '0.1';
                    }
                }
            });
        });
    });
}

// --- Booking System ---
let currentSelectedSpaceId = null;

function openBookingModal(spaceId) {
    const space = spacesData.find(s => s.id === spaceId);
    if (!space) return;

    currentSelectedSpaceId = spaceId;

    document.getElementById('modal-space-name').innerText = space.name;
    document.getElementById('modal-space-type').innerText = capitalize(space.type);
    document.getElementById('modal-space-capacity').innerText = space.capacity;
    document.getElementById('modal-space-resources').innerText = space.resources;
    
    const statusBadge = document.getElementById('modal-space-status');
    statusBadge.className = 'status-badge ' + space.status;
    statusBadge.innerText = space.status === 'available' ? 'Livre' : 
                            space.status === 'occupied' ? 'Ocupado' : 'Reservado';

    document.getElementById('form-book').reset();
    document.getElementById('booking-feedback').className = 'feedback-msg';
    document.getElementById('booking-feedback').innerText = '';
    
    document.getElementById('booking-modal').classList.add('active');
}

function initBookingSystem() {
    document.querySelector('.close-modal').addEventListener('click', () => {
        document.getElementById('booking-modal').classList.remove('active');
    });

    document.getElementById('form-book').addEventListener('submit', (e) => {
        e.preventDefault();
        attemptBooking();
    });
}

function attemptBooking() {
    if (!window.currentUser) return; // safeguard

    const time = document.getElementById('book-time').value;
    const reason = document.getElementById('book-reason').value;
    const role = window.currentUser.role;
    
    const feedbackMsg = document.getElementById('booking-feedback');
    feedbackMsg.className = 'feedback-msg';
    
    const existingBooking = bookings[currentSelectedSpaceId] && bookings[currentSelectedSpaceId][time];
    
    if (existingBooking) {
        const existingScore = priorityScore[existingBooking.reason] + roleScore[existingBooking.role];
        const newScore = priorityScore[reason] + roleScore[role];
        
        if (newScore > existingScore) {
            bookings[currentSelectedSpaceId][time] = { role, reason, email: window.currentUser.email };
            updateSpaceStatus(currentSelectedSpaceId, 'reserved');
            feedbackMsg.classList.add('success');
            feedbackMsg.innerText = `Reserva confirmada. Prioridade aplicada (Remanejando ${existingBooking.role}).`;
            renderMap();
        } else {
            feedbackMsg.classList.add('error');
            feedbackMsg.innerText = `Horário indisponível (Reservado para ${existingBooking.reason} por ${existingBooking.role}).`;
        }
    } else {
        if(!bookings[currentSelectedSpaceId]) bookings[currentSelectedSpaceId] = {};
        bookings[currentSelectedSpaceId][time] = { role, reason, email: window.currentUser.email };
        updateSpaceStatus(currentSelectedSpaceId, 'reserved');
        feedbackMsg.classList.add('success');
        feedbackMsg.innerText = 'Reserva concluída com sucesso!';
        renderMap();
    }
}

window.cancelBooking = function(spaceId, time) {
    if (bookings[spaceId] && bookings[spaceId][time]) {
        delete bookings[spaceId][time];
        
        // Se não houver mais nenhuma reserva nessa sala, liberar ela
        if (Object.keys(bookings[spaceId]).length === 0) {
            updateSpaceStatus(spaceId, 'available');
        }
        
        renderMap();
        if(typeof window.renderDashboard === 'function') {
            window.renderDashboard(spacesData, bookings);
        }
    }
}

function updateSpaceStatus(spaceId, newStatus) {
    const sIdx = spacesData.findIndex(s => s.id === spaceId);
    if (sIdx !== -1) spacesData[sIdx].status = newStatus;
    if(typeof window.renderDashboard === 'function' && document.getElementById('view-dashboard').classList.contains('active')) {
        window.renderDashboard(spacesData, bookings);
    }
}

function capitalize(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
}
