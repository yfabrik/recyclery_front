import type { MuiIconName } from "../../components/SelectedIcon";
import type { CategoryModel } from "../../interfaces/Models";

/**
 * The real category tree, as it appears in the Jan-Feb 2026 sales seeds of the backend: 16 top-level
 * Categories, up to 8 Subcategories, some with long labels. Case duplicates merged, the placeholder
 * Subcategories of « Sport et loisir » dropped. Icons are stand-ins.
 *
 * The touch category modal must show it without scrolling.
 */
const tree = [
  ["Vêtements", "Checkroom", ["Femme", "Enfant", "Haut (pull, t-shirt, chemise)", "Bas (pantalon, short, jupe)", "Marques / vintage / neuf", "Lot 2 pièces adultes", "Grand flocage", "Petit flocage"]],
  ["Chaussures", "DirectionsBike", []],
  ["Accessoires", "Watch", ["Bijoux fantaisie", "Bien-être manuel"]],
  ["Mobilier", "Chair", ["Assises", "Couchages", "Rangement", "Plan de travail", "Déco textile (rideaux, tapis…)", "Mobilier"]],
  ["Vaisselle", "LocalDining", ["Assiettes", "Tasses", "Verres", "Couverts", "Service complet", "Récipients (pot à eau, carafe, Tupperware…)"]],
  ["Cuisine", "Kitchen", ["Casseroles, poêles", "Plats (services, saladier…)"]],
  ["D3E", "ElectricalServices", ["Petits appareils ménagers", "Gros électro froid", "Gros hors froid", "Écrans", "Bricolage manuel"]],
  ["Numérique", "Computer", ["Ordinateurs portables", "Ordinateurs fixes", "Tablettes", "Accessoires", "Autres"]],
  ["Multimédia", "Headphones", ["Vinyles", "Jeux vidéo"]],
  ["Livres", "Book", ["Livres", "Magazines"]],
  ["Jeux Jouets", "Toys", ["Jeux de société, puzzles", "Jeux de plein air", "Jouet D3E", "Autres jeux jouets"]],
  ["Sport et loisir", "SportsEsports", []],
  ["Matériauthèque", "Handyman", ["Bricolage manuel", "Jardinage manuel", "Pots et jardinières", "Portes et fenêtres"]],
  ["Compost", "LocalFlorist", []],
  ["Boisson", "Coffee", ["Petit café", "Grand café", "Sirop"]],
  ["Prestation", "LocalShipping", ["Livraison"]],
] as const satisfies readonly (readonly [name: string, icon: MuiIconName, subcategories: readonly string[]])[];

const nowIso = new Date().toISOString();

const category = (
  id: number,
  name: string,
  icon: MuiIconName | null,
  parent_id: number | null,
): CategoryModel => ({
  id,
  createdAt: nowIso,
  updatedAt: nowIso,
  name,
  description: null,
  icon,
  parent_id,
  defaultWeight: 1,
  defaultPrice: 1,
  IO: 1,
  priceBasedOnWeight: false,
  bundlePrice: 0,
  bundleQuantity: 0,
});

export const realCategoryTree: CategoryModel[] = tree.map(([name, icon, subcategories], index) => {
  const id = index + 1;
  return {
    ...category(id, name, icon, null),
    subcategories: subcategories.map((subName, subIndex) =>
      category(id * 100 + subIndex + 1, subName, null, id),
    ),
  };
});
