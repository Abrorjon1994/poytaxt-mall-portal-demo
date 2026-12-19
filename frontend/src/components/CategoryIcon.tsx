import {
  Coffee,
  Footprints,
  Shirt,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Tag,
} from "lucide-react";

export function CategoryIcon({
  name,
  className = "h-5 w-5",
}: {
  name: string;
  className?: string;
}) {
  switch (name) {
    case "shirt":
      return <Shirt className={className} strokeWidth={1.6} />;
    case "footprints":
      return <Footprints className={className} strokeWidth={1.6} />;
    case "sparkles":
      return <Sparkles className={className} strokeWidth={1.6} />;
    case "coffee":
      return <Coffee className={className} strokeWidth={1.6} />;
    case "smartphone":
      return <Smartphone className={className} strokeWidth={1.6} />;
    case "tag":
      return <Tag className={className} strokeWidth={1.6} />;
    default:
      return <ShoppingBag className={className} strokeWidth={1.6} />;
  }
}
