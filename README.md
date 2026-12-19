# Projet final e-commerce

Plateforme e-commerce multi-vendeurs : un **dashboard** React pour les administrateurs et les vendeurs, et une **API** Express connectée à MongoDB.

## Structure

```
.
├── backend/      API REST — Express 5, MongoDB (Mongoose), JWT, Cloudinary
├── dashboard/    Interface admin & vendeur — React 18, Redux Toolkit, Tailwind
└── .github/      CI, modèles de PR et d'issues
```

## Prérequis

- [Node.js](https://nodejs.org/) 20 ou plus
- Un accès à la base MongoDB (demande l'URI à un membre de l'équipe)

## Installation

```bash
git clone https://github.com/1306BENIE/projet_final_ecommerce.git
cd projet_final_ecommerce

# Backend
cd backend
npm install
cp .env.example .env      # puis remplis les valeurs
cd ..

# Dashboard
cd dashboard
npm install
```

## Lancer le projet en local

Dans **deux terminaux** :

```bash
# Terminal 1 — API sur http://localhost:5000
cd backend
npm run dev
```

```bash
# Terminal 2 — Dashboard sur http://localhost:3000
cd dashboard
npm start
```

Le dashboard doit tourner sur le port **3000** : c'est la seule origine autorisée par le CORS du backend.

| Page | URL |
|---|---|
| Connexion admin | http://localhost:3000/admin/login |
| Connexion vendeur | http://localhost:3000/login |
| Inscription vendeur | http://localhost:3000/register |

## Scripts utiles

| Dossier | Commande | Rôle |
|---|---|---|
| `backend` | `npm run dev` | API avec rechargement automatique (nodemon) |
| `backend` | `npm start` | API sans rechargement |
| `backend` | `npm run check` | Vérifie la syntaxe de tous les fichiers JS |
| `backend` | `npm test` | Tests de sécurité de l'API (authentification, rôles, validation) |
| `backend` | `npm run reset:admin -- <email> <motDePasse>` | Réinitialise le mot de passe d'un admin |
| `dashboard` | `npm start` | Serveur de développement React |
| `dashboard` | `npm run lint` | Vérifie le code avec ESLint (0 avertissement toléré) |
| `dashboard` | `npm run build` | Build de production |

## Contribuer

Le projet suit un flux `feature/*` → `develop` → `main` avec Pull Requests obligatoires.
**Lis [CONTRIBUTING.md](CONTRIBUTING.md) avant ta première contribution.**
