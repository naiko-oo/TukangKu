document.addEventListener('DOMContentLoaded', async () => {
  const apiRoot = '../../backend/modules';
  const loginUrl = '../../login.php';
  const searchForm = document.getElementById('service-search-form');
  const searchInput = searchForm.querySelector('input[name="q"]');
  const searchSection = document.getElementById('search-results-section');
  const searchResults = document.getElementById('search-results');
  const historyBody = document.getElementById('order-history');
  const emptyHistory = document.getElementById('empty-riwayat');

  async function requestJson(path, options = {}) {
    const response = await fetch(`${apiRoot}/${path}`, {
      credentials: 'same-origin',
      ...options,
      headers: {
        Accept: 'application/json',
        ...(options.headers || {})
      }
    });

    if (response.status === 401) {
      window.location.assign(loginUrl);
      throw new Error('Silakan masuk terlebih dahulu.');
    }

    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.error || 'Permintaan tidak dapat diproses.');
    }
    return result;
  }

  function formatPrice(value) {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0
    }).format(Number(value));
  }

  function categoryIcon(category) {
    const value = String(category).toLowerCase();
    if (value.includes('ac') || value.includes('elektronik')) return '❄️';
    if (value.includes('pipa') || value.includes('plumb')) return '🔩';
    if (value.includes('listrik') || value.includes('kelistrikan')) return '⚡';
    return '🔨';
  }

  function makeServiceCard(service) {
    const card = document.createElement('a');
    const params = new URLSearchParams({
      kategori: service.kategori,
      id_service: service.id_service
    });
    card.className = 'kategori-card';
    card.href = `booking.html?${params.toString()}`;

    const icon = document.createElement('div');
    icon.className = 'kategori-img';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = categoryIcon(service.kategori);

    const name = document.createElement('span');
    name.textContent = service.nama_layanan;
    const provider = document.createElement('span');
    provider.textContent = service.nama_mitra;
    const price = document.createElement('span');
    price.textContent = formatPrice(service.harga);

    card.append(icon, name, provider, price);
    return card;
  }

  async function searchServices(query) {
    searchSection.hidden = false;
    searchResults.replaceChildren();
    const loading = document.createElement('p');
    loading.className = 'empty-state';
    loading.textContent = 'Memuat layanan...';
    searchResults.append(loading);

    try {
      const params = new URLSearchParams();
      if (query) params.set('q', query);
      const result = await requestJson(`services/list.php?${params.toString()}`);
      searchResults.replaceChildren();
      if (result.data.length === 0) {
        const empty = document.createElement('p');
        empty.className = 'empty-state';
        empty.textContent = 'Layanan tidak ditemukan.';
        searchResults.append(empty);
        return;
      }
      result.data.forEach(service => searchResults.append(makeServiceCard(service)));
    } catch (error) {
      searchResults.replaceChildren();
      const message = document.createElement('p');
      message.className = 'empty-state';
      message.setAttribute('role', 'alert');
      message.textContent = error.message;
      searchResults.append(message);
    }
  }

  function formatDate(value) {
    return new Date(`${value}T00:00:00`).toLocaleDateString('id-ID');
  }

  function statusBadge(status) {
    const badge = document.createElement('span');
    badge.className = 'badge';
    const labels = {
      pending: 'Menunggu',
      diterima: 'Diterima',
      selesai: 'Selesai',
      dibatalkan: 'Dibatalkan'
    };
    if (status === 'pending' || status === 'diterima') badge.classList.add('badge-pending');
    else if (status === 'selesai') badge.classList.add('badge-selesai');
    else badge.classList.add('badge-batal');
    badge.textContent = labels[status] || status;
    return badge;
  }

  async function loadHistory() {
    try {
      const result = await requestJson('customer/order_history.php');
      historyBody.replaceChildren();
      emptyHistory.hidden = result.data.length !== 0;

      result.data.forEach((order, index) => {
        const row = document.createElement('tr');
        const number = document.createElement('td');
        number.textContent = String(index + 1);
        const service = document.createElement('td');
        service.textContent = order.nama_layanan;
        const date = document.createElement('td');
        date.textContent = formatDate(order.tanggal_booking);
        const status = document.createElement('td');
        status.append(statusBadge(order.status));
        const action = document.createElement('td');

        if (order.status === 'pending') {
          const cancelButton = document.createElement('button');
          cancelButton.type = 'button';
          cancelButton.className = 'btn-batal';
          cancelButton.dataset.cancelOrder = String(order.id_order);
          cancelButton.textContent = 'Batalkan';
          action.append(cancelButton);
        } else {
          action.textContent = '-';
        }

        row.append(number, service, date, status, action);
        historyBody.append(row);
      });
    } catch (error) {
      emptyHistory.hidden = false;
      emptyHistory.textContent = error.message;
      emptyHistory.setAttribute('role', 'alert');
    }
  }

  searchForm.addEventListener('submit', event => {
    event.preventDefault();
    searchServices(searchInput.value.trim());
  });

  historyBody.addEventListener('click', async event => {
    const button = event.target.closest('[data-cancel-order]');
    if (!button || !window.confirm('Yakin ingin membatalkan pesanan ini?')) return;

    button.disabled = true;
    try {
      await requestJson('customer/cancel_order.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id_order: button.dataset.cancelOrder })
      });
      await loadHistory();
    } catch (error) {
      window.alert(error.message);
      button.disabled = false;
    }
  });

  const logoutLink = document.querySelector('.btn-logout');
  logoutLink.addEventListener('click', async event => {
    event.preventDefault();
    try {
      await requestJson('auth/logout.php', { method: 'POST' });
      window.location.assign(loginUrl);
    } catch (error) {
      window.alert(error.message);
    }
  });

  try {
    const result = await requestJson('auth/current_user.php');
    if (result.user.role === 'mitra') {
      window.location.replace('partner-dashboard.html');
      return;
    }
    if (result.user.role !== 'pelanggan') {
      window.alert('Dashboard untuk peran ini belum tersedia.');
      return;
    }
    await loadHistory();
  } catch (error) {
    if (error.message !== 'Silakan masuk terlebih dahulu.') {
      emptyHistory.hidden = false;
      emptyHistory.textContent = error.message;
    }
  }
});
