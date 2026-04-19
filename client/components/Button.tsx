type ButtonProps = {
    children: React.ReactNode;
    variant?: "primary" | "secondary";
    disabled?: boolean;
  };
  
  export function Button({
    children,
    variant = "primary",
    disabled = false,
  }: ButtonProps) {
    const base = "rounded-md px-4 py-2 font-medium";
    const styles =
      variant === "primary"
        ? "bg-[#4F46E5] text-white"
        : "bg-[#8B5CF6] text-black";
  
    return (
      <button className={`${base} ${styles}`} disabled={disabled}>
        {children}
      </button>
    );
  }
  