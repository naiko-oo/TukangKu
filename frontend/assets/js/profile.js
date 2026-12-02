document.addEventListener('DOMContentLoaded', async () => {
  const apiRoot = '../../backend/modules';
  const loginUrl = '../../login.php';
  const form = document.getElementById('profile-form');
  const partnerFields = document.getElementById('partner-fields');
  const ratingSection = document.getElementById('rating-section');
  const feedback = document.getElementById('profile-feedback');
  const reviewsList = document.getElementById('reviews-list');
  const emptyReviews = document.getElementById('empty-reviews');
  const publicMitraId = new URLSearchParams(window.location.search).get('id_mitra');

  async function requestJson(path, options = {}) {
    const response = await fetch(`${apiRoot}/${path}`, { credentials: 'same-origin', ...options, headers: { Accept: 'application/json', ...(options.headers || {}) } });
    if (response.status === 401) { window.location.assign(loginUrl); throw new Error('Silakan masuk terlebih dahulu.'); }
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Permintaan tidak dapat diproses.');
    return result;
  }

  function formatReviewDate(value) { return new Date(value.replace(' ', 'T')).toLocaleDateString('id-ID'); }

  function renderReviews(reviews) {
    reviewsList.replaceChildren(...reviews.map(review => {
      const item = document.createElement('article');
      item.className = 'review-item';
      const heading = document.createElement('div');
      heading.className = 'review-heading';
      heading.innerHTML = `<strong>${escapeHtml(review.nama_pelanggan)}</strong><span>${'★'.repeat(Number(review.nilai))} · ${formatReviewDate(review.created_at)}</span>`;
      const service = document.createElement('small');
      service.textContent = review.nama_layanan;
      const comment = document.createElement('p');
      comment.textContent = review.komentar || 'Pelanggan tidak menambahkan komentar.';
      item.append(heading, service, comment);
      return item;
    }));
    emptyReviews.hidden = reviews.length !== 0;
  }

  function escapeHtml(value) { return String(value ?? '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[character])); }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    feedback.textContent = '';
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    const payload = Object.fromEntries(new FormData(form).entries());
    try {
      const result = await requestJson('profile.php', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      feedback.className = 'success-message';
      feedback.textContent = result.message;
    } catch (error) {
      feedback.className = 'error';
      feedback.textContent = error.message;
    } finally { button.disabled = false; }
  });

  document.querySelector('.btn-logout').addEventListener('click', async event => {
    event.preventDefault();
    try { await requestJson('auth/logout.php', { method: 'POST' }); window.location.assign(loginUrl); } catch (error) { window.alert(error.message); }
  });

  try {
    if (publicMitraId) {
      const result = await requestJson(`mitra/profile.php?id_mitra=${encodeURIComponent(publicMitraId)}`);
      form.hidden = true;
      partnerFields.hidden = true;
      ratingSection.hidden = false;
      document.getElementById('profile-title').textContent = `Profil Tukang: ${result.mitra.nama}`;
      document.getElementById('profile-subtitle').textContent = 'Informasi layanan, rating, dan komentar pelanggan.';
      document.getElementById('dashboard-link').href = 'dashboard.html';
      document.getElementById('average-rating').textContent = Number(result.rating.rata_rata).toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
      document.getElementById('rating-count').textContent = `${result.rating.jumlah} rating pelanggan`;
      renderReviews(result.reviews);
      return;
    }

    const result = await requestJson('profile.php');
    form.elements.nama.value = result.user.nama;
    form.elements.email.value = result.user.email;
    if (result.user.role === 'mitra') {
      document.getElementById('profile-title').textContent = 'Profil Tukang';
      document.getElementById('profile-subtitle').textContent = 'Atur jam kerja dan lihat penilaian pelanggan.';
      document.getElementById('dashboard-link').href = 'partner-dashboard.html';
      partnerFields.hidden = false;
      ratingSection.hidden = false;
      form.elements.hari_kerja.value = result.profile.hari_kerja;
      form.elements.jam_mulai.value = result.profile.jam_mulai;
      form.elements.jam_selesai.value = result.profile.jam_selesai;
      document.getElementById('average-rating').textContent = Number(result.rating.rata_rata).toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
      document.getElementById('rating-count').textContent = `${result.rating.jumlah} rating pelanggan`;
      renderReviews(result.reviews);
    } else {
      document.getElementById('profile-title').textContent = 'Profil Pelanggan';
      document.getElementById('dashboard-link').href = 'dashboard.html';
    }
  } catch (error) { feedback.textContent = error.message; }
});
