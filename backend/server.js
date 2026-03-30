// ============================================================================
// server.js — Serveur principal PayBook Demo
// ============================================================================
// ⚠️ VULNÉRABILITÉS INTENTIONNELLES (pour démonstration OWASP SAMM) :
//   1. Secret de session en dur dans le code source
//   2. CORS ouvert à toutes les origines
//   3. Pas de rate limiting
//   4. Pas de helmet (headers de sécurité)
//   5. Messages d'erreur trop détaillés
//   6. Pas de HTTPS
// ============================================================================

const express = require('express');
const session = require('express-session');
const bodyParser = require('body-parser');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');

const { initDatabase } = require('./database');
const authRoutes = require('./routes/auth');
const profileRoutes = require('./routes/profile');
const apiRoutes = require('./routes/api');

const app = express();
const PORT = process.env.PORT || 3000;

// ── Middleware ─────────────────────────────────────────────────────────────

// ⚠️ VULN: CORS ouvert à toutes les origines
app.use(cors());

// Logging des requêtes
app.use(morgan('dev'));

// Parser le body des requêtes
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// ⚠️ VULN: Secret de session en dur dans le code (devrait être en variable d'env)
// ⚠️ VULN: Cookie de session sans flags secure/httpOnly/sameSite
app.use(session({
  secret: 'paybook-super-secret-key-2024',
  resave: false,
  saveUninitialized: true,
  cookie: {
    maxAge: 24 * 60 * 60 * 1000, // 24 heures
    // ⚠️ VULN: Manque secure: true, httpOnly: true, sameSite: 'strict'
  }
}));

// Servir les fichiers statiques du frontend
app.use(express.static(path.join(__dirname, '..', 'frontend')));

// ── Routes ────────────────────────────────────────────────────────────────

app.use('/auth', authRoutes);
app.use('/profile', profileRoutes);
app.use('/api', apiRoutes);

// Route racine
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'frontend', 'index.html'));
});

// ── Gestion des erreurs ───────────────────────────────────────────────────

// ⚠️ VULN: Erreurs détaillées exposées au client (stack trace en production)
app.use((err, req, res, next) => {
  console.error('[ERREUR]', err.stack);
  res.status(500).json({
    error: 'Erreur interne du serveur',
    message: err.message,
    stack: err.stack  // ⚠️ Ne jamais exposer en production !
  });
});

// 404
app.use((req, res) => {
  res.status(404).json({ error: 'Route non trouvée: ' + req.originalUrl });
});

// ── Démarrage ─────────────────────────────────────────────────────────────

initDatabase().then(() => {
  app.listen(PORT, () => {
  console.log('');
  console.log('╔══════════════════════════════════════════════════╗');
  console.log('║         🏦  PayBook Demo — OWASP SAMM           ║');
  console.log('╠══════════════════════════════════════════════════╣');
  console.log(`║  Serveur démarré sur http://localhost:${PORT}       ║`);
  console.log('║  Frontend:  http://localhost:3000                ║');
  console.log('║  API:       http://localhost:3000/api            ║');
  console.log('╚══════════════════════════════════════════════════╝');
  console.log('');
  console.log('  Compte admin par défaut: admin / admin123');
  console.log('');
});
});

module.exports = app;
