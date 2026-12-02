document.addEventListener('DOMContentLoaded', async () => {
  const apiRoot = '../../backend/modules';
  const loginUrl = '../../login.php';
  const params = new URLSearchParams(window.location.search);
  const category = params.get('kategori') || 'servis-ac';
  const requestedService = params.get('id_service') || '';
  const select = document.getElementById('layanan-terpilih');
  const form = document.getElementById('booking-form');
  const submitButton = form.querySelector('[type="submit"]');
  const dateInput = document.getElementById('tanggal');
  const addressInput = document.getElementById('alamat');

  function showError(field, message) {
    const error = field.nextElementSibling;
    if (error && error.classList.contains('error')) error.textContent = message;
    field.setAttribute('aria-invalid', message ? 'true' : 'false');
  }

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
    if (!response.ok) throw new Error(result.error || 'Permintaan tidak dapat diproses.');
    return result;
  }

  function formatPrice(value) {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0
    }).format(Number(value));
  }

  function categoryIcon(value) {
    const categoryName = String(value).toLowerCase();
    if (categoryName.includes('ac') || categoryName.includes('elektronik')) return '❄️';
    if (categoryName.includes('pipa') || categoryName.includes('plumb')) return '🔩';
    if (categoryName.includes('listrik') || categoryName.includes('kelistrikan')) return '⚡';
    return '🔨';
  }

  function displayService(service) {
    document.getElementById('layanan-icon').textContent = categoryIcon(service.kategori);
    document.getElementById('layanan-nama').textContent = service.nama_layanan;
    document.getElementById('layanan-kategori').textContent = service.kategori;
    document.getElementById('layanan-mitra').textContent = service.nama_mitra;
    document.getElementById('layanan-harga').textContent = formatPrice(service.harga);
    document.getElementById('layanan-deskripsi').textContent = service.deskripsi || '-';
    loadMitraProfile(service.id_mitra);
  }

  function escapeHtml(value) {
    return String(value ?? '-').replace(/[&<>"']/g, character => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;'
    }[character]));
  }

  async function loadMitraProfile(mitraId) {
    const container = document.getElementById('booking-mitra-profile');
    if (!mitraId) return;
    container.innerHTML = '<h3>Profil Tukang</h3><p class="empty-state">Memuat profil tukang...</p>';
    try {
      const result = await requestJson(`mitra/profile.php?id_mitra=${encodeURIComponent(mitraId)}`);
      const reviews = result.reviews || [];
      const reviewMarkup = reviews.length
        ? reviews.slice(0, 3).map(review => `<article class="booking-review"><strong>${escapeHtml(review.nama_pelanggan)}</strong><span class="review-stars">${'★'.repeat(Number(review.nilai))}</span><small>${escapeHtml(review.nama_layanan)}</small><p>${escapeHtml(review.komentar || 'Pelanggan tidak menambahkan komentar.')}</p></article>`).join('')
        : '<p class="empty-state">Belum ada komentar pelanggan.</p>';
      container.innerHTML = `<div class="booking-mitra-heading"><div><h3>Profil Tukang</h3><strong>${escapeHtml(result.mitra.nama)}</strong><p>${escapeHtml(result.profile.hari_kerja)} · ${escapeHtml(result.profile.jam_mulai)} - ${escapeHtml(result.profile.jam_selesai)}</p><a href="profile.html?id_mitra=${encodeURIComponent(mitraId)}">Lihat profil lengkap</a></div><div class="mitra-rating"><strong>${Number(result.rating.rata_rata).toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</strong><span>★</span><small>${result.rating.jumlah} rating</small></div></div><div class="booking-reviews"><h4>Komentar pelanggan</h4>${reviewMarkup}</div>`;
    } catch (error) {
      container.innerHTML = `<p class="error">${escapeHtml(error.message)}</p>`;
    }
  }

  function selectedService() {
    return services.find(service => String(service.id_service) === select.value);
  }

  let services = [];
  select.addEventListener('change', () => {
    const service = selectedService();
    if (service) displayService(service);
  });

  const today = new Date();
  dateInput.min = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0')
  ].join('-');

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
    const user = await requestJson('auth/current_user.php');
    if (user.user.role !== 'pelanggan') {
      window.location.assign(user.user.role === 'mitra' ? 'partner-dashboard.html' : loginUrl);
      return;
    }

    const query = new URLSearchParams({ kategori: category });
    const result = await requestJson(`services/list.php?${query.toString()}`);
    services = result.data;
    select.replaceChildren();

    if (services.length === 0) {
      const option = document.createElement('option');
      option.value = '';
      option.textContent = 'Belum ada layanan pada kategori ini';
      select.append(option);
      select.disabled = true;
      submitButton.disabled = true;
      document.getElementById('layanan-nama').textContent = 'Layanan belum tersedia';
      return;
    }

    services.forEach(service => {
      const option = document.createElement('option');
      option.value = String(service.id_service);
      option.textContent = `${service.nama_layanan} (Mitra: ${service.nama_mitra})`;
      select.append(option);
    });
    if (requestedService && services.some(service => String(service.id_service) === requestedService)) {
      select.value = requestedService;
    }
    displayService(selectedService());
  } catch (error) {
    if (error.message !== 'Silakan masuk terlebih dahulu.') {
      window.alert(error.message);
    }
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    const valid = [...form.querySelectorAll('[required]')].every(field => {
      const isValid = field.value.trim() !== '';
      showError(field, isValid ? '' : 'Bidang ini wajib diisi.');
      return isValid;
    });
    if (!valid) return;
    if (!selectedService()) {
      window.alert('Pilih layanan yang tersedia terlebih dahulu.');
      return;
    }

    submitButton.disabled = true;
    try {
      await requestJson('customer/create_order.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          layanan: select.value,
          tanggal: dateInput.value,
          alamat: addressInput.value.trim(),
          deskripsi: document.getElementById('deskripsi-masalah').value.trim()
        })
      });
      window.alert('Pesanan berhasil dibuat.');
      window.location.assign('dashboard.html#riwayat-pesanan');
    } catch (error) {
      window.alert(error.message);
      submitButton.disabled = false;
    }
  });
});
