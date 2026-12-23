import { socialProfiles } from "@/lib/site-content";

type SocialPlatform = (typeof socialProfiles)[number]["platform"];

function SocialIcon({ platform }: { platform: SocialPlatform }) {
  if (platform === "facebook") {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
        <path
          fill="currentColor"
          d="M13.5 21v-7.4H16l.4-2.9h-2.9V8.8c0-.9.3-1.5 1.5-1.5h1.5V4.7c-.7-.1-1.5-.2-2.3-.2-2.4 0-4.1 1.5-4.1 4.2v2H7.4v2.9h2.7V21h3.4Z"
        />
      </svg>
    );
  }

  if (platform === "twitter") {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
        <path
          fill="currentColor"
          d="M18.9 2h3.1l-6.8 7.8 8 12.2H17l-5-7.4-6.5 7.4H2.4l7.3-8.3L2 2h6.4l4.4 6.8L18.9 2Zm-1.1 18h1.7L7.2 4H5.4l12.4 16Z"
        />
      </svg>
    );
  }

  if (platform === "instagram") {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
        <rect
          x="3"
          y="3"
          width="18"
          height="18"
          rx="5"
          stroke="currentColor"
          strokeWidth="1.8"
        />
        <circle
          cx="12"
          cy="12"
          r="4"
          stroke="currentColor"
          strokeWidth="1.8"
        />
        <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
      </svg>
    );
  }

  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
      <path
        fill="currentColor"
        d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8ZM9.6 15.7V8.3l6.3 3.7-6.3 3.7Z"
      />
    </svg>
  );
}

export function SocialLinks({
  placement,
}: {
  placement: "topbar" | "footer";
}) {
  return (
    <nav className={`social-links social-links-${placement}`} aria-label="Social media">
      <ul>
        {socialProfiles.map(({ platform, label, href }) => (
          <li key={platform}>
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={label}
              title={label}
            >
              <SocialIcon platform={platform} />
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
