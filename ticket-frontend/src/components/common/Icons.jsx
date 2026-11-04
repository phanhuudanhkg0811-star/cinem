export function Icon({ name, className = "ico", ...props }) {
  switch (name) {
    case "search":
      return (
        <svg className={className} viewBox="0 0 24 24" {...props}>
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
      );
    case "ticket":
      return (
        <svg className={className} viewBox="0 0 24 24" {...props}>
          <path d="M3 9a3 3 0 0 0 0 6v3a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1v-3a3 3 0 0 1 0-6V6a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1z" />
          <path d="M14 5v2M14 11v2M14 17v2" />
        </svg>
      );
    case "popcorn":
      return (
        <svg className={className} viewBox="0 0 24 24" {...props}>
          <path d="M5 9h14l-2 12H7z" />
          <path d="M9 9l1 12M15 9l-1 12" />
          <path d="M6 9a2.5 2.5 0 0 1 3-4 3 3 0 0 1 6 0 2.5 2.5 0 0 1 3 4" />
        </svg>
      );
    case "sun":
      return (
        <svg className={className} viewBox="0 0 24 24" {...props}>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
      );
    case "moon":
      return (
        <svg className={className} viewBox="0 0 24 24" {...props}>
          <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
        </svg>
      );
    case "user":
      return (
        <svg className={className} viewBox="0 0 24 24" {...props}>
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21a8 8 0 0 1 16 0" />
        </svg>
      );
    case "play":
      return (
        <svg className={className} viewBox="0 0 24 24" {...props}>
          <path d="M7 4.5v15l13-7.5z" fill="currentColor" stroke="none" />
        </svg>
      );
    case "x":
      return (
        <svg className={className} viewBox="0 0 24 24" {...props}>
          <path d="M6 6l12 12M18 6 6 18" />
        </svg>
      );
    case "star":
      return (
        <svg className={className} viewBox="0 0 24 24" {...props}>
          <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z" fill="currentColor" stroke="none" />
        </svg>
      );
    case "clock":
      return (
        <svg className={className} viewBox="0 0 24 24" {...props}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </svg>
      );
    case "pin":
      return (
        <svg className={className} viewBox="0 0 24 24" {...props}>
          <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" />
          <circle cx="12" cy="9.5" r="2.5" />
        </svg>
      );
    case "menu":
      return (
        <svg className={className} viewBox="0 0 24 24" {...props}>
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      );
    default:
      return null;
  }
}

