/**
 * TukangKu - Client-side Form Validation & Accessibility Sync (validation.js)
 * Standar: Modern Web Guidance (Validate Input After Interaction & Accessible Error Announcement)
 */

const FormValidator = (() => {
  // Setup live region untuk screen reader announcer
  let announcer = null;
  let announceTimer = null;
  let announcedField = null;

  const initAnnouncer = () => {
    if (announcer) return;
    announcer = document.createElement('div');
    announcer.setAttribute('aria-live', 'polite');
    announcer.classList.add('visually-hidden');
    document.body.appendChild(announcer);
  };

  // Ekstrak teks bersih untuk dibaca screen reader
  const getSpokenText = (node) => {
    if (!node) return '';
    const copy = node.cloneNode(true);
    copy.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
    copy.querySelectorAll('[role="img"][aria-label]').forEach((n) => {
      n.replaceWith(`${n.getAttribute('aria-label')}: `);
    });
    return copy.textContent.replace(/\s+/g, ' ').trim();
  };

  // Hubungkan error ID ke atribut aria-describedby field input
  const linkError = (input, isErrorShown) => {
    const errorId = input.dataset.error;
    if (!errorId) return;

    const currentDescribedBy = (input.getAttribute('aria-describedby') || '')
      .split(/\s+/)
      .filter((id) => id && id !== errorId);

    if (isErrorShown) {
      currentDescribedBy.push(errorId);
    }

    if (currentDescribedBy.length > 0) {
      input.setAttribute('aria-describedby', currentDescribedBy.join(' '));
    } else {
      input.removeAttribute('aria-describedby');
    }
  };

  // Umumkan error pada screen reader tanpa memotong field yang sedang difokuskan
  const announceError = (input) => {
    initAnnouncer();
    const errorEl = document.getElementById(input.dataset.error);
    if (!errorEl) return;

    const labelText = input.labels?.[0] ? `${getSpokenText(input.labels[0])}: ` : '';
    clearTimeout(announceTimer);
    announcer.textContent = '';
    announcedField = input;

    announceTimer = setTimeout(() => {
      announcer.textContent = labelText + getSpokenText(errorEl);
    }, 400);
  };

  // Sinkronisasi status validitas dan ARIA
  const syncAriaAndFallback = (input, triggerAnnouncement = false) => {
    if (!input.matches?.('input, select, textarea')) return;

    const supportsUserInvalid = CSS.supports('selector(:user-invalid)');
    const isNativeInvalid = supportsUserInvalid && input.matches(':user-invalid');
    const isFormSubmitted = input.form?.classList.contains('was-validated');
    const isValueInvalid = !input.validity.valid;

    // Evaluasi apakah field dalam status error visual
    const shouldShowError = isNativeInvalid || (isFormSubmitted && isValueInvalid);

    // Update fallback class untuk browser tanpa native :user-invalid
    if (!supportsUserInvalid) {
      input.classList.toggle('user-invalid-fallback', shouldShowError);
      input.classList.toggle('user-valid-fallback', !isValueInvalid && input.value.trim() !== '');
    }

    if (shouldShowError) {
      input.setAttribute('aria-invalid', 'true');
      linkError(input, true);

      if (triggerAnnouncement) {
        announceError(input);
      }
    } else if (input.validity.valid) {
      input.setAttribute('aria-invalid', 'false');
      linkError(input, false);

      if (announcedField === input) {
        clearTimeout(announceTimer);
        announcer.textContent = '';
      }
    }
  };

  const bindEvents = (formElement) => {
    initAnnouncer();

    // Default semua input berstatus aria-invalid="false"
    formElement.querySelectorAll('input, select, textarea').forEach((el) => {
      if (!el.hasAttribute('aria-invalid')) {
        el.setAttribute('aria-invalid', 'false');
      }
    });

    // Validasi setelah pengguna selesai berinteraksi (blur)
    formElement.addEventListener(
      'blur',
      (e) => {
        syncAriaAndFallback(e.target, true);
      },
      true
    );

    // Hapus status error segera setelah input dikoreksi menjadi valid
    formElement.addEventListener('input', (e) => {
      syncAriaAndFallback(e.target, false);
    });

    // Handle event invalid dari browser
    formElement.addEventListener(
      'invalid',
      (e) => {
        syncAriaAndFallback(e.target, false);
      },
      true
    );

    // Reset form handler
    formElement.addEventListener(
      'reset',
      (e) => {
        formElement.classList.remove('was-validated');
        setTimeout(() => {
          formElement.querySelectorAll('input, select, textarea').forEach((el) => {
            el.classList.remove('user-invalid-fallback', 'user-valid-fallback');
            el.setAttribute('aria-invalid', 'false');
            linkError(el, false);
          });
        });
      },
      true
    );
  };

  return {
    init: bindEvents,
    sync: syncAriaAndFallback,
  };
})();
