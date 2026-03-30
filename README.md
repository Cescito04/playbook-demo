# PayBook Demo — Cas Pratique OWASP SAMM

Application web de démonstration pour illustrer l'application d'OWASP SAMM (Software Assurance Maturity Model) sur un projet logiciel réel.

**⚠️ ATTENTION : Cette application contient des vulnérabilités intentionnelles à des fins pédagogiques. Ne jamais déployer en production.**

---

## Démarrage rapide

```bash
# 1. Installer les dépendances
npm install

# 2. Lancer le serveur
npm start

# 3. Ouvrir dans le navigateur
# → http://localhost:3000

# Compte admin par défaut : admin / admin123
```

---

## Structure du projet

```
paybook-demo/
├── backend/
│   ├── server.js            ← Serveur Express principal
│   ├── database.js          ← Module SQLite (avec vulnérabilités)
│   ├── data/                ← Base de données SQLite (auto-créée)
│   ├── routes/
│   │   ├── auth.js          ← Authentification (login/register/logout)
│   │   ├── profile.js       ← Gestion du profil utilisateur
│   │   └── api.js           ← API REST et administration
│   └── middleware/
├── frontend/
│   ├── index.html           ← Page de connexion/inscription
│   ├── dashboard.html       ← Tableau de bord
│   ├── profile.html         ← Modification du profil
│   ├── admin.html           ← Administration (liste des users)
│   ├── css/style.css        ← Styles CSS
│   └── js/app.js            ← JavaScript partagé
├── .github/workflows/
│   └── devsecops.yml        ← Pipeline CI/CD sécurisé
├── docs/                    ← Documentation OWASP SAMM
├── Dockerfile
├── .gitignore
├── package.json
└── README.md
```

---

## Technologies utilisées

| Couche     | Technologie         |
|------------|---------------------|
| Frontend   | HTML / CSS / JS     |
| Backend    | Node.js + Express   |
| BDD        | SQLite (sql.js)         |
| CI/CD      | GitHub Actions      |
| Container  | Docker              |

---

## Vulnérabilités intentionnelles

Ce projet contient **15 vulnérabilités volontaires** réparties dans les catégories OWASP Top 10 :

### 1. Injection SQL (A03:2021)
**Fichier :** `backend/database.js` ligne ~58
```javascript
// ⚠️ Requête construite par concaténation
const query = `SELECT * FROM users WHERE username = '${username}'`;
```

### 2. Mots de passe en clair (A02:2021)
**Fichier :** `backend/database.js` ligne ~68
```javascript
// ⚠️ Pas de hachage bcrypt
stmt.run(username, email, password, fullName);
```

### 3. Secrets en dur dans le code (A02:2021)
**Fichier :** `backend/server.js` ligne ~38
```javascript
secret: 'paybook-super-secret-key-2024' // ⚠️ Devrait être en .env
```

### 4. IDOR (A01:2021)
**Fichier :** `backend/routes/profile.js` ligne ~32 et ~42
```javascript
// ⚠️ Un user peut voir/modifier le profil d'un autre via /profile/:id
```

### 5. Énumération d'utilisateurs (A07:2021)
**Fichier :** `backend/routes/auth.js` ligne ~68
```javascript
// ⚠️ Messages différents selon que le user existe ou non
```

### 6. Absence de rate limiting (A04:2021)
Aucune limite sur les tentatives de connexion → brute force possible.

### 7. Endpoint de debug exposé (A05:2021)
**Fichier :** `backend/routes/api.js` — `GET /api/debug`
Expose les variables d'environnement et les informations système.

### 8. CORS permissif (A05:2021)
```javascript
app.use(cors()); // ⚠️ Accepte toutes les origines
```

### 9. Cookies non sécurisés (A07:2021)
Session sans flags `secure`, `httpOnly`, `sameSite`.

### 10. Stack trace exposée (A05:2021)
Les erreurs retournent le stack trace complet au client.

### 11. Pas de validation des entrées (A03:2021)
Les champs email, téléphone, adresse ne sont pas validés.

### 12. Mot de passe dans les réponses API (A01:2021)
`GET /auth/me` et `GET /api/users` retournent le mot de passe.

### 13. Dépendances obsolètes (A06:2021)
`express@4.17.1` au lieu de la dernière version.

### 14. Docker en mode root (A05:2021)
Le Dockerfile n'utilise pas `USER node`.

### 15. Pas de headers de sécurité
Absence de Helmet (CSP, X-Frame-Options, etc.).

---

## Application d'OWASP SAMM

### Qu'est-ce qu'OWASP SAMM ?

OWASP SAMM est un modèle qui aide les organisations à évaluer et améliorer leurs pratiques de sécurité logicielle à travers 5 fonctions :

1. **Gouvernance** — Stratégie, politiques, formation
2. **Conception** — Threat modeling, exigences de sécurité
3. **Implémentation** — Développement sécurisé, gestion des dépendances
4. **Vérification** — Tests de sécurité (SAST, DAST, pentest)
5. **Opérations** — Gestion des incidents, monitoring

---

### FONCTION 1 : Gouvernance

#### Actions à réaliser :

**a) Définir une politique de sécurité**
```
Créer un document docs/SECURITY_POLICY.md contenant :
- Règles de codage sécurisé
- Processus de revue de code
- Gestion des vulnérabilités
- Rôles et responsabilités
```

**b) Former l'équipe**
```
- Formation OWASP Top 10 (4 heures)
- Atelier pratique de secure coding (2 heures)
- Nommer un Security Champion dans l'équipe
```

**c) Définir des métriques**
```
KPIs à suivre :
- Nombre de vulnérabilités critiques ouvertes
- Temps moyen de correction (MTTR)
- % de code couvert par les scans
- Nombre de dépendances vulnérables
```

---

### FONCTION 2 : Conception

#### Actions à réaliser :

**a) Threat Modeling avec STRIDE**

| Menace | Scénario PayBook | Contre-mesure |
|--------|------------------|---------------|
| **S**poofing | Vol de session utilisateur | JWT signé + expiration courte |
| **T**ampering | Modification du profil d'un autre user | Vérification IDOR |
| **R**epudiation | Utilisateur nie une action | Logs d'audit |
| **I**nfo Disclosure | Mots de passe en clair dans l'API | Hachage bcrypt + filtrage des champs |
| **D**oS | Brute force sur /auth/login | Rate limiting |
| **E**levation | User accède aux routes admin | Middleware RBAC strict |

**b) Identifier les actifs critiques**
```
1. Mots de passe des utilisateurs → Hachage bcrypt obligatoire
2. Secret de session → Variable d'environnement
3. Base de données → Chiffrement au repos
4. Endpoint /api/debug → Supprimer en production
```

---

### FONCTION 3 : Implémentation

#### Corrections concrètes à appliquer :

**a) Corriger l'injection SQL** (`database.js`)
```javascript
// ❌ AVANT (vulnérable)
const query = `SELECT * FROM users WHERE username = '${username}'`;
return db.prepare(query).get();

// ✅ APRÈS (sécurisé — requête paramétrée)
return db.prepare('SELECT * FROM users WHERE username = ?').get(username);
```

**b) Hacher les mots de passe**
```bash
npm install bcrypt
```
```javascript
// ❌ AVANT
stmt.run(username, email, password, fullName);

// ✅ APRÈS
const bcrypt = require('bcrypt');
const hash = await bcrypt.hash(password, 12);
stmt.run(username, email, hash, fullName);
```

**c) Sécuriser les sessions**
```bash
npm install helmet dotenv
```
```javascript
// ✅ server.js corrigé
require('dotenv').config();
const helmet = require('helmet');
app.use(helmet());

app.use(session({
  secret: process.env.SESSION_SECRET,  // Variable d'env
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: true,
    httpOnly: true,
    sameSite: 'strict',
    maxAge: 3600000  // 1 heure au lieu de 24h
  }
}));
```

**d) Corriger l'IDOR** (`routes/profile.js`)
```javascript
// ✅ Vérifier que l'utilisateur modifie SON profil
router.put('/:id', requireAuth, (req, res) => {
  const targetId = parseInt(req.params.id);
  if (targetId !== req.session.user.id) {
    return res.status(403).json({ error: 'Accès interdit' });
  }
  // ... suite du code
});
```

**e) Ajouter le rate limiting**
```bash
npm install express-rate-limit
```
```javascript
const rateLimit = require('express-rate-limit');
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,  // 15 minutes
  max: 5,                      // 5 tentatives max
  message: { error: 'Trop de tentatives. Réessayez dans 15 minutes.' }
});
router.post('/login', loginLimiter, (req, res) => { ... });
```

**f) Supprimer le debug endpoint**
```javascript
// ✅ Supprimer ou protéger en développement uniquement
if (process.env.NODE_ENV === 'development') {
  router.get('/debug', requireAdmin, (req, res) => { ... });
}
```

**g) Activer Dependabot**
```yaml
# .github/dependabot.yml
version: 2
updates:
  - package-ecosystem: "npm"
    directory: "/"
    schedule:
      interval: "weekly"
    open-pull-requests-limit: 10
```

---

### FONCTION 4 : Vérification

#### Outils de scan à intégrer :

**a) npm audit — Scan des dépendances**
```bash
npm audit
# Résultat attendu : plusieurs vulnérabilités dans express@4.17.1
npm audit fix
```

**b) Snyk — Scan approfondi**
```bash
npm install -g snyk
snyk auth
snyk test
# Résultat : liste détaillée des CVE avec remédiation
```

**c) OWASP ZAP — Scan dynamique**
```bash
# Lancer ZAP en mode daemon
docker run -t zaproxy/zap-stable zap-baseline.py \
  -t http://localhost:3000

# Résultat attendu :
# WARN: Cookie No HttpOnly Flag
# WARN: Missing Anti-clickjacking Header
# WARN: X-Content-Type-Options Header Missing
```

**d) GitLeaks — Détection de secrets**
```bash
docker run -v $(pwd):/repo zricethezav/gitleaks detect --source /repo

# Résultat attendu : détecte "paybook-super-secret-key-2024"
```

---

### FONCTION 5 : Opérations

#### Actions à mettre en place :

**a) Ajouter du logging structuré**
```bash
npm install winston
```
```javascript
const winston = require('winston');
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' }),
  ],
});
```

**b) Plan de réponse aux incidents**
```
1. Détection    → Alerte automatique (monitoring)
2. Triage       → Évaluer la sévérité (critique/haute/moyenne)
3. Confinement  → Isoler le composant affecté
4. Éradication  → Corriger la vulnérabilité
5. Récupération → Redéployer la version corrigée
6. Post-mortem  → Documenter et améliorer
```

**c) Sécuriser Docker**
```dockerfile
# ✅ Dockerfile corrigé
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production

FROM node:20-alpine
RUN addgroup -g 1001 appgroup && adduser -u 1001 -G appgroup -s /bin/sh -D appuser
WORKDIR /app
COPY --from=builder /app/node_modules ./node_modules
COPY . .
USER appuser
EXPOSE 3000
CMD ["node", "backend/server.js"]
```

---

## Pipeline CI/CD sécurisé

Le fichier `.github/workflows/devsecops.yml` implémente un pipeline en 5 étapes :

```
┌──────────┐   ┌────────────┐   ┌───────────┐   ┌──────────┐   ┌────────────┐
│  TESTS   │──→│  SECURITY  │──→│   BUILD   │──→│ STAGING  │──→│ PRODUCTION │
│ unitaire │   │ SAST + SCA │   │  Docker   │   │  + DAST  │   │ (approval) │
└──────────┘   └────────────┘   └───────────┘   └──────────┘   └────────────┘
    npm test      Snyk           docker build     OWASP ZAP     Déploiement
                  CodeQL         Trivy scan                     manuel
                  GitLeaks
```

---

## Commandes utiles

```bash
# Démarrer le projet
npm start

# Mode développement (auto-reload)
npm run dev

# Audit de sécurité
npm audit

# Scan avec Snyk
npx snyk test

# Scan avec GitLeaks (Docker)
docker run -v $(pwd):/repo zricethezav/gitleaks detect --source /repo

# Build Docker
docker build -t paybook-demo .
docker run -p 3000:3000 paybook-demo
```

---

## Créer le ZIP du projet

```bash
# Depuis le répertoire parent du projet
zip -r paybook-demo.zip paybook-demo/ \
  -x "paybook-demo/node_modules/*" \
  -x "paybook-demo/backend/data/*.db"
```

---

## Licence

MIT — Projet à usage pédagogique uniquement.
