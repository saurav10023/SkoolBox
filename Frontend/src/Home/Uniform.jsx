import { ShoppingBag, Shirt } from "lucide-react";
import CategoryShowcase from "./CategoryShowcase";

const Uniform = () => (
  <CategoryShowcase
    id="uniform"
    category="uniform"
    title="School Uniforms"
    subtitle="Official uniforms for all classes and seasons"
    viewAllLabel="View All Uniforms"
    itemNoun="uniforms"
    failMessage="Failed to load uniforms"
    individualIcon={Shirt}
    fallbackIcon={ShoppingBag}
  />
);

export default Uniform;
