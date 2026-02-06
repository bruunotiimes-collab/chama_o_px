// =====================================================
// ADMIN DASHBOARD LOGIC - Chama o PX!
// =====================================================

// Auth Check - Redirect if not logged in
if (sessionStorage.getItem('adminLoggedIn') !== 'true') {
    window.location.href = 'admin-login.html';
}

// DOM Elements
const requestsList = document.getElementById('requestsList');
const loadingState = document.getElementById('loadingState');
const emptyState = document.getElementById('emptyState');
const statusFilter = document.getElementById('statusFilter');
const searchInput = document.getElementById('searchInput');
const refreshBtn = document.getElementById('refreshBtn');
const logoutBtn = document.getElementById('logoutBtn');
const detailModal = document.getElementById('detailModal');
const closeModal = document.getElementById('closeModal');
const modalBody = document.getElementById('modalBody');

// Stats Elements
const totalCount = document.getElementById('totalCount');
const pendingCount = document.getElementById('pendingCount');
const approvedCount = document.getElementById('approvedCount');
const completedCount = document.getElementById('completedCount');
const requestsCount = document.getElementById('requestsCount');

// App State
let allRequests = [];
let filteredRequests = [];

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    // Display admin user name
    const adminUser = sessionStorage.getItem('adminUser') || 'Admin';
    document.getElementById('adminUserName').textContent = adminUser;

    // Load requests
    loadRequests();

    // Setup event listeners
    setupEventListeners();
});

// Setup Event Listeners
function setupEventListeners() {
    // Logout
    logoutBtn.addEventListener('click', () => {
        sessionStorage.removeItem('adminLoggedIn');
        sessionStorage.removeItem('adminUser');
        sessionStorage.removeItem('loginTime');
        window.location.href = 'admin-login.html';
    });

    // Filter change
    statusFilter.addEventListener('change', applyFilters);

    // Search input (debounced)
    let searchTimeout;
    searchInput.addEventListener('input', () => {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(applyFilters, 300);
    });

    // Refresh button
    refreshBtn.addEventListener('click', loadRequests);

    // Modal close
    closeModal.addEventListener('click', () => {
        detailModal.style.display = 'none';
    });

    // Close modal on outside click
    detailModal.addEventListener('click', (e) => {
        if (e.target === detailModal) {
            detailModal.style.display = 'none';
        }
    });

    // ESC key to close modal
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && detailModal.style.display !== 'none') {
            detailModal.style.display = 'none';
        }
    });
}

// Load Requests from Firestore (Real-time)
function loadRequests() {
    loadingState.style.display = 'flex';
    emptyState.style.display = 'none';

    // Clear existing request cards
    const existingCards = requestsList.querySelectorAll('.request-card');
    existingCards.forEach(card => card.remove());

    // Real-time listener
    db.collection('solicitacoes')
        .orderBy('dataCriacao', 'desc')
        .onSnapshot((snapshot) => {
            allRequests = snapshot.docs.map(doc => ({
                docId: doc.id,
                ...doc.data()
            }));

            updateStats();
            applyFilters();
            loadingState.style.display = 'none';
        }, (error) => {
            console.error('Erro ao carregar solicitações:', error);
            loadingState.innerHTML = `
                <span class="material-icons-round" style="color: var(--error-color);">error</span>
                <p>Erro ao carregar dados. Verifique a conexão.</p>
            `;
        });
}

// Update Statistics
function updateStats() {
    const total = allRequests.length;
    const pending = allRequests.filter(r => r.status === 'pendente').length;
    const approved = allRequests.filter(r => r.status === 'aprovada').length;
    const completed = allRequests.filter(r => r.status === 'concluida').length;

    totalCount.textContent = total;
    pendingCount.textContent = pending;
    approvedCount.textContent = approved;
    completedCount.textContent = completed;
}

// Apply Filters
function applyFilters() {
    const status = statusFilter.value;
    const searchTerm = searchInput.value.toLowerCase().trim();

    filteredRequests = allRequests.filter(request => {
        // Status filter
        if (status !== 'todos' && request.status !== status) {
            return false;
        }

        // Search filter
        if (searchTerm) {
            const searchFields = [
                request.solicitante,
                request.email,
                request.origem,
                request.destino,
                request.tipo_servico,
                request.tipo_veiculo
            ].filter(Boolean).join(' ').toLowerCase();

            if (!searchFields.includes(searchTerm)) {
                return false;
            }
        }

        return true;
    });

    renderRequests();
}

// Render Requests
function renderRequests() {
    // Clear existing cards
    const existingCards = requestsList.querySelectorAll('.request-card');
    existingCards.forEach(card => card.remove());

    // Update count
    requestsCount.textContent = `${filteredRequests.length} registro${filteredRequests.length !== 1 ? 's' : ''}`;

    // Show empty state if no requests
    if (filteredRequests.length === 0) {
        emptyState.style.display = 'flex';
        return;
    }

    emptyState.style.display = 'none';

    // Render cards
    filteredRequests.forEach(request => {
        const card = createRequestCard(request);
        requestsList.appendChild(card);
    });
}

// Create Request Card
function createRequestCard(request) {
    const card = document.createElement('div');
    card.className = `request-card status-${request.status || 'pendente'}`;

    const dataCriacao = request.dataCriacao ? new Date(request.dataCriacao) : null;
    const dataFormatada = dataCriacao ? dataCriacao.toLocaleDateString('pt-BR') : '-';
    const horaFormatada = dataCriacao ? dataCriacao.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '-';

    const statusText = {
        'pendente': 'Pendente',
        'aprovada': 'Aprovada',
        'concluida': 'Concluída'
    };

    const tipoServicoText = {
        'motorista': 'Motorista',
        'ajudante': 'Ajudante',
        'ambos': 'Motorista + Ajudante'
    };

    card.innerHTML = `
        <div class="request-header">
            <div class="request-title">
                <h3>${request.solicitante || 'Sem nome'}</h3>
                <span class="request-id">#${request.id || request.docId.substring(0, 8)}</span>
            </div>
            <span class="status-badge ${request.status || 'pendente'}">${statusText[request.status] || 'Pendente'}</span>
        </div>
        <div class="request-details">
            <div class="detail-item">
                <span class="material-icons-round">work</span>
                ${tipoServicoText[request.tipo_servico] || request.tipo_servico || '-'}
            </div>
            <div class="detail-item">
                <span class="material-icons-round">local_shipping</span>
                ${request.tipo_veiculo || '-'}
            </div>
            <div class="detail-item">
                <span class="material-icons-round">route</span>
                ${request.origem || '-'} → ${request.destino || '-'}
            </div>
            <div class="detail-item">
                <span class="material-icons-round">calendar_today</span>
                ${dataFormatada} às ${horaFormatada}
            </div>
        </div>
    `;

    card.addEventListener('click', () => showRequestDetail(request));

    return card;
}

// Show Request Detail Modal
function showRequestDetail(request) {
    const dataCriacao = request.dataCriacao ? new Date(request.dataCriacao) : null;
    const dataFormatada = dataCriacao ? dataCriacao.toLocaleDateString('pt-BR') : '-';
    const horaFormatada = dataCriacao ? dataCriacao.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '-';

    const dataInicio = request.data_inicio ? new Date(request.data_inicio + 'T00:00:00').toLocaleDateString('pt-BR') : '-';

    const tipoServicoText = {
        'motorista': 'Motorista',
        'ajudante': 'Ajudante',
        'ambos': 'Motorista + Ajudante'
    };

    const statusText = {
        'pendente': 'Pendente',
        'aprovada': 'Aprovada',
        'concluida': 'Concluída'
    };

    modalBody.innerHTML = `
        <h2 style="color: var(--primary-color); margin-top: 0; margin-bottom: 20px; display: flex; align-items: center; gap: 10px;">
            <span class="material-icons-round">assignment</span>
            Detalhes da Solicitação
        </h2>
        
        <div class="detail-section">
            <h4><span class="material-icons-round">person</span> Solicitante</h4>
            <div class="detail-row">
                <span class="label">Nome:</span>
                <span class="value">${request.solicitante || '-'}</span>
            </div>
            <div class="detail-row">
                <span class="label">E-mail:</span>
                <span class="value">${request.email || '-'}</span>
            </div>
            <div class="detail-row">
                <span class="label">Telefone:</span>
                <span class="value">${request.telefone || '-'}</span>
            </div>
        </div>
        
        <div class="detail-section">
            <h4><span class="material-icons-round">work</span> Serviço</h4>
            <div class="detail-row">
                <span class="label">Tipo:</span>
                <span class="value">${tipoServicoText[request.tipo_servico] || request.tipo_servico || '-'}</span>
            </div>
            <div class="detail-row">
                <span class="label">CNH Necessária:</span>
                <span class="value">${request.categoria_cnh || 'N/A'}</span>
            </div>
            <div class="detail-row">
                <span class="label">Observações:</span>
                <span class="value">${request.observacoes_prof || '-'}</span>
            </div>
        </div>
        
        <div class="detail-section">
            <h4><span class="material-icons-round">local_shipping</span> Veículo</h4>
            <div class="detail-row">
                <span class="label">Tipo:</span>
                <span class="value">${request.tipo_veiculo || '-'}</span>
            </div>
            <div class="detail-row">
                <span class="label">Placa:</span>
                <span class="value">${request.placa || '-'}</span>
            </div>
            <div class="detail-row">
                <span class="label">Frota:</span>
                <span class="value">${request.frota || '-'}</span>
            </div>
        </div>
        
        <div class="detail-section">
            <h4><span class="material-icons-round">map</span> Viagem</h4>
            <div class="detail-row">
                <span class="label">Origem:</span>
                <span class="value">${request.origem || '-'}</span>
            </div>
            <div class="detail-row">
                <span class="label">Destino:</span>
                <span class="value">${request.destino || '-'}</span>
            </div>
            <div class="detail-row">
                <span class="label">Data de Início:</span>
                <span class="value">${dataInicio}</span>
            </div>
            <div class="detail-row">
                <span class="label">Horário:</span>
                <span class="value">${request.horario || '-'}</span>
            </div>
            <div class="detail-row">
                <span class="label">Duração (dias):</span>
                <span class="value">${request.duracao_estimada || '-'}</span>
            </div>
        </div>
        
        <div class="detail-section">
            <h4><span class="material-icons-round">info</span> Status</h4>
            <div class="detail-row">
                <span class="label">Status Atual:</span>
                <span class="value"><span class="status-badge ${request.status || 'pendente'}">${statusText[request.status] || 'Pendente'}</span></span>
            </div>
            <div class="detail-row">
                <span class="label">Criado em:</span>
                <span class="value">${dataFormatada} às ${horaFormatada}</span>
            </div>
        </div>
        
        <div class="status-actions">
            <button class="btn btn-secondary" onclick="updateRequestStatus('${request.docId}', 'pendente')">
                <span class="material-icons-round">hourglass_empty</span> Pendente
            </button>
            <button class="btn btn-primary" onclick="updateRequestStatus('${request.docId}', 'aprovada')">
                <span class="material-icons-round">check_circle</span> Aprovar
            </button>
            <button class="btn btn-success" onclick="updateRequestStatus('${request.docId}', 'concluida')">
                <span class="material-icons-round">verified</span> Concluir
            </button>
        </div>
    `;

    detailModal.style.display = 'flex';
}

// Update Request Status
async function updateRequestStatus(docId, newStatus) {
    try {
        await db.collection('solicitacoes').doc(docId).update({
            status: newStatus,
            dataAtualizacao: new Date().toISOString()
        });

        detailModal.style.display = 'none';

        // Show feedback (optional - the real-time listener will update the UI)
        console.log(`Status atualizado para: ${newStatus}`);
    } catch (error) {
        console.error('Erro ao atualizar status:', error);
        alert('Erro ao atualizar status. Tente novamente.');
    }
}
