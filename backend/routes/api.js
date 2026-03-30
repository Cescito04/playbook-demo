// ============================================================================
// routes/api.js — API REST (routes d'administration et données)
// ============================================================================
// ⚠️ VULNÉRABILITÉS INTENTIONNELLES :
//   1. Route admin sans vérification de rôle stricte
//   2. Endpoint de debug exposé en production
//   3. Pas de pagination (DoS possible)
//   4. Données sensibles dans les réponses API
// ============================================================================

const express = require('express');
const router = express.Router();
const db = require('../database');

// ── Middleware ─────────────────────────────────────────────────────────────

function requireAuth(req, res, next) {
  if (!req.session.user) {
    return res.status(401).json({ error: 'Authentification requise' });
  }
  next();
}

// ⚠️ VULN: Vérification admin insuffisante — basée uniquement sur la session
//          (la session pourrait être manipulée)
function requireAdmin(req, res, next) {
  if (!req.session.user || req.session.user.role !== 'admin') {
    return res.status(403).json({ error: 'Accès administrateur requis' });
  }
  next();
}

// ── GET /api/status — Statut du serveur ───────────────────────────────────

router.get('/status', (req, res) => {
  res.json({
    status: 'online',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// ── GET /api/users — Liste des utilisateurs (admin) ──────────────────────

// ⚠️ VULN: Retourne TOUS les utilisateurs avec leurs mots de passe
// ⚠️ VULN: Pas de pagination — si 100k users, le serveur peut crasher
router.get('/users', requireAdmin, (req, res) => {
  const users = db.getAllUsers();
  res.json({ users, total: users.length });
});

// ── DELETE /api/users/:id — Supprimer un utilisateur (admin) ──────────────

router.delete('/users/:id', requireAdmin, (req, res) => {
  const targetId = parseInt(req.params.id);

  // ⚠️ VULN: Un admin peut supprimer son propre compte et casser le système
  if (targetId === 1) {
    // Petite protection mais insuffisante (basée sur l'ID, pas le rôle)
    return res.status(403).json({ error: 'Impossible de supprimer le compte principal' });
  }

  db.deleteUser(targetId);
  db.logSession(req.session.user.id, `delete_user:${targetId}`, req.ip);
  res.json({ message: 'Utilisateur supprimé' });
});

// ── GET /api/debug — Endpoint de debug ────────────────────────────────────

// ⚠️ VULN CRITIQUE: Endpoint de debug accessible sans authentification
//                    Expose des informations sensibles sur le serveur
router.get('/debug', (req, res) => {
  res.json({
    environment: process.env,        // ⚠️ Expose les variables d'environnement
    nodeVersion: process.version,
    platform: process.platform,
    memoryUsage: process.memoryUsage(),
    cwd: process.cwd(),
    uptime: process.uptime(),
    sessions: req.sessionStore       // ⚠️ Expose le store de sessions
  });
});

// ── GET /api/search — Recherche d'utilisateurs ────────────────────────────

// ⚠️ VULN: Injection SQL via le paramètre de recherche
router.get('/search', requireAuth, (req, res) => {
  const { q } = req.query;
  if (!q) {
    return res.status(400).json({ error: 'Paramètre de recherche "q" requis' });
  }
  // ⚠️ VULN: Le paramètre est passé directement à findUserByUsername
  //          qui construit la requête par concaténation
  const user = db.findUserByUsername(q);
  if (user) {
    res.json({ results: [user] });
  } else {
    res.json({ results: [] });
  }
});

module.exports = router;
