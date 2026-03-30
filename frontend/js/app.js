// ============================================================================
// app.js — Fonctions JavaScript partagées (frontend)
// ============================================================================

// ── Vérification d'authentification ───────────────────────────────────────

async function checkAuth() {
  try {
    const res = await fetch('/auth/me');
    if (res.ok) {
      const data = await res.json();
      return data.user;
    }
    return null;
  } catch {
    return null;
  }
}

async function requireAuth() {
  const user = await checkAuth();
  if (!user) {
    window.location.href = '/index.html';
    return null;
  }
  return user;
}

// ── Déconnexion ───────────────────────────────────────────────────────────

async function handleLogout() {
  try {
    await fetch('/auth/logout', { method: 'POST' });
  } catch {
    // Ignorer les erreurs
  }
  window.location.href = '/index.html';
}

// ── Alertes ───────────────────────────────────────────────────────────────

function showAlert(message, type = 'error') {
  const box = document.getElementById('alertBox');
  if (!box) return;
  box.className = `alert alert-${type} show`;
  box.textContent = message;
  if (type === 'success') {
    setTimeout(() => hideAlert(), 4000);
  }
}

function hideAlert() {
  const box = document.getElementById('alertBox');
  if (box) {
    box.className = 'alert';
    box.textContent = '';
  }
}
