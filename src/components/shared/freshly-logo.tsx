import { cn } from "@/lib/utils";

interface FreshlyLogoProps {
  className?: string;
  size?: "sm" | "md" | "lg";
}

export function FreshlyLogo({ className, size = "md" }: FreshlyLogoProps) {
  const iconDim = size === "lg" ? "w-8 h-8" : size === "sm" ? "w-6 h-6" : "w-7 h-7";
  const textSize =
    size === "lg"
      ? "text-[26px]"
      : size === "sm"
        ? "text-xl"
        : "text-[22px]";

  return (
    <span className={cn("inline-flex items-center gap-2 select-none", className)}>
      <svg
        viewBox="0 0 36 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={cn(iconDim, "shrink-0")}
        aria-hidden="true"
      >
        {/* Left rounded leaf */}
        <path
          d="M16.2 26.5C15.5 18.6 10.9 10.6 3.6 7.8C2.8 7.5 2 8.1 2.1 9C2.6 17.1 7.6 24.4 15.2 26.8C15.8 27 16.3 26.9 16.2 26.5Z"
          fill="#225429"
        />
        {/* Left leaf subtle vein highlight */}
        <path
          d="M6.4 12.2C9.5 15.1 12.6 19.3 14.5 24.1"
          stroke="#F8FAF5"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        {/* Right larger leaf */}
        <path
          d="M18.1 26.6C18.2 16.2 23.6 7.2 32.8 3.6C33.6 3.3 34.4 4 34.2 4.9C32.5 14.7 26.6 23.2 19 26.9C18.4 27.1 18.1 26.9 18.1 26.6Z"
          fill="#2E6B36"
        />
        {/* Right leaf vein highlight */}
        <path
          d="M29.4 8.6C25.2 12.4 21.5 17.8 19.4 24.2"
          stroke="#F8FAF5"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
      <span
        className={cn(
          "font-display font-extrabold tracking-[-0.03em] text-[#17211B] dark:text-white leading-none",
          textSize
        )}
      >
        Freshly
      </span>
    </span>
  );
}
