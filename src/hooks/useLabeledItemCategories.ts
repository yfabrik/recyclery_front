import { useQuery } from "@tanstack/react-query";
import { fetchCategories } from "../services/api/categories";

/**
 * The sales Categories with their subcategories: what a Labeled item is
 * categorised with, on the Labels page as when labelling an Arrival.
 */
export const useLabeledItemCategories = () =>
  useQuery({
    queryKey: [
      "categories",
      { only_category: true, include: ["category"], sell: true },
    ],
    queryFn: () =>
      fetchCategories({
        only_category: true,
        include: ["category"],
        sell: true,
      }).then((response) => response.data.data),
  });
