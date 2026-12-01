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
