/* ==========================================================================
   PERSONAL PORTFOLIO — Yulanda Anggraeni
   script.js — semua interaksi website
   --------------------------------------------------------------------------
   Daftar isi:
   01. Konfigurasi Supabase
   02. Helper umum
   03. Tema (dark / light mode)
   04. Navbar: scroll, menu mobile, navigasi aktif
   05. Animasi reveal saat digulir
   06. Typing animation (hero)
   07. Filter kategori proyek
   08. Modal (detail proyek & sertifikat)
   09. Formulir kontak + simpan ke Supabase
   10. Back to top & tahun footer
   ========================================================================== */

/* ==========================================================================
   01. KONFIGURASI SUPABASE
   --------------------------------------------------------------------------
   Ganti nilai di bawah dengan milik proyek Supabase Anda:
   Dashboard Supabase > Project Settings > API > Project URL & anon public key.
   Lalu jalankan file supabase_schema.sql di SQL Editor.
   ========================================================================== */
const SUPABASE_CONFIG = {
  url: "https://gexirwvmlpsobfxjshwj.supabase.co",
  anonKey: "sb_publishable_HmzKaRWP-82MhACjrsx5Tw_rmcpkusB",
};

/* Nama tabel tujuan penyimpanan pesan */
const MESSAGE_TABLE = "portfolio_messages";

/* Apakah konfigurasi Supabase sudah diisi dengan benar? */
function isSupabaseConfigured() {
  return (
    typeof SUPABASE_CONFIG.url === "string" &&
    SUPABASE_CONFIG.url.startsWith("https://") &&
    !SUPABASE_CONFIG.url.includes("ganti-dengan") &&
    typeof SUPABASE_CONFIG.anonKey === "string" &&
    SUPABASE_CONFIG.anonKey.length > 20
  );
}

/* Buat client Supabase bila library dan konfigurasi tersedia */
let supabaseClient = null;
function initSupabase() {
  if (!window.supabase || !isSupabaseConfigured()) return;
  try {
    supabaseClient = window.supabase.createClient(
      SUPABASE_CONFIG.url,
      SUPABASE_CONFIG.anonKey
    );
  } catch (error) {
    console.error("Gagal menginisialisasi Supabase:", error);
  }
}

/* ==========================================================================
   02. HELPER UMUM
   ========================================================================== */
const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));

/* Pengguna yang memilih "reduce motion" tidak akan dianimasikan */
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ==========================================================================
   Inisialisasi seluruh fitur setelah DOM siap
   ========================================================================== */
document.addEventListener("DOMContentLoaded", () => {
  initSupabase();
  initTheme();
  initNavbar();
  initActiveNav();
  initScrollReveal();
  initTyping();
  initProjectFilter();
  initProjectModal();
  initCertificateModal();
  initContactForm();
  initBackToTop();
  initFooterYear();
});

/* ==========================================================================
   03. TEMA (DARK / LIGHT MODE)
   ========================================================================== */
function initTheme() {
  const toggle = $("#theme-toggle");
  const icon = $("#theme-icon");
  if (!toggle || !icon) return;

  function applyTheme(theme) {
    const isDark = theme === "dark";
    document.documentElement.setAttribute("data-theme", isDark ? "dark" : "light");
    icon.className = isDark ? "fa-solid fa-sun" : "fa-solid fa-moon";
    toggle.setAttribute("aria-pressed", String(isDark));
    toggle.setAttribute(
      "aria-label",
      isDark ? "Ubah ke mode terang" : "Ubah ke mode gelap"
    );
  }

  applyTheme(document.documentElement.getAttribute("data-theme") || "light");

  toggle.addEventListener("click", () => {
    const next =
      document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    applyTheme(next);
    try {
      localStorage.setItem("portfolio-theme", next);
    } catch (error) {
      /* localStorage bisa diblokir di beberapa browser — abaikan dengan aman */
    }
  });
}

/* ==========================================================================
   04. NAVBAR: SCROLL, MENU MOBILE, NAVIGASI AKTIF
   ========================================================================== */
function initNavbar() {
  const header = $("#site-header");
  const menuToggle = $("#menu-toggle");
  const mobileMenu = $("#mobile-menu");

  /* Navbar berubah saat halaman digulir */
  if (header) {
    const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 20);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  /* Hamburger menu */
  if (!menuToggle || !mobileMenu) return;

  function setMenu(open) {
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute("aria-label", open ? "Tutup menu navigasi" : "Buka menu navigasi");
    mobileMenu.hidden = !open;
    mobileMenu.classList.toggle("is-open", open);
  }

  menuToggle.addEventListener("click", () => {
    setMenu(menuToggle.getAttribute("aria-expanded") !== "true");
  });

  /* Tutup menu setelah salah satu tautan diklik */
  $$(".mobile-link").forEach((link) => {
    link.addEventListener("click", () => setMenu(false));
  });

  /* Tutup menu jika ukuran layar diperbesar ke desktop */
  window.addEventListener("resize", () => {
    if (window.innerWidth > 900) setMenu(false);
  });
}

/* Menandai menu yang sesuai dengan section yang sedang dilihat */
function initActiveNav() {
  const sections = $$("main section[id]");
  const links = $$(".nav-link, .mobile-link");
  if (!sections.length || !links.length) return;

  function setActive(id) {
    links.forEach((link) => {
      const isActive = link.getAttribute("href") === `#${id}`;
      link.classList.toggle("is-active", isActive);
      if (isActive) {
        link.setAttribute("aria-current", "true");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  }

  const observer = new IntersectionObserver(
    (entries) => {
      /* Pilih section yang paling banyak terlihat di layar */
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (visible) setActive(visible.target.id);
    },
    { rootMargin: "-45% 0px -50% 0px", threshold: [0, 0.15, 0.5, 1] }
  );

  sections.forEach((section) => observer.observe(section));
}

/* ==========================================================================
   05. ANIMASI REVEAL SAAT DIGULIR
   ========================================================================== */
function initScrollReveal() {
  const items = $$("[data-reveal]");
  if (!items.length) return;

  /* Tanpa IntersectionObserver atau saat reduce motion: tampilkan semua */
  if (!("IntersectionObserver" in window) || prefersReducedMotion) {
    items.forEach((item) => item.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const delay = Number(entry.target.dataset.revealDelay || 0);
        entry.target.style.transitionDelay = `${delay}ms`;
        entry.target.classList.add("is-visible");
        obs.unobserve(entry.target);
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -60px 0px" }
  );

  items.forEach((item) => observer.observe(item));
}

/* ==========================================================================
   06. TYPING ANIMATION (HERO)
   ========================================================================== */
function initTyping() {
  const target = $(".typed");
  if (!target) return;

  const words = (target.dataset.words || "").split("|").filter(Boolean);
  if (!words.length) return;

  /* Jika pengguna memilih reduce motion, tampilkan kata pertama saja */
  if (prefersReducedMotion) {
    target.textContent = words[0];
    return;
  }

  const TYPE_SPEED = 85;
  const ERASE_SPEED = 45;
  const HOLD_TIME = 1400;

  let wordIndex = 0;
  let charIndex = 0;
  let erasing = false;

  target.textContent = "";

  function tick() {
    const word = words[wordIndex];

    if (!erasing) {
      charIndex += 1;
      target.textContent = word.slice(0, charIndex);

      if (charIndex === word.length) {
        erasing = true;
        setTimeout(tick, HOLD_TIME);
        return;
      }
      setTimeout(tick, TYPE_SPEED);
    } else {
      charIndex -= 1;
      target.textContent = word.slice(0, charIndex);

      if (charIndex === 0) {
        erasing = false;
        wordIndex = (wordIndex + 1) % words.length;
        setTimeout(tick, 260);
        return;
      }
      setTimeout(tick, ERASE_SPEED);
    }
  }

  setTimeout(tick, 600);
}

/* ==========================================================================
   07. FILTER KATEGORI PROYEK
   ========================================================================== */
function initProjectFilter() {
  const buttons = $$(".filter-btn");
  const cards = $$(".project-card");
  const emptyNote = $("#projects-empty");
  if (!buttons.length || !cards.length) return;

  function applyFilter(filter) {
    let shown = 0;

    cards.forEach((card) => {
      const match = filter === "all" || card.dataset.category === filter;
      card.classList.toggle("is-hidden", !match);
      if (match) {
        shown += 1;
        /* Animasi masuk ulang yang halus */
        card.classList.remove("is-visible");
        requestAnimationFrame(() => card.classList.add("is-visible"));
      }
    });

    if (emptyNote) emptyNote.hidden = shown > 0;
  }

  buttons.forEach((button) => {
    button.addEventListener("click", () => {
      buttons.forEach((btn) => btn.classList.remove("is-active"));
      button.classList.add("is-active");
      applyFilter(button.dataset.filter);
    });
  });
}

/* ==========================================================================
   08. MODAL
   ========================================================================== */
let lastFocusedElement = null;

function openModal(modal) {
  if (!modal) return;
  lastFocusedElement = document.activeElement;
  modal.hidden = false;
  document.body.classList.add("modal-open");
  const closeBtn = $(".modal-close", modal);
  if (closeBtn) closeBtn.focus();
}

function closeModal(modal) {
  if (!modal || modal.hidden) return;
  modal.hidden = true;
  document.body.classList.remove("modal-open");
  if (lastFocusedElement && typeof lastFocusedElement.focus === "function") {
    lastFocusedElement.focus();
  }
}

/* Menutup modal dengan tombol Escape atau klik backdrop */
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  $$(".modal").forEach((modal) => closeModal(modal));
});

document.addEventListener("click", (event) => {
  if (event.target.closest("[data-close-modal]")) {
    closeModal(event.target.closest(".modal"));
  }
});

/* --- Modal detail proyek ------------------------------------------------- */
function initProjectModal() {
  const modal = $("#project-modal");
  const body = $("#project-modal-body");
  const title = $("#project-modal-title");
  const category = $("#project-modal-cat");
  if (!modal || !body || !title || !category) return;

  $$(".js-project-detail").forEach((button) => {
    button.addEventListener("click", () => {
      const card = button.closest(".project-card");
      const detail = $(".project-detail", card);
      if (!card || !detail) return;

      title.textContent = $("h3", card).textContent.trim();
      category.textContent = $(".project-cat", card).textContent.trim();
      body.innerHTML = detail.innerHTML;

      openModal(modal);
    });
  });
}

/* --- Modal pratinjau sertifikat ----------------------------------------- */
function initCertificateModal() {
  const modal = $("#cert-modal");
  const title = $("#cert-modal-title");
  const meta = $("#cert-modal-meta");
  const image = $("#cert-modal-img");
  if (!modal || !title || !meta || !image) return;

  $$(".js-cert").forEach((card) => {
    const open = () => {
      const cardTitle = card.dataset.title || "";
      const issuer = card.dataset.issuer || "";
      const year = card.dataset.year || "";

      title.textContent = cardTitle;
      meta.textContent = [issuer, year].filter(Boolean).join(" · ");
      image.src = card.dataset.image || "";
      image.alt = `Pratinjau sertifikat: ${cardTitle}`;

      openModal(modal);
    };

    /* Klik tombol atau seluruh area kartu */
    const button = $(".js-cert-btn", card);
    if (button) button.addEventListener("click", open);
    card.addEventListener("click", (event) => {
      if (!event.target.closest(".js-cert-btn")) open();
    });
  });
}

/* ==========================================================================
   09. FORMULIR KONTAK + SIMPAN KE SUPABASE
   ========================================================================== */
function initContactForm() {
  const form = $("#contact-form");
  if (!form) return;

  const alertBox = $("#contact-alert");
  const alertText = $("#alert-text");
  const alertIcon = $("#alert-icon");
  const alertClose = $("#alert-close");
  const submitBtn = $("#submit-btn");
  const submitText = $("#submit-text");
  const messageInput = $("#message");
  const charCount = $("#char-count");

  /* --- Tampilkan notifikasi --- */
  function showAlert(type, message) {
    if (!alertBox || !alertText) return;
    alertBox.hidden = false;
    alertBox.classList.remove("alert--success", "alert--error");
    alertBox.classList.add(type === "success" ? "alert--success" : "alert--error");
    if (alertIcon) {
      alertIcon.className =
        type === "success"
          ? "fa-solid fa-circle-check alert-icon"
          : "fa-solid fa-circle-exclamation alert-icon";
    }
    alertText.textContent = message;
    alertBox.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "center" });
  }

  function hideAlert() {
    if (alertBox) alertBox.hidden = true;
  }

  if (alertClose) alertClose.addEventListener("click", hideAlert);

  /* --- Hitung karakter pesan --- */
  if (messageInput && charCount) {
    const updateCount = () => {
      charCount.textContent = `${messageInput.value.length} / ${messageInput.maxLength}`;
    };
    updateCount();
    messageInput.addEventListener("input", updateCount);
  }

  /* --- Validasi --- */
  const rules = {
    "full-name": {
      message: "Nama lengkap minimal 3 karakter.",
      test: (value) => value.trim().length >= 3,
    },
    email: {
      message: "Masukkan alamat email yang valid, contoh: nama@email.com",
      test: (value) => /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(value.trim()),
    },
    subject: {
      message: "Subjek minimal 3 karakter.",
      test: (value) => value.trim().length >= 3,
    },
    message: {
      message: "Pesan minimal 10 karakter.",
      test: (value) => value.trim().length >= 10,
    },
  };

  function validateField(field) {
    const rule = rules[field.id];
    if (!rule) return true;

    const group = field.closest(".form-group");
    const errorNote = $(`#error-${field.id}`);
    const isValid = rule.test(field.value);

    if (group) group.classList.toggle("has-error", !isValid);
    field.setAttribute("aria-invalid", String(!isValid));
    if (errorNote) errorNote.textContent = isValid ? "" : rule.message;

    return isValid;
  }

  function validateForm() {
    return Object.keys(rules)
      .map((id) => {
        const field = $(`#${id}`);
        if (!field) return true;
        return validateField(field);
      })
      .every(Boolean);
  }

  /* Validasi langsung saat pengguna mengetik atau meninggalkan kolom */
  Object.keys(rules).forEach((id) => {
    const field = $(`#${id}`);
    if (!field) return;
    field.addEventListener("blur", () => validateField(field));
    field.addEventListener("input", () => {
      const group = field.closest(".form-group");
      if (group && group.classList.contains("has-error")) validateField(field);
    });
  });

  /* --- Kirim data --- */
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    hideAlert();

    if (!validateForm()) {
      showAlert("error", "Beberapa kolom belum sesuai. Silakan periksa kembali data Anda.");
      const firstError = $(".form-group.has-error input, .form-group.has-error textarea");
      if (firstError) firstError.focus();
      return;
    }

    /* Pastikan tidak menampilkan notifikasi sukses bila pesan belum terkirim */
    if (!supabaseClient) {
      showAlert(
        "error",
        "Formulir belum terhubung ke database. Isi url dan anonKey pada SUPABASE_CONFIG di assets/js/script.js, lalu jalankan supabase_schema.sql di Supabase."
      );
      return;
    }

    const payload = {
      full_name: $("#full-name").value.trim(),
      email: $("#email").value.trim(),
      subject: $("#subject").value.trim(),
      message: messageInput.value.trim(),
    };

    const originalText = submitText ? submitText.textContent : "Send Message";
    if (submitBtn) submitBtn.disabled = true;
    if (submitText) submitText.textContent = "Mengirim...";

    try {
      const { error } = await supabaseClient.from(MESSAGE_TABLE).insert([payload]);
      if (error) throw error;

      showAlert("success", "Pesan Anda berhasil terkirim. Terima kasih sudah menghubungi saya!");
      form.reset();
      if (charCount) charCount.textContent = `0 / ${messageInput.maxLength}`;
      $$(".form-group").forEach((group) => group.classList.remove("has-error"));
      $$(".form-error").forEach((note) => (note.textContent = ""));
    } catch (error) {
      console.error("Gagal mengirim pesan:", error);
      showAlert(
        "error",
        `Pesan gagal dikirim: ${error.message || "terjadi kesalahan pada koneksi database."}`
      );
    } finally {
      if (submitBtn) submitBtn.disabled = false;
      if (submitText) submitText.textContent = originalText;
    }
  });
}

/* ==========================================================================
   10. BACK TO TOP & TAHUN FOOTER
   ========================================================================== */
function initBackToTop() {
  const button = $("#back-to-top");
  if (!button) return;

  const onScroll = () => button.classList.toggle("is-visible", window.scrollY > 420);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  button.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" });
  });
}

function initFooterYear() {
  const year = $("#year");
  if (year) year.textContent = String(new Date().getFullYear());
}
