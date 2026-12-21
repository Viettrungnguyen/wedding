/**
 * WEDDING INVITATION MAIN SCRIPT
 * Thu Lợi & Việt Trung - Mobile-First & Interactive Animations
 */

document.addEventListener('DOMContentLoaded', () => {
  // 1. Initialize Petals Canvas
  if (window.PetalCanvas) {
    new window.PetalCanvas('petals-canvas');
  }

  // 2. Setup Envelope Opening Experience
  initEnvelope();

  // 3. Setup Countdown Timer
  initCountdown();

  // 4. Setup Floating Action Controls & Mobile Nav
  initFloatingControls();

  // 5. Setup Photo Gallery Lightbox
  initGalleryLightbox();

  // 6. Setup RSVP Form
  initRsvp();

  // 7. Setup Banking & Gift Modal
  initGiftModal();

  // 8. Setup Scroll Animations
  initScrollAnimations();

  // 9. Setup Heart Burst Generator
  initHeartBurst();
});

/* ==========================================================================
   1. ENVELOPE OPENING ANIMATION (SILKY SMOOTH 60FPS)
   ========================================================================== */
function initEnvelope() {
  const overlay = document.getElementById('envelope-overlay');
  const envelope = document.getElementById('envelope');
  const openBtn = document.getElementById('open-envelope-btn');
  const waxSeal = document.getElementById('wax-seal');

  if (!overlay || !envelope) return;

  let isOpening = false;

  const triggerOpen = () => {
    if (isOpening) return;
    isOpening = true;

    // 1. Play music immediately inside the user gesture
    if (window.weddingAudio) {
      window.weddingAudio.play();
    }

    // 2. Trigger envelope 3D flap & letter animation (GPU accelerated)
    envelope.classList.add('is-opening');

    // 3. Smoothly fade out overlay after flap finishes
    setTimeout(() => {
      overlay.classList.add('opened');
      document.body.style.overflow = 'auto';
    }, 650);

    // 4. Trigger confetti after 3D animation finishes for zero frame drops
    setTimeout(() => {
      triggerConfetti();
    }, 850);
  };

  if (openBtn) openBtn.addEventListener('click', triggerOpen);
  if (waxSeal) waxSeal.addEventListener('click', triggerOpen);
  envelope.addEventListener('click', (e) => {
    if (!envelope.classList.contains('is-opening')) {
      triggerOpen();
    }
  });
}

/* ==========================================================================
   2. COUNTDOWN TIMER
   ========================================================================== */
function initCountdown() {
  const targetDate = new Date('2027-01-17T10:30:00+07:00').getTime();

  const daysEl = document.getElementById('cd-days');
  const hoursEl = document.getElementById('cd-hours');
  const minsEl = document.getElementById('cd-mins');
  const secsEl = document.getElementById('cd-secs');

  if (!daysEl) return;

  function update() {
    const now = new Date().getTime();
    const distance = targetDate - now;

    if (distance <= 0) {
      daysEl.textContent = '00';
      hoursEl.textContent = '00';
      minsEl.textContent = '00';
      secsEl.textContent = '00';
      return;
    }

    const days = Math.floor(distance / (1000 * 60 * 60 * 24));
    const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const mins = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
    const secs = Math.floor((distance % (1000 * 60)) / 1000);

    daysEl.textContent = String(days).padStart(2, '0');
    hoursEl.textContent = String(hours).padStart(2, '0');
    minsEl.textContent = String(mins).padStart(2, '0');
    secsEl.textContent = String(secs).padStart(2, '0');
  }

  update();
  setInterval(update, 1000);
}

/* ==========================================================================
   3. FLOATING CONTROLS & BOTTOM NAV
   ========================================================================== */
function initFloatingControls() {
  const musicBtns = document.querySelectorAll('.music-toggle-btn');
  musicBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (window.weddingAudio) {
        window.weddingAudio.toggle();
      }
    });
  });

  // Calendar Add button
  const addCalBtns = document.querySelectorAll('.btn-add-calendar');
  addCalBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      // Google Calendar Event Link
      const title = encodeURIComponent("Lễ Thành Hôn - Thu Lợi & Việt Trung");
      const details = encodeURIComponent("Hôn nhân là chuyện cả đời, yêu người vừa ý cưới người mình thương. Trân trọng kính mời!");
      const location = encodeURIComponent("Chùa Hòa Ngãi, FWXG+MVV, Hòa Ngãi, Liêm Hà, Ninh Bình, Vietnam");
      const dates = "20270117T033000Z/20270117T070000Z"; // 10:30–14:00 giờ Việt Nam
      const gcalUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${dates}&details=${details}&location=${location}`;
      window.open(gcalUrl, '_blank');
    });
  });

  // Share button
  const shareBtns = document.querySelectorAll('.btn-share-wedding');
  shareBtns.forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.preventDefault();
      const shareData = {
        title: 'Thiệp Cưới Thu Lợi & Việt Trung',
        text: 'Trân trọng kính mời bạn tới chung vui cùng gia đình chúng mình!',
        url: window.location.href
      };

      if (navigator.share) {
        try {
          await navigator.share(shareData);
        } catch(err) {
          copyToClipboard(window.location.href, 'Đã sao chép liên kết thiệp cưới!');
        }
      } else {
        copyToClipboard(window.location.href, 'Đã sao chép liên kết thiệp cưới!');
      }
    });
  });
}

/* ==========================================================================
   4. PHOTO GALLERY & LIGHTBOX
   ========================================================================== */
function initGalleryLightbox() {
  const galleryItems = document.querySelectorAll('.gallery-item');
  const modal = document.getElementById('lightbox-modal');
  const imgEl = document.getElementById('lightbox-img');
  const closeBtn = document.getElementById('lightbox-close');
  const prevBtn = document.getElementById('lightbox-prev');
  const nextBtn = document.getElementById('lightbox-next');

  if (!modal || !imgEl) return;

  const images = Array.from(galleryItems).map(item => {
    const img = item.querySelector('img');
    return img ? (img.getAttribute('data-full') || img.src) : '';
  }).filter(Boolean);

  let currentIndex = 0;

  function showImage(idx) {
    if (idx < 0) idx = images.length - 1;
    if (idx >= images.length) idx = 0;
    currentIndex = idx;
    imgEl.src = images[currentIndex];
    modal.classList.add('active');
  }

  galleryItems.forEach((item, index) => {
    item.addEventListener('click', () => {
      showImage(index);
    });
  });

  if (closeBtn) {
    closeBtn.addEventListener('click', () => {
      modal.classList.remove('active');
    });
  }

  modal.addEventListener('click', (e) => {
    if (e.target === modal) {
      modal.classList.remove('active');
    }
  });

  if (prevBtn) {
    prevBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      showImage(currentIndex - 1);
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      showImage(currentIndex + 1);
    });
  }

  // Touch Swipe for Mobile Lightbox
  let touchStartX = 0;
  let touchEndX = 0;

  modal.addEventListener('touchstart', (e) => {
    if (e.changedTouches && e.changedTouches[0]) {
      touchStartX = e.changedTouches[0].screenX;
    }
  }, { passive: true });

  modal.addEventListener('touchend', (e) => {
    if (e.changedTouches && e.changedTouches[0]) {
      touchEndX = e.changedTouches[0].screenX;
      handleSwipe();
    }
  }, { passive: true });

  function handleSwipe() {
    const diff = touchEndX - touchStartX;
    if (Math.abs(diff) > 40) {
      if (diff > 0) {
        showImage(currentIndex - 1); // Swipe Right -> Prev
      } else {
        showImage(currentIndex + 1); // Swipe Left -> Next
      }
    }
  }
}

/* ==========================================================================
   5. RSVP FORM
   ========================================================================== */
function initRsvp() {
  const rsvpForm = document.getElementById('rsvp-form');
  if (!rsvpForm) return;

  const button = rsvpForm.querySelector('button[type="submit"]');
  const buttonLabel = button.querySelector('span');
  const originalLabel = buttonLabel.textContent;
  const status = document.getElementById('rsvp-status');
  const eventInputs = [...rsvpForm.querySelectorAll('input[name="rsvp-event"]')];
  const guestSelect = document.getElementById('rsvp-guests');
  let sending = false;
  let lastPayload = '';
  let requestId = '';

  const setStatus = (message, state) => {
    status.textContent = message;
    status.dataset.state = state;
  };
  const attending = () => rsvpForm.querySelector('input[name="rsvp-attendance"]:checked').value === 'Có';
  const syncAttendance = () => {
    const disabled = !attending();
    eventInputs.forEach(input => { input.disabled = disabled; });
    guestSelect.disabled = disabled;
  };
  rsvpForm.querySelectorAll('input[name="rsvp-attendance"]').forEach(input => {
    input.addEventListener('change', syncAttendance);
  });
  syncAttendance();

  rsvpForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (sending) return;
    const name = document.getElementById('rsvp-name').value.trim();
    if (!name) {
      setStatus('Vui lòng nhập họ và tên của bạn.', 'error');
      document.getElementById('rsvp-name').focus();
      return;
    }
    const events = attending() ? eventInputs.filter(input => input.checked).map(input => input.value) : [];
    if (attending() && !events.length) {
      setStatus('Vui lòng chọn ít nhất một sự kiện bạn sẽ tham dự.', 'error');
      eventInputs[0].focus();
      return;
    }

    const payload = {
      name, phone: document.getElementById('rsvp-phone').value.trim(),
      side: rsvpForm.querySelector('input[name="rsvp-side"]:checked').value,
      attendance: attending() ? 'Có' : 'Không', events,
      guests: attending() ? guestSelect.value : '0',
      message: document.getElementById('rsvp-message').value.trim(),
      website: document.getElementById('rsvp-website').value,
    };
    const serialized = JSON.stringify(payload);
    // Retain the same ID when retrying an unchanged response after a network error.
    if (serialized !== lastPayload) {
      // getRandomValues also works when previewing over a local HTTP LAN address.
      const bytes = crypto.getRandomValues(new Uint8Array(16));
      bytes[6] = (bytes[6] & 0x0f) | 0x40;
      bytes[8] = (bytes[8] & 0x3f) | 0x80;
      const hex = [...bytes].map(byte => byte.toString(16).padStart(2, '0')).join('');
      requestId = [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');
      lastPayload = serialized;
    }
    sending = true;
    rsvpForm.setAttribute('aria-busy', 'true');
    const controls = [...rsvpForm.elements].map(control => [control, control.disabled]);
    controls.forEach(([control]) => { control.disabled = true; });
    buttonLabel.textContent = 'Đang gửi xác nhận…';
    setStatus('Đang gửi phản hồi của bạn…', 'pending');
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15_000);
    try {
      const response = await fetch(rsvpForm.action, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload, requestId }), signal: controller.signal,
      });
      let result;
      try { result = await response.json(); } catch { /* Static hosting may return an HTML error page. */ }
      if (!response.ok || result?.ok !== true) {
        throw new Error(result?.error || 'Chưa thể gửi phản hồi. Vui lòng thử lại sau ít phút.');
      }
      rsvpForm.reset();
      lastPayload = '';
      setStatus('💖 Cảm ơn ' + name + '! Phản hồi của bạn đã được gửi tới cô dâu và chú rể.', 'success');
      triggerConfetti();
    } catch (error) {
      setStatus(error.name === 'AbortError' || error instanceof TypeError
        ? 'Kết nối bị gián đoạn. Nội dung vẫn được giữ lại, bạn có thể bấm gửi lại.'
        : error.message, 'error');
    } finally {
      clearTimeout(timeout);
      controls.forEach(([control, disabled]) => { control.disabled = disabled; });
      syncAttendance();
      buttonLabel.textContent = originalLabel;
      rsvpForm.removeAttribute('aria-busy');
      sending = false;
    }
  });
}

/* ==========================================================================
   6. BANKING & GIFT MODAL
   ========================================================================== */
function initGiftModal() {
  const openBtns = document.querySelectorAll('.btn-open-gift-modal');
  const modal = document.getElementById('gift-modal');
  const closeBtn = document.getElementById('gift-modal-close');

  if (!modal) return;

  let opener;
  const close = () => {
    modal.classList.remove('active');
    opener?.focus();
  };

  openBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      opener = btn;
      modal.classList.add('active');
      closeBtn?.focus();
    });
  });

  closeBtn?.addEventListener('click', close);
  const qrPanels = modal.querySelectorAll('[data-gift-qr]');
  modal.querySelectorAll('input[name="gift-recipient"]').forEach(input => {
    input.addEventListener('change', () => {
      qrPanels.forEach(panel => { panel.hidden = panel.dataset.giftQr !== input.value; });
    });
  });

  modal.addEventListener('click', (e) => {
    if (e.target === modal) close();
  });
  modal.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close();
  });
}

/* ==========================================================================
   7. SCROLL ANIMATIONS (INTERSECTION OBSERVER)
   ========================================================================== */
function initScrollAnimations() {
  const reveals = document.querySelectorAll('.reveal-on-scroll');
  if (!reveals.length) return;

  const observer = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('active');
        obs.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.12,
    rootMargin: '0px 0px -40px 0px'
  });

  reveals.forEach(el => observer.observe(el));
}

/* ==========================================================================
   8. HEART BURST GENERATOR (MOBILE TOUCH & BUTTON)
   ========================================================================== */
let heartTotalCount = 999;

function initHeartBurst() {
  const heartBtns = document.querySelectorAll('.heart-burst-btn');
  const countEls = document.querySelectorAll('.heart-count');

  function burstHearts(x, y) {
    heartTotalCount++;
    countEls.forEach(el => el.textContent = heartTotalCount + '+');

    const count = 7;
    const colors = ['#f43f5e', '#e11d48', '#fb7185', '#d4af37', '#ec4899', '#f472b6'];

    for (let i = 0; i < count; i++) {
      const heart = document.createElement('div');
      heart.className = 'floating-heart';
      heart.innerHTML = ['❤️', '💖', '💕', '✨', '💐'][Math.floor(Math.random() * 5)];
      heart.style.left = `${x}px`;
      heart.style.top = `${y}px`;
      heart.style.fontSize = `${Math.random() * 14 + 16}px`;

      const endX = (Math.random() - 0.5) * 160;
      const rot = (Math.random() - 0.5) * 60;
      heart.style.setProperty('--end-x', `${endX}px`);
      heart.style.setProperty('--rot', `${rot}deg`);

      document.body.appendChild(heart);
      setTimeout(() => heart.remove(), 2200);
    }
  }

  heartBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      const rect = btn.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top;
      burstHearts(x, y);
    });
  });

  // Double tap anywhere on mobile screen spawns hearts!
  let lastTap = 0;
  window.addEventListener('touchend', (e) => {
    const currentTime = new Date().getTime();
    const tapLength = currentTime - lastTap;
    if (tapLength < 350 && tapLength > 0) {
      if (e.changedTouches && e.changedTouches[0]) {
        burstHearts(e.changedTouches[0].clientX, e.changedTouches[0].clientY);
      }
    }
    lastTap = currentTime;
  });
}

/* ==========================================================================
   UTILITY FUNCTIONS
   ========================================================================== */
function showToast(message) {
  let toast = document.getElementById('toast-notification');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'toast-notification';
    document.body.appendChild(toast);
  }
  toast.innerHTML = `<span>✨</span><span>${escapeHtml(message)}</span>`;
  toast.classList.add('show');
  setTimeout(() => {
    toast.classList.remove('show');
  }, 3200);
}

function copyToClipboard(text, successMsg) {
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(text).then(() => {
      showToast(successMsg || 'Đã sao chép vào bộ nhớ tạm');
    }).catch(() => fallbackCopy(text, successMsg));
  } else {
    fallbackCopy(text, successMsg);
  }
}

function fallbackCopy(text, successMsg) {
  const textArea = document.createElement('textarea');
  textArea.value = text;
  textArea.style.position = 'fixed';
  textArea.style.left = '-9999px';
  document.body.appendChild(textArea);
  textArea.focus();
  textArea.select();
  try {
    document.execCommand('copy');
    showToast(successMsg || 'Đã sao chép vào bộ nhớ tạm');
  } catch(err) {
    showToast('Không thể sao chép tự động');
  }
  document.body.removeChild(textArea);
}

function triggerConfetti() {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  if (typeof confetti === 'function') {
    confetti({
      particleCount: 50,
      spread: 70,
      origin: { y: 0.7 },
      colors: ['#D4AF37', '#F7E7A9', '#831843', '#E11D48', '#FFFFFF']
    });
  }
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
