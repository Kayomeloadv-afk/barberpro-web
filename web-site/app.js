// BarberPro Web - Sistema de Gestão para Barbearias
// JavaScript Application

// ==================== DADOS DE EXEMPLO ====================
const sampleData = {
  clients: [
    { id: '1', name: 'João Silva', phone: '(11) 99999-1111', email: 'joao@email.com', birthDate: '1990-05-15', visits: 12, points: 120, lastVisit: '2025-12-20' },
    { id: '2', name: 'Pedro Santos', phone: '(11) 99999-2222', email: 'pedro@email.com', birthDate: '1985-08-22', visits: 8, points: 80, lastVisit: '2025-12-18' },
    { id: '3', name: 'Carlos Oliveira', phone: '(11) 99999-3333', email: 'carlos@email.com', birthDate: '1992-03-10', visits: 15, points: 150, lastVisit: '2025-12-22' },
    { id: '4', name: 'Lucas Ferreira', phone: '(11) 99999-4444', email: 'lucas@email.com', birthDate: '1988-11-30', visits: 5, points: 50, lastVisit: '2025-12-15' },
    { id: '5', name: 'André Costa', phone: '(11) 99999-5555', email: 'andre@email.com', birthDate: '1995-07-08', visits: 20, points: 200, lastVisit: '2025-12-24' },
  ],
  barbers: [
    { id: '1', name: 'Ricardo Barbeiro', phone: '(11) 98888-1111', commissionRate: 50, isActive: true },
    { id: '2', name: 'Fernando Cortes', phone: '(11) 98888-2222', commissionRate: 45, isActive: true },
    { id: '3', name: 'Marcos Estilo', phone: '(11) 98888-3333', commissionRate: 50, isActive: true },
  ],
  services: [
    { id: '1', name: 'Corte Masculino', price: 45, duration: 30, isActive: true },
    { id: '2', name: 'Barba', price: 30, duration: 20, isActive: true },
    { id: '3', name: 'Corte + Barba', price: 65, duration: 45, isActive: true },
    { id: '4', name: 'Degradê', price: 55, duration: 40, isActive: true },
    { id: '5', name: 'Pigmentação', price: 80, duration: 60, isActive: true },
    { id: '6', name: 'Hidratação', price: 40, duration: 30, isActive: true },
  ],
  appointments: [
    { id: '1', clientId: '1', barberId: '1', serviceId: '1', date: '2025-12-25', time: '09:00', status: 'confirmed', totalPrice: 45 },
    { id: '2', clientId: '2', barberId: '2', serviceId: '3', date: '2025-12-25', time: '09:30', status: 'scheduled', totalPrice: 65 },
    { id: '3', clientId: '3', barberId: '1', serviceId: '2', date: '2025-12-25', time: '10:00', status: 'confirmed', totalPrice: 30 },
    { id: '4', clientId: '4', barberId: '3', serviceId: '4', date: '2025-12-25', time: '10:30', status: 'scheduled', totalPrice: 55 },
    { id: '5', clientId: '5', barberId: '2', serviceId: '1', date: '2025-12-25', time: '11:00', status: 'completed', totalPrice: 45 },
    { id: '6', clientId: '1', barberId: '1', serviceId: '5', date: '2025-12-25', time: '14:00', status: 'scheduled', totalPrice: 80 },
    { id: '7', clientId: '2', barberId: '3', serviceId: '6', date: '2025-12-25', time: '14:30', status: 'confirmed', totalPrice: 40 },
    { id: '8', clientId: '3', barberId: '2', serviceId: '1', date: '2025-12-25', time: '15:00', status: 'scheduled', totalPrice: 45 },
  ],
  financialRecords: [
    { id: '1', type: 'income', category: 'service', amount: 45, description: 'Corte Masculino - João Silva', date: '2025-12-25' },
    { id: '2', type: 'income', category: 'service', amount: 65, description: 'Corte + Barba - Pedro Santos', date: '2025-12-24' },
    { id: '3', type: 'expense', category: 'supplies', amount: 150, description: 'Produtos de limpeza', date: '2025-12-24' },
    { id: '4', type: 'income', category: 'service', amount: 55, description: 'Degradê - Carlos Oliveira', date: '2025-12-23' },
    { id: '5', type: 'expense', category: 'rent', amount: 2500, description: 'Aluguel mensal', date: '2025-12-01' },
    { id: '6', type: 'income', category: 'service', amount: 80, description: 'Pigmentação - Lucas Ferreira', date: '2025-12-22' },
    { id: '7', type: 'expense', category: 'utilities', amount: 350, description: 'Conta de luz', date: '2025-12-20' },
    { id: '8', type: 'income', category: 'service', amount: 40, description: 'Hidratação - André Costa', date: '2025-12-21' },
  ],
};

// ==================== UTILIDADES ====================
function formatCurrency(value) {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatDate(dateStr) {
  const date = new Date(dateStr + 'T00:00:00');
  const day = date.getDate().toString().padStart(2, '0');
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}

function formatDateFull(dateStr) {
  const date = new Date(dateStr + 'T00:00:00');
  const days = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
  const day = date.getDate().toString().padStart(2, '0');
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const year = date.getFullYear();
  return `${days[date.getDay()]}, ${day}/${month}/${year}`;
}

function getClientName(clientId) {
  const client = sampleData.clients.find(c => c.id === clientId);
  return client ? client.name : 'Cliente';
}

function getBarberName(barberId) {
  const barber = sampleData.barbers.find(b => b.id === barberId);
  return barber ? barber.name : 'Barbeiro';
}

function getServiceName(serviceId) {
  const service = sampleData.services.find(s => s.id === serviceId);
  return service ? service.name : 'Serviço';
}

function getStatusBadge(status) {
  const statusMap = {
    scheduled: { label: 'Agendado', class: 'badge-primary' },
    confirmed: { label: 'Confirmado', class: 'badge-success' },
    completed: { label: 'Concluído', class: 'badge-success' },
    cancelled: { label: 'Cancelado', class: 'badge-error' },
  };
  const s = statusMap[status] || { label: status, class: 'badge-primary' };
  return `<span class="badge ${s.class}">${s.label}</span>`;
}

// ==================== NAVEGAÇÃO ====================
function showPage(pageName) {
  // Hide all pages
  document.querySelectorAll('.page').forEach(page => {
    page.classList.add('hidden');
  });
  
  // Show selected page
  const page = document.getElementById(`page-${pageName}`);
  if (page) {
    page.classList.remove('hidden');
  }
  
  // Update nav items
  document.querySelectorAll('.nav-item').forEach(item => {
    item.classList.remove('active');
  });
  
  // Find and activate the clicked nav item
  const navItems = document.querySelectorAll('.nav-item');
  navItems.forEach(item => {
    if (item.textContent.trim().toLowerCase().includes(getNavText(pageName))) {
      item.classList.add('active');
    }
  });
  
  // Close sidebar on mobile
  closeSidebar();
  
  // Render page content
  renderPageContent(pageName);
}

function getNavText(pageName) {
  const map = {
    dashboard: 'início',
    agenda: 'agenda',
    clientes: 'clientes',
    equipe: 'equipe',
    servicos: 'serviços',
    financeiro: 'financeiro',
    relatorios: 'relatórios',
    configuracoes: 'configurações',
  };
  return map[pageName] || pageName;
}

function renderPageContent(pageName) {
  switch (pageName) {
    case 'dashboard':
      renderDashboard();
      break;
    case 'agenda':
      renderAgenda();
      break;
    case 'clientes':
      renderClientes();
      break;
    case 'equipe':
      renderEquipe();
      break;
    case 'servicos':
      renderServicos();
      break;
    case 'financeiro':
      renderFinanceiro();
      break;
  }
}

// ==================== SIDEBAR ====================
function toggleSidebar() {
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('overlay');
  sidebar.classList.toggle('open');
  overlay.classList.toggle('open');
}

function closeSidebar() {
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('overlay');
  sidebar.classList.remove('open');
  overlay.classList.remove('open');
}

// ==================== TEMA ====================
function toggleTheme() {
  const html = document.documentElement;
  const isDark = html.getAttribute('data-theme') === 'dark';
  html.setAttribute('data-theme', isDark ? 'light' : 'dark');
  localStorage.setItem('theme', isDark ? 'light' : 'dark');
  updateThemeIcon();
}

function updateThemeIcon() {
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  const icons = document.querySelectorAll('#themeIcon');
  icons.forEach(icon => {
    if (isDark) {
      icon.innerHTML = '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"/>';
    } else {
      icon.innerHTML = '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"/>';
    }
  });
}

// ==================== MODAIS ====================
function openModal(modalName) {
  const modal = document.getElementById(`modal-${modalName}`);
  if (modal) {
    modal.classList.add('open');
    populateModalSelects(modalName);
  }
}

function closeModal(modalName) {
  const modal = document.getElementById(`modal-${modalName}`);
  if (modal) {
    modal.classList.remove('open');
  }
}

function populateModalSelects(modalName) {
  if (modalName === 'newAppointment') {
    // Populate clients
    const clientSelect = document.getElementById('appointmentClient');
    clientSelect.innerHTML = '<option value="">Selecione um cliente</option>';
    sampleData.clients.forEach(client => {
      clientSelect.innerHTML += `<option value="${client.id}">${client.name}</option>`;
    });
    
    // Populate services
    const serviceSelect = document.getElementById('appointmentService');
    serviceSelect.innerHTML = '<option value="">Selecione um serviço</option>';
    sampleData.services.filter(s => s.isActive).forEach(service => {
      serviceSelect.innerHTML += `<option value="${service.id}">${service.name} - ${formatCurrency(service.price)}</option>`;
    });
    
    // Populate barbers
    const barberSelect = document.getElementById('appointmentBarber');
    barberSelect.innerHTML = '<option value="">Selecione um barbeiro</option>';
    sampleData.barbers.filter(b => b.isActive).forEach(barber => {
      barberSelect.innerHTML += `<option value="${barber.id}">${barber.name}</option>`;
    });
    
    // Set default date to today
    document.getElementById('appointmentDate').value = new Date().toISOString().split('T')[0];
  }
}

// ==================== RENDERIZAÇÃO ====================
function renderDashboard() {
  // Update current date
  document.getElementById('currentDate').textContent = formatDateFull(new Date().toISOString().split('T')[0]);
  
  // Calculate stats
  const today = new Date().toISOString().split('T')[0];
  const todayAppointments = sampleData.appointments.filter(a => a.date === today);
  const completedToday = todayAppointments.filter(a => a.status === 'completed');
  const todayRevenue = completedToday.reduce((sum, a) => sum + a.totalPrice, 0);
  
  // Calculate month stats
  const currentMonth = new Date().toISOString().slice(0, 7);
  const monthRecords = sampleData.financialRecords.filter(r => r.date.startsWith(currentMonth));
  const monthIncome = monthRecords.filter(r => r.type === 'income').reduce((sum, r) => sum + r.amount, 0);
  
  // Update stats
  document.getElementById('todayAppointments').textContent = todayAppointments.length;
  document.getElementById('todayRevenue').textContent = formatCurrency(todayRevenue + 1250); // Add sample revenue
  document.getElementById('monthRevenue').textContent = formatCurrency(monthIncome + 18000); // Add sample revenue
  
  // Render upcoming appointments
  const upcomingContainer = document.getElementById('upcomingAppointments');
  const upcoming = sampleData.appointments
    .filter(a => a.date === today && (a.status === 'scheduled' || a.status === 'confirmed'))
    .sort((a, b) => a.time.localeCompare(b.time))
    .slice(0, 5);
  
  if (upcoming.length === 0) {
    upcomingContainer.innerHTML = `
      <div class="text-center py-8">
        <svg class="w-12 h-12 mx-auto text-muted mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/>
        </svg>
        <p class="text-muted">Nenhum agendamento próximo</p>
        <button class="btn-primary mt-4" onclick="openModal('newAppointment')">Agendar agora</button>
      </div>
    `;
  } else {
    upcomingContainer.innerHTML = upcoming.map(appointment => `
      <div class="flex items-center justify-between p-4 bg-surface rounded-xl border border-border">
        <div class="flex-1">
          <p class="font-semibold text-foreground">${getClientName(appointment.clientId)}</p>
          <p class="text-sm text-muted">${getServiceName(appointment.serviceId)}</p>
          <p class="text-sm text-muted">com ${getBarberName(appointment.barberId)}</p>
        </div>
        <div class="text-right">
          <p class="font-medium text-foreground">${appointment.time}</p>
          ${getStatusBadge(appointment.status)}
        </div>
      </div>
    `).join('');
  }
}

function renderAgenda() {
  // Set default date filter to today
  const filterDate = document.getElementById('filterDate');
  if (!filterDate.value) {
    filterDate.value = new Date().toISOString().split('T')[0];
  }
  
  // Populate barber filter
  const filterBarber = document.getElementById('filterBarber');
  if (filterBarber.options.length <= 1) {
    sampleData.barbers.filter(b => b.isActive).forEach(barber => {
      filterBarber.innerHTML += `<option value="${barber.id}">${barber.name}</option>`;
    });
  }
  
  filterAppointments();
}

function filterAppointments() {
  const date = document.getElementById('filterDate').value;
  const barberId = document.getElementById('filterBarber').value;
  const status = document.getElementById('filterStatus').value;
  
  let filtered = sampleData.appointments;
  
  if (date) {
    filtered = filtered.filter(a => a.date === date);
  }
  if (barberId) {
    filtered = filtered.filter(a => a.barberId === barberId);
  }
  if (status) {
    filtered = filtered.filter(a => a.status === status);
  }
  
  filtered.sort((a, b) => a.time.localeCompare(b.time));
  
  const tbody = document.getElementById('appointmentsTable');
  if (filtered.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" class="text-center py-8 text-muted">Nenhum agendamento encontrado</td>
      </tr>
    `;
  } else {
    tbody.innerHTML = filtered.map(appointment => `
      <tr>
        <td class="font-medium">${appointment.time}</td>
        <td>${getClientName(appointment.clientId)}</td>
        <td>${getServiceName(appointment.serviceId)}</td>
        <td>${getBarberName(appointment.barberId)}</td>
        <td>${formatCurrency(appointment.totalPrice)}</td>
        <td>${getStatusBadge(appointment.status)}</td>
        <td>
          <div class="flex gap-2">
            <button class="p-2 hover:bg-surface rounded-lg" title="Editar">
              <svg class="w-4 h-4 text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/>
              </svg>
            </button>
            ${appointment.status !== 'completed' && appointment.status !== 'cancelled' ? `
              <button class="p-2 hover:bg-surface rounded-lg" title="Concluir" onclick="completeAppointment('${appointment.id}')">
                <svg class="w-4 h-4 text-success" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/>
                </svg>
              </button>
            ` : ''}
          </div>
        </td>
      </tr>
    `).join('');
  }
}

function renderClientes() {
  searchClients();
}

function searchClients() {
  const search = document.getElementById('searchClient').value.toLowerCase();
  
  let filtered = sampleData.clients;
  if (search) {
    filtered = filtered.filter(c => 
      c.name.toLowerCase().includes(search) || 
      c.phone.includes(search)
    );
  }
  
  const tbody = document.getElementById('clientsTable');
  tbody.innerHTML = filtered.map(client => `
    <tr>
      <td>
        <div class="flex items-center gap-3">
          <div class="avatar" style="background-color: rgba(10, 126, 164, 0.2); color: var(--primary);">
            ${client.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <p class="font-medium text-foreground">${client.name}</p>
            <p class="text-sm text-muted">${client.email || '-'}</p>
          </div>
        </div>
      </td>
      <td>${client.phone}</td>
      <td>${client.lastVisit ? formatDate(client.lastVisit) : '-'}</td>
      <td>${client.visits}</td>
      <td><span class="badge badge-primary">${client.points} pts</span></td>
      <td>
        <button class="p-2 hover:bg-surface rounded-lg" title="Ver detalhes">
          <svg class="w-4 h-4 text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/>
          </svg>
        </button>
      </td>
    </tr>
  `).join('');
}

function renderEquipe() {
  const grid = document.getElementById('barbersGrid');
  grid.innerHTML = sampleData.barbers.map(barber => `
    <div class="card">
      <div class="flex items-center gap-4 mb-4">
        <div class="avatar w-16 h-16 text-xl" style="background-color: rgba(10, 126, 164, 0.2); color: var(--primary);">
          ${barber.name.charAt(0).toUpperCase()}
        </div>
        <div>
          <h3 class="font-semibold text-foreground text-lg">${barber.name}</h3>
          <p class="text-sm text-muted">${barber.phone}</p>
        </div>
      </div>
      <div class="flex justify-between items-center pt-4 border-t border-border">
        <div>
          <p class="text-sm text-muted">Comissão</p>
          <p class="font-semibold text-foreground">${barber.commissionRate}%</p>
        </div>
        <span class="badge ${barber.isActive ? 'badge-success' : 'badge-error'}">
          ${barber.isActive ? 'Ativo' : 'Inativo'}
        </span>
      </div>
    </div>
  `).join('');
}

function renderServicos() {
  const tbody = document.getElementById('servicesTable');
  tbody.innerHTML = sampleData.services.map(service => `
    <tr>
      <td class="font-medium text-foreground">${service.name}</td>
      <td>${formatCurrency(service.price)}</td>
      <td>${service.duration} min</td>
      <td>
        <span class="badge ${service.isActive ? 'badge-success' : 'badge-error'}">
          ${service.isActive ? 'Ativo' : 'Inativo'}
        </span>
      </td>
      <td>
        <button class="p-2 hover:bg-surface rounded-lg" title="Editar">
          <svg class="w-4 h-4 text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/>
          </svg>
        </button>
      </td>
    </tr>
  `).join('');
}

function renderFinanceiro() {
  // Calculate month stats
  const currentMonth = new Date().toISOString().slice(0, 7);
  const monthRecords = sampleData.financialRecords.filter(r => r.date.startsWith(currentMonth));
  const income = monthRecords.filter(r => r.type === 'income').reduce((sum, r) => sum + r.amount, 0) + 18000;
  const expenses = monthRecords.filter(r => r.type === 'expense').reduce((sum, r) => sum + r.amount, 0) + 5000;
  
  document.getElementById('monthIncome').textContent = formatCurrency(income);
  document.getElementById('monthExpenses').textContent = formatCurrency(expenses);
  document.getElementById('monthProfit').textContent = formatCurrency(income - expenses);
  
  // Render financial records
  const tbody = document.getElementById('financialTable');
  const sorted = [...sampleData.financialRecords].sort((a, b) => b.date.localeCompare(a.date));
  
  tbody.innerHTML = sorted.map(record => `
    <tr>
      <td>${formatDate(record.date)}</td>
      <td>${record.description}</td>
      <td class="capitalize">${record.category}</td>
      <td class="${record.type === 'income' ? 'text-success' : 'text-error'} font-medium">
        ${record.type === 'income' ? '+' : '-'} ${formatCurrency(record.amount)}
      </td>
      <td>
        <span class="badge ${record.type === 'income' ? 'badge-success' : 'badge-error'}">
          ${record.type === 'income' ? 'Receita' : 'Despesa'}
        </span>
      </td>
    </tr>
  `).join('');
}

// ==================== AÇÕES ====================
function saveAppointment(event) {
  event.preventDefault();
  
  const clientId = document.getElementById('appointmentClient').value;
  const serviceId = document.getElementById('appointmentService').value;
  const barberId = document.getElementById('appointmentBarber').value;
  const date = document.getElementById('appointmentDate').value;
  const time = document.getElementById('appointmentTime').value;
  
  const service = sampleData.services.find(s => s.id === serviceId);
  
  const newAppointment = {
    id: Date.now().toString(),
    clientId,
    barberId,
    serviceId,
    date,
    time,
    status: 'scheduled',
    totalPrice: service ? service.price : 0,
  };
  
  sampleData.appointments.push(newAppointment);
  
  closeModal('newAppointment');
  showPage('agenda');
  
  alert('Agendamento criado com sucesso!');
}

function saveClient(event) {
  event.preventDefault();
  
  const newClient = {
    id: Date.now().toString(),
    name: document.getElementById('clientName').value,
    phone: document.getElementById('clientPhone').value,
    email: document.getElementById('clientEmail').value,
    birthDate: document.getElementById('clientBirthdate').value,
    visits: 0,
    points: 0,
    lastVisit: null,
  };
  
  sampleData.clients.push(newClient);
  
  closeModal('newClient');
  showPage('clientes');
  
  alert('Cliente cadastrado com sucesso!');
}

function completeAppointment(appointmentId) {
  const appointment = sampleData.appointments.find(a => a.id === appointmentId);
  if (appointment) {
    appointment.status = 'completed';
    filterAppointments();
    alert('Atendimento concluído!');
  }
}

// ==================== INICIALIZAÇÃO ====================
document.addEventListener('DOMContentLoaded', function() {
  // Load saved theme
  const savedTheme = localStorage.getItem('theme') || 'light';
  document.documentElement.setAttribute('data-theme', savedTheme);
  updateThemeIcon();
  
  // Render initial page
  renderDashboard();
});
