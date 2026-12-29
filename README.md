# TP4 — Matrice d'adjacence et réseaux (Game of Thrones)

Visualisation interactive du réseau relationnel entre les personnages de la saga *Game of Thrones*, réalisée avec **D3.js v7** dans le cadre du cours **Visualisation interactive de données** (Master 2 Informatique — Université Claude Bernard Lyon 1, 2026–2027).

## Liens

- **Page hébergée (GitHub Pages)** : `https://aissameddine.github.io/TP4-Vis-Bouallouche-Boukhelkhal/`

## Fonctionnalités

- **Matrice d'adjacence symétrique** (107 × 107 cellules) générée à partir du graphe social (`got_social_graph.json`).
- **Encodage visuel par communautés** : les interactions intra-zone sont colorées selon la zone géographique des personnages ; les interactions inter-zones sont affichées en gris neutre.
- **Encodage de l'intensité** : l'opacité de chaque cellule varie proportionnellement au poids de l'interaction.
- **Réordonnancement dynamique et animé** selon 3 critères :
  - Ordre d'apparition chronologique (`appearances`)
  - Regroupement par zones géographiques (`zones`)
  - Degré d'influence (`influences`)
- **Interactivité au survol** : mise en évidence de la ligne et de la colonne, réticule de repérage et infobulle affichant les noms, le poids de l'interaction et les zones correspondantes.
- **Légendes et statistiques** globales du réseau (nombre de personnages, relations, densité, interaction maximale, influence maximale).

## Structure du projet

```text
tp4-got-matrix/
├── index.html              # Structure de la page et chargement de D3.js
├── style.css               # Mise en page, légendes, axes et infobulle
├── app.js                  # Logique de visualisation D3.js et transitions
├── README.md               # Documentation du projet
└── data/
    ├── got_social_graph.json   # Données du graphe
    └── matrixManagement.js     # Génération de la matrice et ordres prédéfinis 
```

## Lancer le projet en local

Comme la visualisation charge un fichier JSON via `d3.json()`, il faut la servir depuis un serveur HTTP local :

```bash
# Avec Python 3
python3 -m http.server 8000
