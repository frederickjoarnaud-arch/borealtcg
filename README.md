# La Table Mythique

Boutique en ligne de cartes à collectionner à l'unité, expédiées du Québec.
*Cards from the North.*

## Structure

| Dossier | Contenu |
|---|---|
| `site/` | Le site public (HTML, CSS, JS), prêt à être hébergé sur Vercel |
| `site/data/inventory.json` | L'inventaire affiché sur le site |
| `site/img/` | Les images des cartes (tirées de Scryfall) |
| `tools/import-manabox.html` | Outil local pour vérifier et fusionner les exports CSV de ManaBox (à ouvrir dans Chrome) |
| `tools/build_inventory.py` | Met à jour `site/data/inventory.json` et les images à partir d'un CSV |
| `data/raw/` | Exports ManaBox d'origine (une boîte par fichier) |
| `data/inventory-state.json` | État de l'inventaire (quantités, boîte d'origine, prix manuels) |
| `supabase/schema.sql` | Base de données de la phase 2 (comptes, vendeurs, commandes) |
| `docs/ROADMAP.md` | Les étapes du projet |

## Ajouter une boîte

1. Scanner la boîte dans ManaBox, puis exporter en CSV.
2. Ouvrir `tools/import-manabox.html` dans Chrome, déposer le CSV, vérifier, télécharger le fichier final.
3. Mettre l'inventaire à jour :
   ```bash
   python3 tools/build_inventory.py chemin/vers/fichier.csv          # ajoute au stock
   python3 tools/build_inventory.py chemin/vers/fichier.csv --replace # remplace tout
   ```
4. Publier les changements sur GitHub : Vercel met le site à jour tout seul.

## Gestion en ligne

`/gestion` (mot de passe) : retirer ou remettre une carte, changer une quantité, fixer un prix. Effet sur le site en moins d'une minute, sans republier.
- Les changements sont des **écarts** ajoutés à `site/data/inventory.json`, gardés dans le stockage privé Vercel Blob `gestion-inventaire` (`stock.json`, lu par `api/stock.js`).
  Un ajout par CSV s'additionne donc correctement à une carte déjà retirée.
- Avant de modifier `inventory.json` à la main ou avec `--replace`, consulter `/api/stock` pour ne pas compter un retrait deux fois.
- Mot de passe oublié : générer un nouveau code, mettre son empreinte SHA-256 dans `INI` (`lib/acces.js`), publier, puis ouvrir `/gestion#activer=<code>`.

## Prix

Chaque matin vers 5 h 15 et après chaque ajout de cartes, `.github/workflows/prix-du-jour.yml` lance `tools/prix_du_jour.mjs` pour **toutes** les cartes (environ 40 minutes) :
- prix = médiane des boutiques suivies (jusqu'à 11); prix TCGplayer si la carte est en rupture partout; arrondi à x,24 / x,49 / x,74 / x,99;
- un prix manuel fixé dans `/gestion` n'est jamais remplacé;
- un saut de plus de 60 % sur une carte de 10 $ et plus attend d'être confirmé le lendemain;
- en cas de panne d'une source essentielle, rien n'est publié et les prix de la veille restent.

Résumé du jour : `data/rapport-prix.json`. Détail des grandes boutiques : `data/releve-prix.json`.
L'Imaginaire refuse la lecture automatique : son dernier prix relevé à la main sert pendant 30 jours.

## Hébergement (Vercel)

Vercel sert le dossier `site/` et les fonctions `api/` (voir `vercel.json`). Aucune clé secrète ne doit être mise dans ce dépôt.

---
Images et données de cartes : Scryfall. Magic: The Gathering est une marque de Wizards of the Coast; ce site n'y est pas affilié.
