document.addEventListener('DOMContentLoaded', async () => {
  const apiRoot = '../../backend/modules';
  const loginUrl = '../../login.php';
  const searchForm = document.getElementById('service-search-form');
  const searchInput = searchForm.querySelector('input[name="q"]');
  const searchSection = document.getElementById('search-results-section');
  const searchResults = document.getElementById('search-results');
  const historyBody = document.getElementById('order-history');
  const emptyHistory = document.getElementById('empty-riwayat');
  const ratingModal = document.getElementById('rating-modal');
  const ratingForm = document.getElementById('rating-form');
  const ratingFeedback = document.getElementById('rating-feedback');
  const ratingServiceName = document.getElementById('rating-service-name');
  let pendingRating = null;
  const knownOrderStatuses = new Map();
  const promptedRatingOrderIds = new Set();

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
      diterima: 'Dalam pengerjaan',
      selesai: 'Selesai',
      dibatalkan: 'Dibatalkan'
    };
    if (status === 'pending' || status === 'diterima') badge.classList.add('badge-pending');
    else if (status === 'selesai') badge.classList.add('badge-selesai');
    else badge.classList.add('badge-batal');
    badge.textContent = labels[status] || status;
    return badge;
  }

  function escapeHtml(value) {
    return String(value ?? '-').replace(/[&<>\"']/g, character => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;'
    }[character]));
  }

  function addOrderDetails(row, order, columnCount) {
    const detailRow = document.createElement('tr');
    detailRow.className = 'order-detail-row';
    detailRow.hidden = true;
    const detailCell = document.createElement('td');
    detailCell.colSpan = columnCount;
    detailCell.innerHTML = `
      <div class="order-detail">
        <strong>Detail Pesanan</strong>
        <dl>
          <dt>Mitra</dt><dd>${escapeHtml(order.nama_mitra)}</dd>
          <dt>Kategori</dt><dd>${escapeHtml(order.kategori)}</dd>
          <dt>Harga</dt><dd>${formatPrice(order.harga)}</dd>
          <dt>Status</dt><dd>${escapeHtml(order.status)}</dd>
          <dt>Alamat</dt><dd>${escapeHtml(order.alamat_lokasi)}</dd>
          <dt>Catatan</dt><dd>${escapeHtml(order.catatan)}</dd>
        </dl>
        <section class="mitra-profile-preview" data-mitra-profile>
          <h3>Profil Tukang</h3>
          <p class="empty-state">Memuat profil tukang...</p>
        </section>
      </div>`;
    detailRow.append(detailCell);
    row.after(detailRow);
    return detailRow;
  }

  async function loadMitraProfile(detailRow, mitraId) {
    const container = detailRow.querySelector('[data-mitra-profile]');
    if (!container || !mitraId) return;
    try {
      const result = await requestJson(`mitra/profile.php?id_mitra=${encodeURIComponent(mitraId)}`);
      const reviews = result.reviews || [];
      const reviewMarkup = reviews.length
        ? reviews.map(review => `<article class="mitra-review"><strong>${escapeHtml(review.nama_pelanggan)}</strong><span class="review-stars">${'★'.repeat(Number(review.nilai))}</span><small>${escapeHtml(review.nama_layanan)}</small><p>${escapeHtml(review.komentar || 'Pelanggan tidak menambahkan komentar.')}</p></article>`).join('')
        : '<p class="empty-state">Belum ada komentar pelanggan.</p>';
      container.innerHTML = `<div class="mitra-profile-heading"><div><h3>Profil Tukang</h3><strong>${escapeHtml(result.mitra.nama)}</strong><p>${escapeHtml(result.profile.hari_kerja)} · ${escapeHtml(result.profile.jam_mulai)} - ${escapeHtml(result.profile.jam_selesai)}</p><a href="profile.html?id_mitra=${encodeURIComponent(mitraId)}">Lihat profil lengkap</a></div><div class="mitra-rating"><strong>${Number(result.rating.rata_rata).toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</strong><span>★</span><small>${result.rating.jumlah} rating</small></div></div><div class="mitra-reviews"><h4>Komentar pelanggan</h4>${reviewMarkup}</div>`;
    } catch (error) {
      container.innerHTML = `<p class="error">${escapeHtml(error.message)}</p>`;
    }
  }

  async function loadHistory({ detectNewCompletions = false } = {}) {
    try {
      const result = await requestJson('customer/order_history.php');
      historyBody.replaceChildren();
      emptyHistory.hidden = result.data.length !== 0;
      // Jika rating sudah tersimpan (misalnya dikirim dari tab lain), tutup
      // popup yang masih terbuka dan jangan tampilkan lagi untuk pesanan itu.
      if (pendingRating) {
        const updatedPendingOrder = result.data.find(order => String(order.id_order) === String(pendingRating.id_order));
        if (updatedPendingOrder && updatedPendingOrder.rating !== null) {
          promptedRatingOrderIds.add(String(updatedPendingOrder.id_order));
          closeRatingModal();
        }
      }
      let newlyCompletedOrder = null;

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

        const detailButton = document.createElement('button');
        detailButton.type = 'button';
        detailButton.className = 'btn-detail';
        detailButton.textContent = 'Detail';
        action.append(detailButton);

        if (order.status === 'pending') {
          const cancelButton = document.createElement('button');
          cancelButton.type = 'button';
          cancelButton.className = 'btn-batal';
          cancelButton.dataset.cancelOrder = String(order.id_order);
          cancelButton.textContent = 'Batalkan';
          action.append(cancelButton);
        } else if (order.status === 'selesai' && order.rating === null) {
          const ratingButton = document.createElement('button');
          ratingButton.type = 'button';
          ratingButton.className = 'btn-primary btn-rate-order';
          ratingButton.textContent = 'Beri rating';
          ratingButton.addEventListener('click', () => openRatingModal(order));
          action.append(ratingButton);
        } else {
          action.textContent = '-';
        }

        row.append(number, service, date, status, action);
        historyBody.append(row);

        const detailRow = addOrderDetails(row, order, 5);
        detailButton.addEventListener('click', () => {
          detailRow.hidden = !detailRow.hidden;
          detailButton.textContent = detailRow.hidden ? 'Detail' : 'Tutup';
          if (!detailRow.hidden && !detailRow.dataset.profileLoaded) {
            detailRow.dataset.profileLoaded = 'true';
            loadMitraProfile(detailRow, order.id_mitra);
          }
        });

        const previousStatus = knownOrderStatuses.get(String(order.id_order));
        const isUnratedCompletedOrder = order.status === 'selesai'
          && order.rating === null
          && !promptedRatingOrderIds.has(String(order.id_order));
        const isNewCompletion = detectNewCompletions
          && previousStatus
          && previousStatus !== 'selesai';
        if (isUnratedCompletedOrder && (!detectNewCompletions || isNewCompletion) && newlyCompletedOrder === null) {
          newlyCompletedOrder = order;
        }
        knownOrderStatuses.set(String(order.id_order), order.status);
      });
      if (newlyCompletedOrder) {
        promptedRatingOrderIds.add(String(newlyCompletedOrder.id_order));
        pendingRating = newlyCompletedOrder;
        openRatingModal(newlyCompletedOrder);
      }
    } catch (error) {
      emptyHistory.hidden = false;
      emptyHistory.textContent = error.message;
      emptyHistory.setAttribute('role', 'alert');
    }
  }

  function openRatingModal(order) {
    if (order.rating !== null) return;
    ratingForm.reset();
    ratingForm.elements.id_order.value = order.id_order;
    ratingServiceName.textContent = order.nama_layanan;
    ratingFeedback.textContent = '';
    ratingModal.hidden = false;
  }

  function closeRatingModal() {
    ratingModal.hidden = true;
    pendingRating = null;
    const submitButton = ratingForm.querySelector('button[type="submit"]');
    submitButton.disabled = false;
  }

  document.getElementById('rating-close').addEventListener('click', closeRatingModal);
  ratingModal.addEventListener('click', event => {
    if (event.target === ratingModal) closeRatingModal();
  });

  ratingForm.addEventListener('submit', async event => {
    event.preventDefault();
    if (!ratingForm.reportValidity()) return;
    const submitButton = ratingForm.querySelector('button[type="submit"]');
    submitButton.disabled = true;
    ratingFeedback.textContent = '';
    try {
      await requestJson('customer/rate_order.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id_order: ratingForm.elements.id_order.value,
          nilai: ratingForm.elements.nilai.value,
          komentar: ratingForm.elements.komentar.value.trim()
        })
      });
      promptedRatingOrderIds.add(String(ratingForm.elements.id_order.value));
      closeRatingModal();
      await loadHistory();
    } catch (error) {
      ratingFeedback.textContent = error.message;
      submitButton.disabled = false;
    }
  });

  ratingForm.querySelector('.rating-stars').addEventListener('change', event => {
    if (!event.target.matches('input[name="nilai"]')) return;
    const selected = Number(event.target.value);
    ratingForm.querySelectorAll('.rating-stars label').forEach((label, index) => {
      label.classList.toggle('is-selected', index < selected);
    });
  });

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
    window.setInterval(() => loadHistory({ detectNewCompletions: true }), 10000);
  } catch (error) {
    if (error.message !== 'Silakan masuk terlebih dahulu.') {
      emptyHistory.hidden = false;
      emptyHistory.textContent = error.message;
    }
  }
});
