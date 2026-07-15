/* ══════════════════════════════════════════════
   KidClass Vendor Portal – vendor.js
   Navigation, Profile, Documents, Validation
══════════════════════════════════════════════ */

'use strict';

// ─── State ────────────────────────────────────
const state = {
  currentPage: 'dashboard',
  profile: {
    bizName: 'StarStep Dance Academy',
    ownerName: 'Sarah Thompson',
    email: 'info@starstep.com',
    mobile: '(512) 555-0101',
    website: 'https://www.starstep.com',
    street: '123 Main St',
    city: 'Austin',
    state: 'TX',
    zip: '78701',
  },
  docs: {
    license: null,
    govid: null,
    reg: null,
    other: null,
    w9: null,
  }
};

// ─── Navigation ───────────────────────────────
function navigate(page) {
  // Deactivate all
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

  // Activate target
  const pageEl = document.getElementById(`page-${page}`);
  const navEl  = document.getElementById(`nav-${page}`);
  if (pageEl) pageEl.classList.add('active');
  if (navEl)  navEl.classList.add('active');

  // Update topbar title
  const titles = {
    dashboard: 'Dashboard',
    orders: 'Orders',
    products: 'Products / Classes',
    customers: 'Customers',
    analytics: 'Analytics',
    profile: 'Business Profile',
    settings: 'Settings',
  };
  document.getElementById('topbarTitle').textContent = titles[page] || page;
  state.currentPage = page;

  // Scroll to top
  document.querySelector('.page-area').scrollTop = 0;

  // Close sidebar on mobile
  closeSidebar();
}

// ─── Sidebar Toggle ───────────────────────────
function openSidebar() {
  document.getElementById('sidebar').classList.add('open');
  document.getElementById('sidebarOverlay').classList.add('show');
}
function closeSidebar() {
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sidebarOverlay').classList.remove('show');
}

// ─── Toast Notification ───────────────────────
let toastTimer = null;
function showToast(msg, type = 'success') {
  const toast   = document.getElementById('toast');
  const msgEl   = document.getElementById('toastMsg');
  const iconEl  = document.getElementById('toastIcon');

  const icons = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };
  iconEl.textContent = icons[type] || '✅';
  msgEl.textContent  = msg;

  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 3500);
}

// ─── Profile: Avatar Change ───────────────────
function handleAvatarChange(e) {
  const file = e.target.files[0];
  if (!file) return;
  if (!file.type.startsWith('image/')) {
    showToast('Please upload a valid image file.', 'error'); return;
  }
  const reader = new FileReader();
  reader.onload = (ev) => {
    const avatar = document.getElementById('profileAvatar');
    avatar.innerHTML = `<img src="${ev.target.result}" alt="Profile" />`;
  };
  reader.readAsDataURL(file);
  showToast('Profile photo updated!', 'success');
}

// ─── Profile: Validation ─────────────────────
const validators = {
  bizName:    v => v.trim().length >= 2 ? '' : 'Business name is required (min 2 chars).',
  ownerName:  v => v.trim().length >= 2 ? '' : 'Owner name is required.',
  emailAddr:  v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : 'Enter a valid email address.',
  mobileNum:  v => /^\(?\d{3}\)?[\s\-]?\d{3}[\s\-]?\d{4}$/.test(v.replace(/\s/g,'')) ? '' : 'Enter a valid US phone number.',
  websiteUrl: v => !v || /^https?:\/\/.+\..+/.test(v) ? '' : 'Enter a valid URL (e.g. https://yoursite.com).',
  streetAddr: v => v.trim().length >= 3 ? '' : 'Street address is required.',
};

function validateField(id) {
  const el  = document.getElementById(id);
  const err = document.getElementById(`err-${id}`);
  if (!el || !err) return true;
  const msg = validators[id] ? validators[id](el.value) : '';
  err.textContent = msg;
  el.classList.toggle('error', !!msg);
  return !msg;
}

function validateAll() {
  const fields = ['bizName', 'ownerName', 'emailAddr', 'mobileNum', 'websiteUrl', 'streetAddr'];
  return fields.map(validateField).every(Boolean);
}

// Attach real-time validation
document.addEventListener('DOMContentLoaded', () => {
  const fields = ['bizName', 'ownerName', 'emailAddr', 'mobileNum', 'websiteUrl', 'streetAddr'];
  fields.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('blur', () => validateField(id));
  });
});

// ─── Profile: Save ────────────────────────────
function saveProfile() {
  if (!validateAll()) {
    showToast('Please fix the validation errors before saving.', 'error');
    navigate('profile');
    return;
  }

  // Show loading spinner on both Save buttons
  ['saveBtnText', 'saveBtnText2'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = '<span class="spinner"></span> Saving…';
  });

  // Simulate async save (500ms)
  setTimeout(() => {
    ['saveBtnText', 'saveBtnText2'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.textContent = '💾 Save Changes';
    });
    showToast('Profile updated successfully!', 'success');
  }, 800);
}

// ─── Profile: Reset / Cancel ─────────────────
function resetProfile() {
  // Re-populate fields from original state
  const map = {
    bizName: state.profile.bizName,
    ownerName: state.profile.ownerName,
    emailAddr: state.profile.email,
    mobileNum: state.profile.mobile,
    websiteUrl: state.profile.website,
    streetAddr: state.profile.street,
    cityField: state.profile.city,
    zipField: state.profile.zip,
  };
  Object.entries(map).forEach(([id, val]) => {
    const el = document.getElementById(id);
    if (el) el.value = val;
  });
  // Clear errors
  document.querySelectorAll('.field-error').forEach(e => e.textContent = '');
  document.querySelectorAll('.form-input.error').forEach(e => e.classList.remove('error'));
  showToast('Changes discarded.', 'info');
}

// ─── Documents: Upload ────────────────────────
const DOC_MAX_MB = 5;
const DOC_ALLOWED = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];

function triggerUpload(docKey) {
  document.getElementById(`upload-${docKey}`)?.click();
}

function handleDocUpload(e, docKey) {
  const file = e.target.files[0];
  if (!file) return;

  // Validate type
  if (!DOC_ALLOWED.includes(file.type)) {
    showToast('Only PDF, JPG, and PNG files are allowed.', 'error');
    e.target.value = '';
    return;
  }

  // Validate size
  const maxBytes = DOC_MAX_MB * 1024 * 1024;
  if (docKey === 'w9') {
    const w9Max = 10 * 1024 * 1024;
    if (file.size > w9Max) {
      showToast('W-9 form must be under 10MB.', 'error');
      e.target.value = '';
      return;
    }
  } else if (file.size > maxBytes) {
    showToast('File must be under 5MB.', 'error');
    e.target.value = '';
    return;
  }

  // Store file
  state.docs[docKey] = file;

  if (docKey === 'w9') {
    handleW9Upload(file);
  } else {
    updateDocItem(docKey, file);
  }
}

function updateDocItem(docKey, file) {
  const metaEl   = document.getElementById(`doc-${docKey}-meta`);
  const statusEl = document.getElementById(`doc-${docKey}-status`);
  const itemEl   = document.getElementById(`doc-${docKey}`);

  const sizeMB = (file.size / 1024 / 1024).toFixed(2);
  if (metaEl)   metaEl.textContent = `✅ ${file.name} · ${sizeMB} MB`;
  if (statusEl) {
    statusEl.textContent = 'Under Review';
    statusEl.className = 'badge badge-info';
  }
  if (itemEl) itemEl.classList.add('uploaded');
  showToast(`${file.name} uploaded successfully!`, 'success');

  // Add replace/delete buttons
  const actionsEl = document.querySelector(`#doc-${docKey} .doc-actions`);
  if (actionsEl && !actionsEl.querySelector('.btn-delete')) {
    const delBtn = document.createElement('button');
    delBtn.className = 'btn-xs btn-delete';
    delBtn.textContent = '🗑 Remove';
    delBtn.style.background = 'rgba(255,82,82,0.1)';
    delBtn.style.borderColor = 'rgba(255,82,82,0.3)';
    delBtn.style.color = 'var(--danger)';
    delBtn.onclick = () => removeDoc(docKey);
    actionsEl.appendChild(delBtn);
  }
}

function removeDoc(docKey) {
  state.docs[docKey] = null;
  const metaEl   = document.getElementById(`doc-${docKey}-meta`);
  const statusEl = document.getElementById(`doc-${docKey}-status`);
  const itemEl   = document.getElementById(`doc-${docKey}`);

  if (metaEl)   metaEl.textContent = 'No file uploaded · PDF, JPG, PNG · Max 5MB';
  if (statusEl) { statusEl.textContent = 'Pending'; statusEl.className = 'badge badge-warning'; }
  if (itemEl)   itemEl.classList.remove('uploaded');

  const del = document.querySelector(`#doc-${docKey} .btn-delete`);
  if (del) del.remove();

  const inp = document.getElementById(`upload-${docKey}`);
  if (inp) inp.value = '';

  showToast('Document removed.', 'info');
}

// ─── W-9 Upload ───────────────────────────────
function handleW9Upload(file) {
  const fileNameEl = document.getElementById('w9FileName');
  const statusEl   = document.getElementById('w9VerStatus');
  const dropzone   = document.getElementById('w9Dropzone');

  const sizeMB = (file.size / 1024 / 1024).toFixed(2);
  if (fileNameEl) fileNameEl.textContent = `📄 ${file.name} · ${sizeMB} MB`;
  if (statusEl)   { statusEl.textContent = '🔍 Under Review'; statusEl.className = 'badge badge-info'; }
  if (dropzone)   dropzone.style.borderColor = 'var(--primary)';

  showToast('W-9 form submitted for review!', 'success');
}

// ─── Drag & Drop ─────────────────────────────
function handleDragOver(e) {
  e.preventDefault();
  e.currentTarget.classList.add('dragover');
}

function handleDrop(e, docKey) {
  e.preventDefault();
  e.currentTarget.classList.remove('dragover');
  const file = e.dataTransfer.files[0];
  if (!file) return;
  const fakeEvent = { target: { files: [file], value: '' } };
  handleDocUpload(fakeEvent, docKey);
}

// ─── Init ─────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  navigate('dashboard');
});
