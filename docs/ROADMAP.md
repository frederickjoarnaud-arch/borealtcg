# Feuille de route — La Table Mythique

## Phase 1 — Fondations ✅ en cours
- [x] Dépôt GitHub `borealtcg`
- [x] Site statique (design La Table Mythique, version cellulaire, filtres, vitrine)
- [x] Inventaire de la boîte bleu-noir (130 cartes) et images
- [x] Outil d'import ManaBox + script de mise à jour de l'inventaire
- [ ] Compte Vercel relié au dépôt → site public en ligne
- [ ] Nom de domaine borealtcg.ca relié à Vercel

## Phase 2 — Boutique
- [ ] Compte Supabase, exécuter `supabase/schema.sql`
- [ ] Passage du site sur la base de données (inventaire en direct)
- [ ] Comptes clients (courriel ou Google)
- [ ] Panier → paiement Stripe Checkout → commande enregistrée
- [ ] Courriels de confirmation et d'expédition
- [ ] Section admin : ajouter, modifier les cartes, « Mettre à 0 » au lieu d'effacer (avec « Remettre » l'ancien stock); voir les commandes
- [ ] Prix mis à jour chaque nuit (TCGplayer via Scryfall)

## Phase 3 — Lancement public
- [ ] Politique de confidentialité (Loi 25) et responsable des renseignements personnels
- [ ] Conditions de vente : retours, délais, échelle des états
- [ ] Tarifs de livraison (Postes Canada)
- [ ] Taxes TPS/TVQ selon le seuil du petit fournisseur (à valider avec le comptable)
- [ ] Commandes tests réelles

## Phase 4 — Vendeurs
- [ ] Consignation (les cartes des clients vendues par La Table Mythique)
- [ ] Comptes vendeurs avec leur propre inventaire (règles RLS déjà prévues)
- [ ] Stripe Connect : commission et versements aux vendeurs
- [ ] Contrat vendeur et gestion des litiges
