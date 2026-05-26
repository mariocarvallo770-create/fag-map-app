window.renderDashboard = function(spacesData, bookings) {
    initListFilters(spacesData, bookings);
    renderSpacesList(spacesData, 'all');
    renderMyBookings(spacesData, bookings);
};

function renderMyBookings(spacesData, bookings) {
    const container = document.getElementById('my-bookings-container');
    container.innerHTML = '';
    
    if (!window.currentUser) {
        container.parentElement.style.display = 'none';
        return;
    }
    container.parentElement.style.display = 'block';

    let hasBookings = false;

    for (const spaceId in bookings) {
        for (const time in bookings[spaceId]) {
            const b = bookings[spaceId][time];
            if (b.email === window.currentUser.email) {
                hasBookings = true;
                const space = spacesData.find(s => s.id === spaceId);
                
                const card = document.createElement('div');
                card.className = `space-card glass`;
                card.style.borderTopColor = 'var(--primary)';
                card.innerHTML = `
                    <div class="card-header">
                        <div>
                            <h3>${space ? space.name : spaceId}</h3>
                            <span class="card-building" style="color:#e2e8f0; font-weight:600;">📅 Hoje, às ${time}</span>
                        </div>
                    </div>
                    <div class="card-action">
                        <button class="btn-cancel" onclick="cancelBooking('${spaceId}', '${time}')">Remover Agendamento</button>
                    </div>
                `;
                container.appendChild(card);
            }
        }
    }
    
    if (!hasBookings) {
        container.innerHTML = `<p style="color: var(--text-muted); font-size: 0.9rem; padding: 12px;">Nenhuma reserva ativa vinculada à sua conta.</p>`;
    }
}

function initListFilters(spacesData, bookings) {
    const filterBtns = document.querySelectorAll('.filter-status-btn');
    
    // Remove old listeners to avoid duplicates if called multiple times
    filterBtns.forEach(btn => {
        const newBtn = btn.cloneNode(true);
        btn.parentNode.replaceChild(newBtn, btn);
    });

    document.querySelectorAll('.filter-status-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.filter-status-btn').forEach(b => b.classList.remove('active'));
            e.currentTarget.classList.add('active');
            const statusType = e.currentTarget.getAttribute('data-status');
            renderSpacesList(spacesData, statusType);
        });
    });
}

function renderSpacesList(spacesData, filterStatus) {
    const container = document.getElementById('spaces-list-container');
    container.innerHTML = ''; // Clear

    // Filter data
    const filteredSpaces = spacesData.filter(space => {
        if (filterStatus === 'all') return true;
        return space.status === filterStatus;
    });

    if (filteredSpaces.length === 0) {
        container.innerHTML = `<p style="color: var(--text-muted); grid-column: 1/-1; text-align: center; padding: 40px;">Nenhum espaço encontrado com este status.</p>`;
        return;
    }

    filteredSpaces.forEach(space => {
        // Find building name globally from app.js buildingsData
        let buildingName = 'Bloco Desconhecido';
        if (typeof buildingsData !== 'undefined') {
            const building = buildingsData.find(b => b.id === space.parent);
            if (building) buildingName = building.name;
        }

        const statusLabel = space.status === 'available' ? 'Livre' : 
                            space.status === 'occupied' ? 'Ocupado' : 'Reservado';

        const card = document.createElement('div');
        card.className = `space-card glass status-${space.status}`;
        
        card.innerHTML = `
            <div class="card-header">
                <div>
                    <h3>${space.name}</h3>
                    <span class="card-building">${buildingName}</span>
                </div>
                <span class="status-badge ${space.status}">${statusLabel}</span>
            </div>
            <div class="card-details">
                <span>📍 Tipo: ${capitalize(space.type)}</span>
                <span>👥 Capacidade: ${space.capacity} pessoas</span>
                <span>⚙️ Recursos: ${space.resources}</span>
            </div>
            <div class="card-action">
                <a class="action-link" onclick="openBookingFromDashboard('${space.id}')">Ver Detalhes / Reservar →</a>
            </div>
        `;

        container.appendChild(card);
    });
}

// Helper to interact with main App logic
window.openBookingFromDashboard = function(spaceId) {
    if (typeof openBookingModal === 'function') {
        openBookingModal(spaceId);
    }
};

function capitalize(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
}
