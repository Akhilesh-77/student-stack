import {
  BookOpen,
  Boxes,
  Calculator,
  CircuitBoard,
  Code2,
  Cpu,
  FlaskConical,
  Laptop,
  Package,
  Wrench,
} from "lucide-react";

const ICON_MAP = {
  Cpu,
  Calculator,
  FlaskConical,
  Wrench,
  CircuitBoard,
  BookOpen,
  Code2,
  Boxes,
  Laptop,
  Package,
};

export function CategoryIcon({
  name,
  className = "h-5 w-5",
}: {
  name?: string | null;
  className?: string;
}) {
  const Icon =
    ICON_MAP[(name as keyof typeof ICON_MAP) ?? "Package"] ?? Package;
  return <Icon className={className} />;
}
