document.addEventListener('DOMContentLoaded', async () => {
  const apiRoot = '../../backend/modules';
  const loginUrl = '../../login.php';
  const form = document.getElementById('service-form');
  const servicesContainer = document.getElementById('partner-services');
  const ordersBody = document.getElementById('partner-orders');
  const serviceFeedback = document.getElementById('service-feedback');
  const emptyServices = document.getElementById('empty-services');
  const emptyOrders = document.getElementById('empty-orders');
  const cancelEditButton = document.getElementById('cancel-edit');
  const newOrdersStat = document.getElementById('stat-new-orders');
  const activeOrdersStat = document.getElementById('stat-active-orders');
  const servicesStat = document.getElementById('stat-services');
  let services = [];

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
          <dt>Pelanggan</dt><dd>${escapeHtml(order.nama_pelanggan)}</dd>
          <dt>Layanan</dt><dd>${escapeHtml(order.nama_layanan)}</dd>
          <dt>Kategori</dt><dd>${escapeHtml(order.kategori)}</dd>
          <dt>Harga</dt><dd>${formatPrice(order.harga)}</dd>
          <dt>Status</dt><dd>${escapeHtml(order.status)}</dd>
          <dt>Alamat</dt><dd>${escapeHtml(order.alamat_lokasi)}</dd>
          <dt>Catatan</dt><dd>${escapeHtml(order.catatan)}</dd>
        </dl>
      </div>`;
    detailRow.append(detailCell);
    row.after(detailRow);
    return detailRow;
  }

  function serviceCard(service) {
    const card = document.createElement('article');
    card.className = 'kategori-card';
    const icon = document.createElement('div');
    icon.className = 'kategori-img';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = '🔧';
    const name = document.createElement('span');
    name.textContent = service.nama_layanan;
    const category = document.createElement('span');
    category.textContent = service.kategori;
    const price = document.createElement('span');
    price.textContent = formatPrice(service.harga);
    const edit = document.createElement('button');
    edit.type = 'button';
    edit.className = 'btn-primary';
    edit.dataset.editService = String(service.id_service);
    edit.textContent = 'Edit';
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'btn-batal';
    remove.dataset.deleteService = String(service.id_service);
    remove.textContent = 'Hapus';
    card.append(icon, name, category, price, edit, remove);
    return card;
  }

  async function loadServices() {
    const result = await requestJson('mitra/services.php');
    services = result.data;
    servicesContainer.replaceChildren(...services.map(serviceCard));
    emptyServices.hidden = services.length !== 0;
    servicesStat.textContent = String(services.length);
  }

  async function loadOrders() {
    const result = await requestJson('mitra/orders.php');
    ordersBody.replaceChildren();
    emptyOrders.hidden = result.data.length !== 0;
    newOrdersStat.textContent = String(result.data.filter(order => order.status === 'pending').length);
    activeOrdersStat.textContent = String(result.data.filter(order => order.status === 'diterima').length);

    result.data.forEach((order, index) => {
      const row = document.createElement('tr');
      const number = document.createElement('td');
      number.textContent = String(index + 1);
      const service = document.createElement('td');
      service.textContent = `${order.nama_layanan} - ${order.nama_pelanggan}`;
      const date = document.createElement('td');
      date.textContent = formatDate(order.tanggal_booking);
      const address = document.createElement('td');
      address.textContent = order.alamat_lokasi;
      const status = document.createElement('td');
      status.append(statusBadge(order.status));
      const actions = document.createElement('td');

      const detailButton = document.createElement('button');
      detailButton.type = 'button';
      detailButton.className = 'btn-detail';
      detailButton.textContent = 'Detail';
      actions.append(detailButton);

      if (order.status === 'pending') {
        actions.append(
          orderAction(order.id_order, 'terima', 'Terima', 'btn-primary'),
          orderAction(order.id_order, 'tolak', 'Tolak', 'btn-batal')
        );
      } else if (order.status === 'diterima') {
        actions.append(orderAction(order.id_order, 'selesai', 'Selesaikan pekerjaan', 'btn-primary'));
      } else {
        actions.textContent = '-';
      }

      row.append(number, service, date, address, status, actions);
      ordersBody.append(row);

      const detailRow = addOrderDetails(row, order, 6);
      detailButton.addEventListener('click', () => {
        detailRow.hidden = !detailRow.hidden;
        detailButton.textContent = detailRow.hidden ? 'Detail' : 'Tutup';
      });
    });
  }

  function orderAction(id, action, label, className) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = className;
    button.dataset.orderId = String(id);
    button.dataset.orderAction = action;
    button.textContent = label;
    return button;
  }

  function resetServiceForm() {
    form.reset();
    form.elements.id_service.value = '';
    document.getElementById('service-form-title').textContent = 'Tambah Layanan';
    cancelEditButton.hidden = true;
    serviceFeedback.textContent = '';
  }

  async function refreshData() {
    await Promise.all([loadServices(), loadOrders()]);
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    serviceFeedback.textContent = '';
    if (!form.reportValidity()) return;

    const id = form.elements.id_service.value;
    const payload = {
      nama_layanan: form.elements.nama_layanan.value.trim(),
      kategori: form.elements.kategori.value.trim(),
      harga: form.elements.harga.value,
      deskripsi: form.elements.deskripsi.value.trim()
    };
    try {
      await requestJson('mitra/services.php', {
        method: id ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(id ? { ...payload, id_service: id } : payload)
      });
      resetServiceForm();
      await loadServices();
    } catch (error) {
      serviceFeedback.textContent = error.message;
    }
  });

  cancelEditButton.addEventListener('click', resetServiceForm);

  servicesContainer.addEventListener('click', async event => {
    const editButton = event.target.closest('[data-edit-service]');
    if (editButton) {
      const service = services.find(item => String(item.id_service) === editButton.dataset.editService);
      if (!service) return;
      form.elements.id_service.value = service.id_service;
      form.elements.nama_layanan.value = service.nama_layanan;
      form.elements.kategori.value = service.kategori;
      form.elements.harga.value = service.harga;
      form.elements.deskripsi.value = service.deskripsi || '';
      document.getElementById('service-form-title').textContent = 'Edit Layanan';
      cancelEditButton.hidden = false;
      form.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    const deleteButton = event.target.closest('[data-delete-service]');
    if (!deleteButton || !window.confirm('Hapus layanan ini?')) return;
    deleteButton.disabled = true;
    try {
      await requestJson('mitra/services.php', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id_service: deleteButton.dataset.deleteService })
      });
      await loadServices();
    } catch (error) {
      window.alert(error.message);
      deleteButton.disabled = false;
    }
  });

  ordersBody.addEventListener('click', async event => {
    const button = event.target.closest('[data-order-action]');
    if (!button) return;
    if (button.dataset.orderAction === 'selesai' && !window.confirm('Konfirmasi pekerjaan ini sudah selesai ditangani?')) return;
    button.disabled = true;
    try {
      await requestJson('mitra/orders.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id_order: button.dataset.orderId,
          aksi: button.dataset.orderAction
        })
      });
      await loadOrders();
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
    if (result.user.role !== 'mitra') {
      window.location.replace('dashboard.html');
      return;
    }
    document.getElementById('partner-account-name').textContent = result.user.nama;
    await refreshData();
  } catch (error) {
    if (error.message !== 'Silakan masuk terlebih dahulu.') {
      window.alert(error.message);
    }
  }
});
