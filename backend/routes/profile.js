// ============================================================================
// routes/profile.js — Routes de gestion du profil utilisateur
// ============================================================================
// ⚠️ VULNÉRABILITÉS INTENTIONNELLES :
//   1. IDOR — un utilisateur peut modifier le profil d'un autre
//   2. Pas de validation des données entrantes
//   3. Pas de sanitization (XSS possible via le champ full_name)
//   4. Changement de mot de passe sans vérification de l'ancien
// ============================================================================

const express = require('express');
const router = express.Router();
const db = require('../database');

// ── Middleware d'authentification basique ──────────────────────────────────

function requireAuth(req, res, next) {
  if (!req.session.user) {
    return res.status(401).json({ error: 'Authentification requise' });
  }
  next();
}

// ── GET /profile/:id — Voir un profil ─────────────────────────────────────

// ⚠️ VULN: IDOR — n'importe quel utilisateur authentifié peut voir
//          le profil de n'importe quel autre utilisateur
router.get('/:id', requireAuth, (req, res) => {
  const user = db.getUserById(parseInt(req.params.id));
  if (!user) {
    return res.status(404).json({ error: 'Utilisateur non trouvé' });
  }
  // ⚠️ VULN: Expose le mot de passe et toutes les données
  res.json({ user });
});

// ── PUT /profile/:id — Modifier un profil ─────────────────────────────────

// ⚠️ VULN: IDOR — un utilisateur peut modifier le profil d'un autre
//          Il n'y a aucune vérification que req.session.user.id === req.params.id
router.put('/:id', requireAuth, (req, res) => {
  const targetId = parseInt(req.params.id);
  const { full_name, email, phone, address } = req.body;

  // ⚠️ VULN: Pas de sanitization — XSS possible via full_name, address, etc.
  // ⚠️ VULN: Pas de validation du format email
  // ⚠️ VULN: Pas de validation du format téléphone

  const result = db.updateUserProfile(targetId, {
    full_name: full_name || '',
    email: email || '',
    phone: phone || '',
    address: address || ''
  });

  if (result.success) {
    db.logSession(req.session.user.id, `update_profile:${targetId}`, req.ip);
    res.json({ message: 'Profil mis à jour avec succès' });
  } else {
    res.status(500).json({ error: result.error });
  }
});

// ── PUT /profile/:id/password — Changer le mot de passe ───────────────────

// ⚠️ VULN: Pas de vérification de l'ancien mot de passe
// ⚠️ VULN: IDOR — un utilisateur peut changer le mot de passe d'un autre
router.put('/:id/password', requireAuth, (req, res) => {
  const targetId = parseInt(req.params.id);
  const { new_password } = req.body;

  if (!new_password) {
    return res.status(400).json({ error: 'Nouveau mot de passe requis' });
  }

  // ⚠️ VULN: Pas de vérification de complexité du mot de passe
  // ⚠️ VULN: Pas de vérification que c'est bien le propriétaire du compte

  const result = db.changePassword(targetId, new_password);

  if (result.success) {
    db.logSession(req.session.user.id, `change_password:${targetId}`, req.ip);
    res.json({ message: 'Mot de passe modifié avec succès' });
  } else {
    res.status(500).json({ error: result.error });
  }
});

module.exports = router;
