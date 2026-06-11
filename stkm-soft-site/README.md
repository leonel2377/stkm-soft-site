# STKM_SOFT — Site vitrine

Site web statique pour STKM_SOFT (développement web & mobile).

## Pages

- `index.html` — Accueil (services, projets, contact)
- `actualites.html` — Actualités tech (flux automatique Google Actualités)

## Fonctionnalités

- Multilingue FR / EN / IT
- Formulaire de contact (Formspree)
- Actualités tech mises à jour automatiquement toutes les 20 minutes

## Déploiement Hostinger (automatique)

À chaque `git push` sur `main`, GitHub Actions envoie le contenu de `stkm-soft-site/` vers `public_html/` sur Hostinger.

### Configuration (une seule fois)

1. Hostinger **hPanel → Fichiers → Comptes FTP** : notez l’hôte, l’utilisateur et le mot de passe
2. GitHub **Settings → Secrets and variables → Actions → New repository secret** :
   - `FTP_SERVER` — ex. `ftp.votredomaine.com`
   - `FTP_USERNAME` — utilisateur FTP
   - `FTP_PASSWORD` — mot de passe FTP
3. Poussez sur `main` : l’onglet **Actions** du dépôt doit afficher un déploiement réussi

### Déploiement manuel (secours)

Uploader les fichiers de `stkm-soft-site/` dans `public_html/` via le gestionnaire de fichiers Hostinger.

## Dépôt GitHub

https://github.com/leonel2377/stkm-soft-site
