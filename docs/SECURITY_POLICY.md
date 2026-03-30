# Politique de Sécurité — PayBook

## 1. Objectif
Ce document définit les règles de sécurité applicables au projet PayBook,
conformément à la fonction **Gouvernance** d'OWASP SAMM.

## 2. Règles de développement sécurisé

### 2.1 Gestion des entrées
- Toutes les entrées utilisateur DOIVENT être validées côté serveur
- Utiliser des requêtes paramétrées (jamais de concaténation SQL)
- Échapper les sorties HTML pour prévenir le XSS

### 2.2 Authentification
- Les mots de passe DOIVENT être hachés avec bcrypt (coût minimum : 12)
- Les sessions DOIVENT expirer après 1 heure d'inactivité
- Implémenter un rate limiting sur les endpoints de connexion

### 2.3 Gestion des secrets
- Aucun secret ne doit apparaître dans le code source
- Utiliser des variables d'environnement (.env) ou un gestionnaire de secrets
- Rotation des clés tous les 90 jours

### 2.4 Dépendances
- Exécuter `npm audit` avant chaque release
- Activer Dependabot pour les mises à jour automatiques
- Aucune dépendance avec une CVE critique ne doit être déployée

## 3. Processus de revue de code
- Chaque PR doit être relue par au moins 1 développeur
- Checklist sécurité obligatoire avant merge :
  - [ ] Pas d'injection SQL
  - [ ] Entrées validées
  - [ ] Pas de secrets dans le code
  - [ ] Contrôle d'accès vérifié (pas d'IDOR)
  - [ ] Erreurs gérées sans fuite d'information

## 4. Gestion des vulnérabilités
- **Critique** : correction sous 24 heures
- **Haute** : correction sous 7 jours
- **Moyenne** : correction sous 30 jours
- **Basse** : correction au prochain sprint

## 5. Gestion des incidents
1. Détection et alerte
2. Évaluation de la sévérité
3. Confinement de l'incident
4. Correction et déploiement
5. Post-mortem documenté

## 6. Contact sécurité
Signaler les vulnérabilités à : security@paybook.local
