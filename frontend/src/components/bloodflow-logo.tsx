type BloodFlowLogoProps = {
  tone?: "light" | "dark"
  size?: "sm" | "md"
}

export function BloodFlowLogo({ tone = "light", size = "md" }: BloodFlowLogoProps) {
  const iconSize = size === "sm" ? 22 : 26
  const textClass =
    size === "sm"
      ? "text-[16px] font-semibold tracking-[-0.02em]"
      : "text-[18px] font-semibold tracking-[-0.02em]"

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M16 3C16 3 7 13.4 7 19.5C7 24.47 11.03 28.5 16 28.5C20.97 28.5 25 24.47 25 19.5C25 13.4 16 3 16 3Z"
          fill="#E53942"
        />
        <path
          d="M12.5 20.5C12.5 22.7 14.1 24.5 16.5 24.5"
          stroke="#F7EEE6"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
      <span
        className={textClass}
        style={{ color: tone === "light" ? "#F7EEE6" : "#22191C" }}
      >
        BloodFlow
      </span>
    </span>
  )
}
