// ============================================================================
// routes/auth.js — Routes d'authentification
// ============================================================================
// ⚠️ VULNÉRABILITÉS INTENTIONNELLES :
//   1. Pas de rate limiting sur /login (brute force possible)
//   2. Messages d'erreur révèlent si l'utilisateur existe ou non
//   3. Pas de validation de la force du mot de passe
//   4. Pas de protection CSRF
//   5. Pas de sanitization des entrées
// ============================================================================

const express = require('express');
const router = express.Router();
const db = require('../database');

// ── POST /auth/register — Inscription ─────────────────────────────────────

router.post('/register', (req, res) => {
  const { username, email, password, full_name } = req.body;

  // ⚠️ VULN: Validation minimale — pas de vérification de format email,
  //          pas de longueur minimum du mot de passe, pas de sanitization
  if (!username || !email || !password) {
    return res.status(400).json({
      error: 'Les champs username, email et password sont obligatoires'
    });
  }

  // ⚠️ VULN: Pas de vérification de la complexité du mot de passe
  // On accepte même "1" comme mot de passe

  const result = db.createUser(username, email, password, full_name);

  if (result.success) {
    // Logger l'inscription
    db.logSession(result.userId, 'register', req.ip);

    res.status(201).json({
      message: 'Compte créé avec succès',
      userId: result.userId
    });
  } else {
    res.status(409).json({ error: result.error });
  }
});

// ── POST /auth/login — Connexion ──────────────────────────────────────────

// ⚠️ VULN: Pas de rate limiting — un attaquant peut tester des milliers
//          de combinaisons par seconde (attaque par force brute)
router.post('/login', (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username et password requis' });
  }

  const user = db.authenticateUser(username, password);

  if (user) {
    // Stocker l'utilisateur en session
    req.session.user = {
      id: user.id,
      username: user.username,
      role: user.role,
      email: user.email
    };

    db.logSession(user.id, 'login', req.ip);

    res.json({
      message: 'Connexion réussie',
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
        full_name: user.full_name
      }
    });
  } else {
    // ⚠️ VULN: Le message révèle si c'est le username ou le password qui est faux
    //          Un attaquant peut ainsi énumérer les usernames valides
    const exists = db.findUserByUsername(username);
    if (!exists) {
      res.status(401).json({ error: 'Utilisateur non trouvé' });
    } else {
      res.status(401).json({ error: 'Mot de passe incorrect' });
    }
  }
});

// ── POST /auth/logout — Déconnexion ───────────────────────────────────────

router.post('/logout', (req, res) => {
  if (req.session.user) {
    db.logSession(req.session.user.id, 'logout', req.ip);
  }
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ error: 'Erreur lors de la déconnexion' });
    }
    res.json({ message: 'Déconnexion réussie' });
  });
});

// ── GET /auth/me — Utilisateur courant ────────────────────────────────────

router.get('/me', (req, res) => {
  if (!req.session.user) {
    return res.status(401).json({ error: 'Non authentifié' });
  }
  const user = db.getUserById(req.session.user.id);
  if (!user) {
    return res.status(404).json({ error: 'Utilisateur non trouvé' });
  }
  // ⚠️ VULN: Retourne le mot de passe dans la réponse
  res.json({ user });
});

module.exports = router;
