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

## Prix

Prix affiché = la plus haute valeur entre la valeur ManaBox et le prix marché TCGplayer (via Scryfall, converti en CAD),
arrondi à x,24 / x,49 / x,74 / x,99. Un prix manuel remplace ce calcul.

## Hébergement (Vercel)

Le site est statique : Vercel sert le dossier `site/` tel quel (voir `vercel.json`). Aucune clé secrète ne doit être mise dans ce dépôt.

---
Images et données de cartes : Scryfall. Magic: The Gathering est une marque de Wizards of the Coast; ce site n'y est pas affilié.
