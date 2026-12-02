const sizes = {
  sm: "text-lg",
  md: "text-2xl",
  lg: "text-4xl",
};

export function BrandLogo({ size = "md", className = "" }) {
  return (
    <span
      className={`font-extrabold tracking-[-0.06em] text-slate-900 ${sizes[size] || sizes.md} ${className}`}
    >
      SavE <span className="text-blue-600">Product</span>
    </span>
  );
}
