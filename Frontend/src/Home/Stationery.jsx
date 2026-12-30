import { PenLine } from "lucide-react";
import CategoryShowcase from "./CategoryShowcase";

const Stationery = () => (
  <CategoryShowcase
    id="stationery"
    category="stationery"
    title="School Stationery"
    subtitle="Notebooks, pens, geometry boxes and daily school essentials"
    viewAllLabel="View All Stationery"
    itemNoun="stationery items"
    failMessage="Failed to load stationery"
    individualIcon={PenLine}
    fallbackIcon={PenLine}
  />
);

export default Stationery;
