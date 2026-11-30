// Aliments (valeurs pour 100 g, poids cru sauf mention), recettes, options « dehors »
// et écarts. Valeurs moyennes des tables usuelles (Ciqual / étiquettes courantes).

export type Role = "P" | "C" | "F" | "V" | "X";
export type Aisle = "Viandes et poissons" | "Frais" | "Épicerie" | "Fruits et légumes" | "Surgelés";

export interface Ingredient {
  id: string;
  name: string;
  kcal: number;
  p: number;
  c: number;
  f: number;
  role: Role;
  aisle: Aisle;
  unit?: { label: string; plural: string; g: number };
}

const I: Ingredient[] = [
  { id: "avoine", name: "Flocons d'avoine", kcal: 370, p: 13, c: 60, f: 7, role: "C", aisle: "Épicerie" },
  { id: "whey", name: "Whey", kcal: 390, p: 78, c: 7, f: 5, role: "P", aisle: "Épicerie", unit: { label: "dose", plural: "doses", g: 30 } },
  { id: "skyr", name: "Skyr nature", kcal: 63, p: 11, c: 4, f: 0.2, role: "P", aisle: "Frais" },
  { id: "kwark", name: "Kwark maigre (magere kwark)", kcal: 58, p: 10, c: 3.8, f: 0.2, role: "P", aisle: "Frais" },
  { id: "grec0", name: "Yaourt grec 0 %", kcal: 59, p: 10, c: 3.6, f: 0.4, role: "P", aisle: "Frais" },
  { id: "cottage", name: "Cottage cheese", kcal: 95, p: 11, c: 3.5, f: 4, role: "P", aisle: "Frais" },
  { id: "oeuf", name: "Œufs", kcal: 143, p: 12.6, c: 0.7, f: 9.5, role: "P", aisle: "Frais", unit: { label: "œuf", plural: "œufs", g: 50 } },
  { id: "blanc_oeuf", name: "Blancs d'œufs (brique)", kcal: 48, p: 10.9, c: 0.7, f: 0.2, role: "P", aisle: "Frais" },
  { id: "lait", name: "Lait demi-écrémé", kcal: 46, p: 3.3, c: 4.8, f: 1.6, role: "X", aisle: "Frais" },
  { id: "poulet", name: "Blanc de poulet (cru)", kcal: 115, p: 23.5, c: 0, f: 1.8, role: "P", aisle: "Viandes et poissons" },
  { id: "poulet_cuit", name: "Poulet rôti tranché", kcal: 150, p: 30, c: 0.5, f: 3, role: "P", aisle: "Viandes et poissons" },
  { id: "hache5", name: "Steak haché 5 % (cru)", kcal: 125, p: 21, c: 0, f: 5, role: "P", aisle: "Viandes et poissons" },
  { id: "boeuf", name: "Bœuf à griller (cru)", kcal: 125, p: 22, c: 0, f: 4, role: "P", aisle: "Viandes et poissons" },
  { id: "saumon", name: "Saumon (cru)", kcal: 208, p: 20, c: 0, f: 13, role: "P", aisle: "Viandes et poissons" },
  { id: "cabillaud", name: "Cabillaud (cru)", kcal: 82, p: 18, c: 0, f: 0.7, role: "P", aisle: "Surgelés" },
  { id: "thon", name: "Thon au naturel (égoutté)", kcal: 116, p: 26, c: 0, f: 1, role: "P", aisle: "Épicerie" },
  { id: "jambon", name: "Jambon blanc dégraissé", kcal: 110, p: 20, c: 1, f: 3, role: "P", aisle: "Frais" },
  { id: "riz", name: "Riz basmati (cru)", kcal: 355, p: 8, c: 78, f: 0.6, role: "C", aisle: "Épicerie" },
  { id: "pates", name: "Pâtes (crues)", kcal: 355, p: 12.5, c: 71, f: 1.5, role: "C", aisle: "Épicerie" },
  { id: "semoule", name: "Semoule (crue)", kcal: 360, p: 12.5, c: 72, f: 1.5, role: "C", aisle: "Épicerie" },
  { id: "nouilles", name: "Nouilles de riz (crues)", kcal: 360, p: 6, c: 80, f: 0.6, role: "C", aisle: "Épicerie" },
  { id: "pdt", name: "Pommes de terre", kcal: 77, p: 2, c: 17, f: 0.1, role: "C", aisle: "Fruits et légumes" },
  { id: "patate_douce", name: "Patate douce", kcal: 86, p: 1.6, c: 20, f: 0.1, role: "C", aisle: "Fruits et légumes" },
  { id: "pain_complet", name: "Pain complet", kcal: 245, p: 9.5, c: 43, f: 2.5, role: "C", aisle: "Épicerie" },
  { id: "tortilla", name: "Tortilla de blé", kcal: 310, p: 8.5, c: 52, f: 7.5, role: "C", aisle: "Épicerie", unit: { label: "tortilla", plural: "tortillas", g: 60 } },
  { id: "pain_burger", name: "Pain burger complet", kcal: 260, p: 9, c: 46, f: 4.5, role: "C", aisle: "Épicerie", unit: { label: "pain", plural: "pains", g: 70 } },
  { id: "galette_riz", name: "Galettes de riz", kcal: 385, p: 8, c: 80, f: 3, role: "C", aisle: "Épicerie", unit: { label: "galette", plural: "galettes", g: 8 } },
  { id: "haricots_rouges", name: "Haricots rouges (conserve)", kcal: 110, p: 7.5, c: 16, f: 0.5, role: "C", aisle: "Épicerie" },
  { id: "pois_chiches", name: "Pois chiches (conserve)", kcal: 140, p: 7.5, c: 18, f: 2.5, role: "C", aisle: "Épicerie" },
  { id: "banane", name: "Banane", kcal: 90, p: 1.1, c: 20, f: 0.3, role: "C", aisle: "Fruits et légumes" },
  { id: "pomme", name: "Pomme", kcal: 52, p: 0.3, c: 12, f: 0.2, role: "C", aisle: "Fruits et légumes" },
  { id: "fruits_rouges", name: "Fruits rouges surgelés", kcal: 45, p: 0.8, c: 8, f: 0.3, role: "C", aisle: "Surgelés" },
  { id: "miel", name: "Miel", kcal: 304, p: 0.3, c: 82, f: 0, role: "X", aisle: "Épicerie" },
  { id: "legumes", name: "Légumes (brocoli, haricots verts, poivrons…)", kcal: 30, p: 2.5, c: 4, f: 0.3, role: "V", aisle: "Surgelés" },
  { id: "crudites", name: "Crudités (salade, tomate, concombre)", kcal: 18, p: 1, c: 3, f: 0.2, role: "V", aisle: "Fruits et légumes" },
  { id: "coulis", name: "Coulis de tomate", kcal: 35, p: 1.5, c: 6, f: 0.3, role: "V", aisle: "Épicerie" },
  { id: "huile", name: "Huile d'olive", kcal: 900, p: 0, c: 0, f: 100, role: "F", aisle: "Épicerie" },
  { id: "beurre_cacahuete", name: "Beurre de cacahuète", kcal: 590, p: 25, c: 16, f: 50, role: "F", aisle: "Épicerie" },
  { id: "rape", name: "Fromage râpé", kcal: 380, p: 28, c: 0, f: 29, role: "F", aisle: "Frais" },
  { id: "feta", name: "Feta", kcal: 265, p: 14, c: 1, f: 22, role: "F", aisle: "Frais" },
  { id: "coco_light", name: "Lait de coco allégé", kcal: 75, p: 0.7, c: 2.5, f: 7, role: "F", aisle: "Épicerie" },
  { id: "soja", name: "Sauce soja", kcal: 55, p: 8, c: 5, f: 0.1, role: "X", aisle: "Épicerie" },
];

export const INGREDIENTS: Record<string, Ingredient> = Object.fromEntries(I.map((x) => [x.id, x]));

export type Slot = "matin" | "midi" | "collation" | "soir";

export const SLOTS: { id: Slot; label: string; share: number }[] = [
  { id: "matin", label: "Petit-déj", share: 0.25 },
  { id: "midi", label: "Déjeuner", share: 0.32 },
  { id: "collation", label: "Collation", share: 0.13 },
  { id: "soir", label: "Dîner", share: 0.3 },
];

export interface Recipe {
  id: string;
  name: string;
  slots: Slot[];
  min: number;
  tag: "rapide" | "cuisine" | "prep";
  items: [string, number][];
  how: string;
}

export const RECIPES: Recipe[] = [
  // Petit-déj
  {
    id: "overnight", name: "Overnight oats protéinés", slots: ["matin"], min: 3, tag: "prep",
    items: [["avoine", 60], ["whey", 30], ["skyr", 150], ["fruits_rouges", 100]],
    how: "La veille : tout dans un bocal avec un peu d'eau, cannelle, au frigo.",
  },
  {
    id: "omelette_pain", name: "Omelette et pain complet", slots: ["matin"], min: 10, tag: "cuisine",
    items: [["oeuf", 150], ["blanc_oeuf", 100], ["pain_complet", 70], ["crudites", 100], ["rape", 15]],
    how: "Bats œufs et blancs, poêle antiadhésive sans matière grasse, fromage à la fin.",
  },
  {
    id: "bol_skyr", name: "Bol skyr, avoine, banane", slots: ["matin"], min: 3, tag: "rapide",
    items: [["skyr", 250], ["avoine", 40], ["banane", 100], ["beurre_cacahuete", 10], ["miel", 5]],
    how: "Skyr dans un bol, avoine et banane en rondelles par-dessus, une cuillère de beurre de cacahuète.",
  },
  {
    id: "tartines_cottage", name: "Tartines cottage-jambon", slots: ["matin"], min: 5, tag: "rapide",
    items: [["pain_complet", 80], ["cottage", 100], ["jambon", 60], ["crudites", 80]],
    how: "Pain grillé, cottage étalé, jambon et tomate. Poivre.",
  },
  {
    id: "shake_matin", name: "Shake express", slots: ["matin"], min: 2, tag: "rapide",
    items: [["whey", 30], ["banane", 120], ["avoine", 50], ["lait", 250]],
    how: "Tout au blender (ou au shaker avec l'avoine en poudre). Se boit en 2 minutes.",
  },
  {
    id: "pancakes", name: "Pancakes protéinés", slots: ["matin"], min: 12, tag: "cuisine",
    items: [["avoine", 50], ["oeuf", 100], ["skyr", 100], ["fruits_rouges", 100], ["miel", 10]],
    how: "Mixe avoine, œufs et la moitié du skyr. Petits pancakes à la poêle, le reste du skyr et les fruits dessus.",
  },
  // Midi et soir
  {
    id: "bowl_poulet", name: "Bowl poulet, riz, légumes", slots: ["midi", "soir"], min: 20, tag: "prep",
    items: [["poulet", 150], ["riz", 70], ["legumes", 200], ["huile", 5], ["soja", 10]],
    how: "Poulet en dés à la poêle, riz, légumes vapeur ou au micro-ondes, sauce soja. Se prépare pour 3 jours.",
  },
  {
    id: "bolo", name: "Pâtes bolognaise maigre", slots: ["midi", "soir"], min: 20, tag: "prep",
    items: [["pates", 80], ["hache5", 125], ["coulis", 150], ["legumes", 100], ["rape", 10]],
    how: "Haché doré avec oignon et carotte, coulis, 10 min à feu doux. Pâtes al dente.",
  },
  {
    id: "wrap_poulet", name: "Wraps poulet croquant", slots: ["midi"], min: 8, tag: "rapide",
    items: [["tortilla", 60], ["poulet_cuit", 120], ["crudites", 80], ["grec0", 40], ["rape", 15]],
    how: "Sauce yaourt grec, citron, ail. Poulet, crudités, fromage, roule. Se mange froid.",
  },
  {
    id: "salade_thon", name: "Salade thon, pois chiches, feta", slots: ["midi"], min: 8, tag: "rapide",
    items: [["thon", 140], ["pois_chiches", 150], ["crudites", 200], ["feta", 30], ["huile", 5], ["pain_complet", 40]],
    how: "Tout dans un saladier, huile, citron, sel, poivre. Tient 2 jours au frigo sans la sauce.",
  },
  {
    id: "chili", name: "Chili con carne", slots: ["midi", "soir"], min: 30, tag: "prep",
    items: [["hache5", 130], ["haricots_rouges", 120], ["riz", 50], ["coulis", 150], ["legumes", 100]],
    how: "Haché, oignon, poivron, épices (cumin, paprika), coulis, haricots. 20 min. Pour 4 portions, ça se congèle.",
  },
  {
    id: "saumon_pdouce", name: "Saumon, patate douce, haricots verts", slots: ["midi", "soir"], min: 25, tag: "cuisine",
    items: [["saumon", 130], ["patate_douce", 250], ["legumes", 150], ["skyr", 100]],
    how: "Patate douce en cubes au four 25 min à 200 °C, saumon les 12 dernières minutes. Skyr en dessert.",
  },
  {
    id: "curry_coco", name: "Poulet curry-coco, riz", slots: ["soir", "midi"], min: 20, tag: "cuisine",
    items: [["poulet", 150], ["riz", 60], ["coco_light", 50], ["legumes", 200]],
    how: "Poulet doré, pâte de curry, lait de coco allégé, légumes, 10 min. Riz à côté.",
  },
  {
    id: "omelette_pdt", name: "Omelette garnie, pommes de terre", slots: ["soir"], min: 20, tag: "cuisine",
    items: [["oeuf", 150], ["blanc_oeuf", 100], ["pdt", 250], ["legumes", 150], ["rape", 15]],
    how: "Pommes de terre au micro-ondes 8 min puis poêlées, omelette aux champignons et oignons.",
  },
  {
    id: "cabillaud", name: "Cabillaud, semoule, légumes rôtis", slots: ["soir", "midi"], min: 25, tag: "cuisine",
    items: [["cabillaud", 200], ["semoule", 60], ["legumes", 250], ["huile", 10]],
    how: "Légumes au four avec l'huile, cabillaud 12 min dans le même plat. Semoule à l'eau bouillante.",
  },
  {
    id: "burger", name: "Burger maison et frites au four", slots: ["soir"], min: 25, tag: "cuisine",
    items: [["pain_burger", 70], ["hache5", 150], ["rape", 20], ["crudites", 80], ["pdt", 200], ["huile", 5]],
    how: "Frites coupées, un filet d'huile, 25 min à 220 °C. Steak à la poêle, sauce yaourt-moutarde.",
  },
  {
    id: "wok_boeuf", name: "Wok bœuf, légumes, nouilles", slots: ["soir", "midi"], min: 15, tag: "cuisine",
    items: [["boeuf", 150], ["nouilles", 60], ["legumes", 250], ["soja", 15], ["huile", 5]],
    how: "Poêle très chaude : bœuf en lamelles 2 min, légumes 5 min, nouilles et sauce soja.",
  },
  {
    id: "plaque_four", name: "Plaque au four poulet, pommes de terre", slots: ["soir", "midi"], min: 35, tag: "prep",
    items: [["poulet", 160], ["pdt", 250], ["legumes", 250], ["huile", 8]],
    how: "Tout sur une plaque, épices, 30 min à 200 °C. Fais-en trois d'un coup.",
  },
  // Collations
  {
    id: "skyr_pomme", name: "Skyr et une pomme", slots: ["collation"], min: 1, tag: "rapide",
    items: [["skyr", 250], ["pomme", 150]], how: "Rien à préparer.",
  },
  {
    id: "shake_banane", name: "Shake whey et banane", slots: ["collation"], min: 1, tag: "rapide",
    items: [["whey", 30], ["banane", 120]], how: "Whey dans l'eau, banane à côté. Parfait 1 h avant la boxe.",
  },
  {
    id: "kwark_fruits", name: "Kwark et fruits rouges", slots: ["collation"], min: 1, tag: "rapide",
    items: [["kwark", 250], ["fruits_rouges", 100], ["miel", 5]], how: "Le kwark d'Albert Heijn ou Jumbo : 10 g de protéines pour 100 g, pas cher.",
  },
  {
    id: "galettes_cottage", name: "Galettes de riz, cottage, jambon", slots: ["collation"], min: 3, tag: "rapide",
    items: [["galette_riz", 32], ["cottage", 150], ["jambon", 40]], how: "Cottage étalé sur les galettes, jambon dessus.",
  },
  {
    id: "thon_galettes", name: "Thon et galettes de riz", slots: ["collation"], min: 2, tag: "rapide",
    items: [["thon", 100], ["galette_riz", 24]], how: "Une boîte de thon, citron, poivre, sur les galettes.",
  },
];

export interface Outside {
  id: string;
  name: string;
  slots: Slot[];
  kcal: number;
  p: number;
  order: string;
}

/** Quoi prendre quand tu manges dehors : des repères, pas un calcul. */
export const OUTSIDE: Outside[] = [
  { id: "cantine", name: "Cantine ou resto U", slots: ["midi", "soir"], kcal: 650, p: 40, order: "Plat viande ou poisson + féculent + légumes. Sauce à part, rien de frit, dessert = fruit ou yaourt." },
  { id: "kebab", name: "Kebab (döner)", slots: ["midi", "soir"], kcal: 700, p: 40, order: "Pita classique (pas la galette géante), viande, crudités, sauce blanche à part, sans frites. Coca zéro." },
  { id: "sushi", name: "Sushi", slots: ["midi", "soir"], kcal: 600, p: 35, order: "12-14 pièces nigiri, sashimi ou maki saumon-thon, soupe miso, edamame. Pas de tempura ni de cream cheese." },
  { id: "poke", name: "Poké bowl", slots: ["midi", "soir"], kcal: 600, p: 40, order: "Base moitié riz moitié salade, double protéine, sauce à part, pas de mayo épicée." },
  { id: "burger_ff", name: "Burger fast-food", slots: ["midi", "soir"], kcal: 700, p: 30, order: "Un burger simple ou poulet grillé, petite frite ou salade, boisson zéro." },
  { id: "pizza", name: "Pizzeria", slots: ["midi", "soir"], kcal: 750, p: 35, order: "Pizza fine poulet, jambon ou thon, sans supplément fromage. Mange les deux tiers, salade à côté." },
  { id: "sandwich", name: "Sandwich ou boulangerie", slots: ["midi"], kcal: 550, p: 30, order: "Sandwich poulet ou jambon-crudités sans mayo, plus un skyr ou un yaourt nature. Pas de viennoiserie." },
  { id: "supermarche", name: "Supermarché (Albert Heijn, Jumbo)", slots: ["midi", "soir", "collation"], kcal: 550, p: 45, order: "Salade poulet ou wrap poulet + kwark ou skyr + un fruit. Le rayon « to go » suffit." },
  { id: "wok_resto", name: "Asiatique, wok", slots: ["midi", "soir"], kcal: 650, p: 40, order: "Wok poulet ou crevettes et légumes, riz nature, sauce à part. Pas de nems, de porc caramel ni de riz cantonais." },
  { id: "indien", name: "Indien", slots: ["midi", "soir"], kcal: 700, p: 45, order: "Tandoori ou tikka (secs), riz nature, raïta. Évite le naan au beurre et les sauces crème (korma, butter chicken)." },
  { id: "frituur", name: "Frituur, snackbar", slots: ["midi", "soir"], kcal: 650, p: 20, order: "Le pire pour la sèche. Petite frite sans mayo et une frikandel ou un kipcorn, et compte-le comme un écart." },
  { id: "famille", name: "Repas de famille", slots: ["midi", "soir"], kcal: 900, p: 45, order: "Commence par la viande et les légumes, une seule assiette de plat, une part de dessert. Un verre d'eau entre chaque verre." },
];

export interface Extra {
  id: string;
  name: string;
  kcal: number;
  p: number;
  group: "Boissons" | "Snacks" | "Fast-food" | "Fêtes";
  alcohol?: number;
}

export const EXTRAS: Extra[] = [
  { id: "biere25", name: "Bière 25 cl", kcal: 105, p: 1, group: "Boissons", alcohol: 1 },
  { id: "biere50", name: "Bière 50 cl", kcal: 215, p: 2, group: "Boissons", alcohol: 2 },
  { id: "vin", name: "Verre de vin (15 cl)", kcal: 125, p: 0, group: "Boissons", alcohol: 1.5 },
  { id: "champagne", name: "Coupe de champagne", kcal: 90, p: 0, group: "Boissons", alcohol: 1 },
  { id: "fort_zero", name: "Alcool fort + soda zéro", kcal: 95, p: 0, group: "Boissons", alcohol: 1.3 },
  { id: "fort_sucre", name: "Alcool fort + soda sucré", kcal: 180, p: 0, group: "Boissons", alcohol: 1.3 },
  { id: "cocktail", name: "Cocktail sucré", kcal: 230, p: 0, group: "Boissons", alcohol: 1.5 },
  { id: "soda", name: "Soda sucré 33 cl", kcal: 140, p: 0, group: "Boissons" },
  { id: "jus", name: "Jus de fruits 25 cl", kcal: 110, p: 1, group: "Boissons" },
  { id: "croissant", name: "Croissant", kcal: 240, p: 5, group: "Snacks" },
  { id: "pain_choc", name: "Pain au chocolat", kcal: 290, p: 5, group: "Snacks" },
  { id: "barre", name: "Barre chocolatée", kcal: 240, p: 3, group: "Snacks" },
  { id: "chips", name: "Paquet de chips (45 g)", kcal: 240, p: 3, group: "Snacks" },
  { id: "carre_choc", name: "Carré de chocolat", kcal: 55, p: 1, group: "Snacks" },
  { id: "cacahuetes", name: "Poignée de cacahuètes", kcal: 180, p: 7, group: "Snacks" },
  { id: "bonbons", name: "Bonbons (50 g)", kcal: 170, p: 2, group: "Snacks" },
  { id: "stroopwafel", name: "Stroopwafel", kcal: 140, p: 1, group: "Snacks" },
  { id: "vlaai", name: "Part de vlaai", kcal: 280, p: 4, group: "Snacks" },
  { id: "glace", name: "Glace, 2 boules", kcal: 250, p: 4, group: "Snacks" },
  { id: "gateau", name: "Part de gâteau", kcal: 350, p: 5, group: "Snacks" },
  { id: "pizza_part", name: "Part de pizza", kcal: 280, p: 12, group: "Fast-food" },
  { id: "pizza_entiere", name: "Pizza entière", kcal: 1100, p: 45, group: "Fast-food" },
  { id: "menu_burger", name: "Menu burger, frites, soda", kcal: 1100, p: 35, group: "Fast-food" },
  { id: "kebab_frites", name: "Kebab-frites", kcal: 1300, p: 50, group: "Fast-food" },
  { id: "frites", name: "Frites moyennes", kcal: 340, p: 4, group: "Fast-food" },
  { id: "frikandel", name: "Frikandel", kcal: 250, p: 10, group: "Fast-food" },
  { id: "kroket", name: "Kroket", kcal: 240, p: 8, group: "Fast-food" },
  { id: "mayo", name: "Portion de mayo", kcal: 140, p: 0, group: "Fast-food" },
  { id: "foie_gras", name: "Foie gras (50 g)", kcal: 230, p: 4, group: "Fêtes" },
  { id: "buche", name: "Part de bûche", kcal: 300, p: 4, group: "Fêtes" },
  { id: "chocolats", name: "Trois chocolats", kcal: 150, p: 2, group: "Fêtes" },
  { id: "galette_rois", name: "Part de galette des rois", kcal: 350, p: 5, group: "Fêtes" },
  { id: "raclette", name: "Raclette (le repas)", kcal: 1200, p: 50, group: "Fêtes" },
  { id: "repas_fete", name: "Repas de fête complet", kcal: 1500, p: 60, group: "Fêtes" },
];

export interface Caffeine {
  id: string;
  name: string;
  mg: number;
}

export const CAFFEINE: Caffeine[] = [
  { id: "espresso", name: "Espresso", mg: 65 },
  { id: "filtre", name: "Café filtre (25 cl)", mg: 120 },
  { id: "cappuccino", name: "Cappuccino", mg: 65 },
  { id: "the", name: "Thé", mg: 40 },
  { id: "cola", name: "Cola 33 cl", mg: 32 },
  { id: "redbull", name: "Red Bull 25 cl", mg: 80 },
  { id: "monster", name: "Monster 50 cl", mg: 160 },
  { id: "preworkout", name: "Pré-workout (1 dose)", mg: 200 },
];
