# ============================================================================
# Dockerfile — PayBook Demo
# ============================================================================
# ⚠️ VULNÉRABILITÉS INTENTIONNELLES :
#   1. Utilise une image "latest" au lieu d'un tag versionné
#   2. Exécute en tant que root
#   3. Pas de multi-stage build
# ============================================================================

FROM node:20

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

EXPOSE 3000

# ⚠️ VULN: Exécute en tant que root (devrait utiliser USER node)
CMD ["node", "backend/server.js"]
