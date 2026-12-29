/* Version anglaise du site. Le site est écrit en français; quand le client choisit « English »,
   chaque texte affiché est remplacé par sa traduction ci-dessous. Un texte absent de la liste reste en français.
   Lien direct vers l'anglais : ajouter ?lang=en à l'adresse. */
(() => {
  const KEY = "bt_lang", p = new URLSearchParams(location.search).get("lang");
  let lang = "fr";
  try { lang = localStorage.getItem(KEY) || "fr"; } catch (e) {}
  if (p === "en" || p === "fr") { lang = p; try { localStorage.setItem(KEY, p); } catch (e) {} }
  window.LANG = lang === "en" ? "en" : "fr";
  window.L = (fr, en) => window.LANG === "en" ? en : fr;
  window.changerLangue = () => {
    const n = window.LANG === "en" ? "fr" : "en";
    try { localStorage.setItem(KEY, n); } catch (e) {}
    const u = new URL(location.href); u.searchParams.set("lang", n); location.replace(u.href.split("#")[0]);
  };
  if (window.LANG !== "en") return;
  document.documentElement.lang = "en";

  const D = {
    "Cartes à collectionner · Trading cards": "Trading cards · Cartes à collectionner",
    "Chercher une carte, une extension…": "Search a card or a set…",
    "Inventaire": "Inventory", "Gestion de l'inventaire": "Inventory management",
    "Vérifier ma liste de cartes": "Check my card list", "Vérifier ma liste": "Check my list", "📋 Vérifier ma liste": "📋 Check my list",
    "Ma liste": "My list", "📋 Ma liste": "📋 My list", "Panier": "Cart", "Ton panier": "Your cart",
    "Prends place à la table.": "Take a seat at the table.",
    "Cartes à collectionner à l'unité, tous jeux confondus : chaque carte est triée à la main, protégée et expédiée du Québec. Complète ton deck ou ta collection à un prix qui laisse de la place pour la suivante.": "Trading card singles from every game: each card is sorted by hand, protected and shipped from Quebec. Finish your deck or your collection at a price that leaves room for the next one.",
    "Expédié du Québec": "Shipped from Quebec", "Payé en $ CA, sans douane": "Priced in CAD, no customs within Canada", "Emballage rigide et protégé": "Rigid, protected packaging",
    "Explorer les cartes": "Browse the cards", "🆕 Arrivages récents": "🆕 New arrivals",
    "Emblème de La Table Mythique : cinq fragments de pierre en cercle": "La Table Mythique emblem: five stone fragments in a circle",
    "Invocation des cartes…": "Summoning the cards…", "Inventaire indisponible pour le moment.": "Inventory is unavailable right now.",
    "Comment commander": "How to order",
    "1. Remplis ton panier": "1. Fill your cart", "Ajoute tes cartes. Le stock affiché est réel : chaque carte est en main.": "Add your cards. The stock shown is real: every card is in hand.",
    "2. Envoie ta commande": "2. Send your order", "En quelques secondes, sans créer de compte. Tu reçois un numéro de commande.": "It takes a few seconds, with no account needed. You get an order number.",
    "3. Paie par Interac": "3. Pay by Interac", "On confirme la disponibilité (habituellement en moins de 24 h) et tu paies par virement Interac. Ta commande part ensuite.": "We confirm availability (usually within 24 hours) and you pay by Interac e-Transfer. Your order then ships.",
    "Quels sont les frais de livraison?": "How much is shipping?",
    "Comment l'état des cartes est-il évalué?": "How is card condition graded?",
    "Chaque carte est vérifiée à la main. NM = quasi neuve (aucun défaut visible à bout de bras), LP = légère usure sur les bords, MP = usure visible. L'état est indiqué sur chaque fiche.": "Every card is checked by hand. NM = near mint (no visible flaw at arm's length), LP = light edge wear, MP = visible wear. The condition is shown on every card page.",
    "Comment mes cartes sont-elles emballées?": "How are my cards packed?",
    "Pochette individuelle, toploader rigide pour les cartes de valeur, enveloppe protégée ou colis selon la commande.": "Individual sleeve, rigid toploader for valuable cards, protected envelope or parcel depending on the order.",
    "Et si une carte ne correspond pas à la description?": "What if a card doesn't match its description?",
    "Écris-nous dans les 7 jours suivant la réception : on règle la situation (échange ou remboursement de la carte).": "Write to us within 7 days of receiving it and we'll make it right (exchange or refund of the card).",
    "Je cherche une carte qui n'est pas sur le site": "I'm looking for a card that isn't on the site",
    "Utilise": "Use", "pour vérifier toute ta liste d'un coup, ou écris-nous : de nouvelles cartes arrivent chaque semaine.": "to check your whole list at once, or write to us: new cards arrive every week.",
    "Les taxes sont-elles incluses?": "Are taxes included?",
    "Les prix sont affichés en dollars canadiens. Les taxes applicables, s'il y a lieu, sont indiquées à la confirmation de la commande.": "Prices are in Canadian dollars. Applicable taxes, if any, are shown when the order is confirmed.",
    "© 2026 La Table Mythique. Tous droits réservés : le design, les textes, le logo et le code de ce site ne peuvent être copiés ou reproduits sans autorisation.": "© 2026 La Table Mythique. All rights reserved: the design, text, logo and code of this site may not be copied or reproduced without permission.",
    "Images et données de cartes via Scryfall. Magic: The Gathering est une marque de Wizards of the Coast; ce site n'y est pas affilié.": "Card images and data via Scryfall. Magic: The Gathering is a trademark of Wizards of the Coast; this site is not affiliated with them.",
    "Blanc": "White", "Bleu": "Blue", "Noir": "Black", "Rouge": "Red", "Vert": "Green", "Incolore": "Colourless",
    "Toutes raretés": "All rarities", "Commune": "Common", "Peu commune": "Uncommon", "Mythique": "Mythic",
    "Série": "Set", "Nom de la carte…": "Card name…", "Recherche par nom": "Search by name", "✨ Foil seulement": "✨ Foil only", "Type de carte": "Card type", "Prix": "Price", "Tous les types": "All types",
    "Tous les prix": "All prices", "Moins de 1 $": "Under $1", "1 à 5 $": "$1 to $5", "5 à 20 $": "$5 to $20", "20 à 100 $": "$20 to $100", "100 $ et plus": "$100 and up",
    "Prix ↓": "Price ↓", "Prix ↑": "Price ↑", "Plus récentes": "Newest", "Nom A→Z": "Name A→Z",
    "Aucune carte ne correspond… essaie un autre filtre 🧙": "No card matches… try another filter 🧙",
    "NOUVEAU": "NEW", "en dollars canadiens": "in Canadian dollars", "Épuisé": "Sold out", "Ajouter": "Add", "Ajouter au panier": "Add to cart",
    "État": "Condition", "Langue": "Language", "Finition": "Finish", "En stock": "In stock", "Régulière": "Regular",
    "Quasi neuve (NM)": "Near mint (NM)", "Légèrement jouée (LP)": "Lightly played (LP)", "Modérément jouée (MP)": "Moderately played (MP)", "Très jouée (HP)": "Heavily played (HP)", "Endommagée": "Damaged",
    "Anglais": "English", "Français": "French", "Japonais": "Japanese", "Allemand": "German", "Italien": "Italian", "Espagnol": "Spanish",
    "Prix en dollars canadiens, taxes en sus. Expédié du Québec dans un emballage rigide.": "Price in Canadian dollars, taxes extra. Shipped from Quebec in rigid packaging.",
    "🔗 Partager cette carte": "🔗 Share this card", "Lien copié ✨": "Link copied ✨", "Plus de stock!": "No more in stock!",
    "Ton panier est vide. Va chercher ta prochaine bombe! 💣": "Your cart is empty. Go find your next bomb! 💣",
    "Sous-total": "Subtotal", "Livraison": "Shipping", "Total avant taxes": "Total before tax", "Passer la commande": "Check out",
    "Ton nom": "Your name", "Ton courriel": "Your email", "Mode de livraison": "Delivery method", "Adresse de livraison": "Shipping address", "Note (facultatif)": "Note (optional)",
    "ex. disponibilités pour le ramassage": "e.g. when you can pick up", "Continuer": "Continue", "← Retour au panier": "← Back to cart",
    "Ramassage sur rendez-vous": "Pickup by appointment", "Gratuit": "Free",
    "Enveloppe protégée (Postes Canada, non suivie)": "Protected envelope (Canada Post, untracked)", "3 $, gratuite dès 50 $": "$3, free from $50",
    "Colis suivi (Postes Canada)": "Tracked parcel (Canada Post)", "15 $, gratuit dès 150 $": "$15, free from $150",
    "Dernière étape": "Last step", "Ta commande": "Your order", "est prête. Envoie-la-nous :": "is ready. Send it to us:",
    "📧 Envoyer par courriel": "📧 Send by email", "📋 Copier la commande": "📋 Copy the order", "Commande copiée ✨": "Order copied ✨",
    "Copie la commande et colle-la dans un message à La Table Mythique. On confirme la disponibilité, habituellement en moins de 24 h, puis on t'envoie les instructions de paiement par virement Interac.": "Copy the order and paste it in a message to La Table Mythique. We confirm availability, usually within 24 hours, then send you the Interac e-Transfer payment instructions.",
    "Pas d'application courriel? Copie la commande et colle-la dans un message. On confirme la disponibilité, habituellement en moins de 24 h, puis on t'envoie les instructions de paiement par virement Interac.": "No email app? Copy the order and paste it in a message. We confirm availability, usually within 24 hours, then send you the Interac e-Transfer payment instructions.",
    "J'ai envoyé ma commande — vider le panier": "I've sent my order — empty the cart", "Merci! On te répond très vite 🙏": "Thank you! We'll reply very soon 🙏",
    "Colle ta liste de deck ou de souhaits, téléverse un fichier, ou prends-la en photo : on te montre tout de suite les cartes qu'on a en stock.": "Paste your deck list or wish list, upload a file, or take a photo of it: we'll show you right away which cards we have in stock.",
    "📄 Fichier CSV / TXT": "📄 CSV / TXT file", "📷 Photo de la liste": "📷 Photo of the list",
    "Ta liste (une carte par ligne, ex. « 1 Sol Ring » ou « 4x Lightning Bolt (M10) »)": "Your list (one card per line, e.g. “1 Sol Ring” or “4x Lightning Bolt (M10)”)",
    "Édition exacte seulement (série et foil indiqués dans la liste)": "Exact printing only (set and foil given in the list)", "🔎 Vérifier ma liste": "🔎 Check my list",
    "📷 Lecture de la photo… (la première fois peut prendre quelques secondes)": "📷 Reading the photo… (the first time can take a few seconds)",
    "Aucun texte reconnu. Essaie une photo plus nette, bien éclairée et droite.": "No text recognized. Try a sharper, straight, well-lit photo.",
    "✅ Photo lue. Vérifie le texte ci-dessus (corrige les fautes au besoin) : les noms approximatifs sont quand même cherchés.": "✅ Photo read. Check the text above and fix any mistakes: approximate names are searched too.",
    "La lecture de photo n'a pas fonctionné sur cet appareil. Tu peux taper ou coller ta liste.": "Reading the photo didn't work on this device. You can type or paste your list.",
    "Ajoute au moins une carte à ta liste.": "Add at least one card to your list.", "L'inventaire charge encore, réessaie dans un instant.": "The inventory is still loading, try again in a moment.",
    "pour les cartes trouvées": "for the cards found", "Les versions les moins chères sont ajoutées en premier. Tu peux ensuite changer d'édition dans la grille.": "The cheapest versions are added first. You can then switch printings in the grid.",
    "Ajoutée au panier ✨": "Added to cart ✨"
  };
  const T = { "Terrains": "Lands", "Créatures": "Creatures", "Artefacts": "Artifacts", "Enchantements": "Enchantments", "Éphémères": "Instants", "Rituels": "Sorceries", "Planeswalkers": "Planeswalkers", "Batailles": "Battles", "Jetons": "Tokens" };
  const s = n => +String(n).replace(/\D/g, "") > 1 ? "s" : "", num = n => (+String(n).replace(/\D/g, "")).toLocaleString("en-CA");
  const X = [
    [/^([\d\s\u202f\u00a0,]+) cartes? en stock(?: · (\d+) nouveautés récentes)?$/, (m, a, b) => `${num(a)} cards in stock${b ? ` · ${b} new arrivals` : ""}`],
    [/^sur (\d+) cartes en stock$/, "of $1 cards in stock"],
    [/^(\d+) cartes?$/, (m, a) => `${num(a)} card${s(a)}`],
    [/^(-?\d+) en stock$/, "$1 in stock"],
    [/^Toutes les séries \((\d+)\)$/, "All sets ($1)"],
    [/^🆕 Nouveautés \((\d+)\)$/, "🆕 New ($1)"],
    [/^Voir plus de cartes \((\d+) autres\)$/, "Show more cards ($1 more)"],
    [/^(\S+ )(Terrains|Créatures|Artefacts|Enchantements|Éphémères|Rituels|Planeswalkers|Batailles|Jetons)( \(\d+\))$/, (m, a, b, c) => a + T[b] + c],
    [/^(.+) ajoutée ✨$/, "$1 added ✨"], [/^(\d+) cartes ajoutées ✨$/, "$1 cards added ✨"],
    [/^Livraison \((.+)\)$/, (m, a) => `Shipping (${{ "ramassage sur rendez-vous": "pickup by appointment", "enveloppe protégée": "protected envelope", "colis suivi": "tracked parcel" }[a] || a})`],
    [/^(.+) · pour les commandes de moins de (\d+) \$$/, (m, a, b) => `${D[a] || a} · for orders under $${b}`],
    [/^Ramassage sur rendez-vous : gratuit\. .*sans frais de douane\.$/, "Pickup by appointment: free. Protected envelope (Canada Post, untracked): $3, free from $50. Tracked parcel (Canada Post): $15, free from $150. Shipped from Quebec, paid in Canadian dollars, with no customs fees within Canada."],
    [/^📷 Lecture de la photo… (\d+) %$/, "📷 Reading the photo… $1%"],
    [/^✅ En stock \((\d+)\)$/, "✅ In stock ($1)"], [/^❌ Pas en stock \((\d+)\)$/, "❌ Not in stock ($1)"],
    [/^(\d+)\/(\d+) dispo(?: \((\d+) en stock\))? · dès (.+)$/, (m, a, b, c, d) => `${a}/${b} available${c ? ` (${c} in stock)` : ""} · from ${d}`],
    [/^≈ trouvé pour « (.+) »$/, "≈ found for “$1”"],
    [/^🛒 Tout ajouter au panier \((\d+) cartes?\)$/, (m, a) => `🛒 Add all to cart (${a} card${s(a)})`],
    [/^Nous joindre :$/, "Contact us:"]
  ];
  const SKIP = "script,style,textarea,.name,.ordbox,.aline,.lk-miss,#storeName,.sceau";
  const tr = t => {
    const k = t.replace(/\s+/g, " ").trim(); if (!k) return null;
    if (Object.hasOwn(D, k)) return D[k];
    for (const [r, f] of X) if (r.test(k)) return k.replace(r, f);
    return null;
  };
  const texte = n => { if (!n.parentElement || n.parentElement.closest(SKIP)) return; const r = tr(n.nodeValue); if (r !== null) n.nodeValue = n.nodeValue.match(/^\s*/)[0] + r + n.nodeValue.match(/\s*$/)[0]; };
  const element = e => { for (const a of ["placeholder", "title", "aria-label", "alt"]) if (e.hasAttribute(a)) { const r = tr(e.getAttribute(a)); if (r !== null) e.setAttribute(a, r); } };
  const passer = n => {
    if (n.nodeType === 3) return texte(n);
    if (n.nodeType !== 1) return;
    element(n);
    const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    while (w.nextNode()) w.currentNode.nodeType === 3 ? texte(w.currentNode) : element(w.currentNode);
  };
  document.title = "La Table Mythique — Magic singles, shipped from Quebec";
  passer(document.body);
  new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(passer))).observe(document.body, { childList: true, subtree: true });
})();
