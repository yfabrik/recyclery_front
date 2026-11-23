import { useQuery } from "@tanstack/react-query";
import { fetchCategories } from "../services/api/categories";

/**
 * The Categories that are sold, with their subcategories and promotions: what the
 * lines of a transaction's details and refund dialogs are read against.
 */
export const useSellCategories = () =>
  useQuery({
    queryKey: [
      "categories",
      { include: ["category", "promo"], only_category: true, sell: true },
    ],
    queryFn: () =>
      fetchCategories({
        include: ["category", "promo"],
        only_category: true,
        sell: true,
      }).then((response) => response.data.data),
  });
