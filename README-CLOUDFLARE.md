# Récif Littéral — Déploiement sur Cloudflare Pages / Workers

Ce projet est 100 % autonome (aucun serveur externe ni clé API requis) : l’ensemble du code, des styles, des illustrations SVG et des effets sonores Web Audio est inclus dans le pack.

## Option 1 — Déploiement direct en glisser-déposer (recommandé)
1. Télécharge le fichier **`recif-litteral-cloudflare.zip`** (contient déjà `index.html`, `_redirects`, `_headers`, `favicon.svg`, `og-reef.svg` et `assets/*`).
2. Ouvre le tableau de bord **Cloudflare → Workers & Pages → Créer → Pages → Importer des ressources (Upload assets)**.
3. Glisse-dépose directement `recif-litteral-cloudflare.zip` puis clique sur **Déployer**.

## Option 2 — Déploiement depuis les sources (GitHub ou Wrangler CLI)
1. Décompresse **`recif-litteral-source-complet.zip`**.
2. Installe les dépendances et compile :
   ```bash
   npm install
   npm run build
   ```
3. Déploie avec Wrangler (le fichier `wrangler.jsonc` est déjà configuré) :
   ```bash
   npx wrangler deploy
   ```
   Ou connecte le dossier à **Cloudflare Pages** avec :
   - Commande de build : `npm run build`
   - Dossier de sortie : `dist`
