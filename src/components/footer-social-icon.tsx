export type SocialIconName = "globe" | "instagram" | "facebook" | "youtube" | "linkedin";

export function SocialPlatformIcon({
  name,
  size = 20
}: {
  name: SocialIconName;
  size?: number;
}) {
  if (name === "facebook") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
        <rect width="24" height="24" rx="5" fill="#1877F2" />
        <path
          d="M16.5 12.5h-2.5V21h-3.4v-8.5H9V9.6h1.6V7.7c0-2.1 1.2-3.7 3.8-3.7h2.4v2.9h-1.6c-.8 0-1.2.4-1.2 1.2v1.5h2.9l-.4 2.9Z"
          fill="#FFFFFF"
        />
      </svg>
    );
  }
  if (name === "instagram") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
        <defs>
          <linearGradient id="ig-grad" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#F58529" />
            <stop offset="50%" stopColor="#DD2A7B" />
            <stop offset="100%" stopColor="#8134AF" />
          </linearGradient>
        </defs>
        <rect width="24" height="24" rx="6" fill="url(#ig-grad)" />
        <rect x="5" y="5" width="14" height="14" rx="4" fill="none" stroke="#FFFFFF" strokeWidth="1.9" />
        <circle cx="12" cy="12" r="3.4" fill="none" stroke="#FFFFFF" strokeWidth="1.9" />
        <circle cx="16.2" cy="7.8" r="1.1" fill="#FFFFFF" />
      </svg>
    );
  }
  if (name === "youtube") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
        <rect x="1" y="4" width="22" height="16" rx="4.5" fill="#FF0000" />
        <path d="M10 8.8 15.8 12 10 15.2V8.8Z" fill="#FFFFFF" />
      </svg>
    );
  }
  if (name === "linkedin") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
        <rect width="24" height="24" rx="4.5" fill="#0A66C2" />
        <circle cx="7.4" cy="7.4" r="1.6" fill="#FFFFFF" />
        <rect x="6" y="10.2" width="2.8" height="8.3" fill="#FFFFFF" />
        <path
          d="M11 10.2h2.7v1.2c.5-.8 1.5-1.4 2.8-1.4 2.3 0 3.5 1.5 3.5 4v4.5h-2.8v-4c0-1.1-.4-1.8-1.5-1.8-1 0-1.8.7-1.8 1.9v3.9H11v-8.3Z"
          fill="#FFFFFF"
        />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#133327" strokeWidth="1.9" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
    </svg>
  );
}
