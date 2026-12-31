import { Photo } from "@/components/photo";
import { FormattedText } from "@/components/formatted-text";
import type { getSections, getProgrammes, getSafety } from "@/lib/content";

type Sections = Awaited<ReturnType<typeof getSections>>;
type Programmes = Awaited<ReturnType<typeof getProgrammes>>;
type Safety = Awaited<ReturnType<typeof getSafety>>;

function SafetyIcon({ id }: { id: string }) {
  const props = {
    width: 26,
    height: 26,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const
  };

  switch (id) {
    case "leaders":
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="9" />
          <polygon points="15.8 8.2 13.7 13.7 8.2 15.8 10.3 10.3 15.8 8.2" />
        </svg>
      );
    case "first-aid":
      return (
        <svg {...props}>
          <rect x="3" y="6.5" width="18" height="14" rx="2.5" />
          <path d="M9 6.5V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1.5" />
          <line x1="12" y1="10.5" x2="12" y2="16.5" />
          <line x1="9" y1="13.5" x2="15" y2="13.5" />
        </svg>
      );
    case "supervision":
      return (
        <svg {...props}>
          <path d="M12 3l7.5 3.2v5.4c0 4.5-3.1 8.4-7.5 9.6-4.4-1.2-7.5-5.1-7.5-9.6V6.2L12 3z" />
          <path d="M9 12.2l2 2 4-4.2" />
        </svg>
      );
    case "arrangements":
      return (
        <svg {...props}>
          <path d="M3 19l9-13 9 13H3z" />
          <path d="M9.5 19l2.5-4 2.5 4" />
          <line x1="2" y1="19" x2="22" y2="19" />
        </svg>
      );
    case "female-staff":
      return (
        <svg {...props}>
          <circle cx="9.5" cy="7.5" r="3" />
          <path d="M4 19c0-3 2.5-5.5 5.5-5.5S15 16 15 19" />
          <circle cx="16.5" cy="9" r="2.2" />
          <path d="M16.5 13.5c2.2 0 4 1.8 4 4" />
        </svg>
      );
    default:
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="9" />
          <path d="M8.5 12.2l2.4 2.4 4.6-4.8" />
        </svg>
      );
  }
}

export function Introduction({ copy }: { copy: Sections & { introSections?: Array<{ heading: string; paragraphs: string[] }> } }) {
  const items =
    copy.introSections && copy.introSections.length > 0
      ? copy.introSections
      : [
          { heading: copy.intro.heading, paragraphs: copy.intro.paragraphs },
          { heading: copy.experience.heading, paragraphs: copy.experience.paragraphs }
        ];

  return (
    <section className="intro-section section-space">
      <div
        className="container intro-grid"
        style={{ ["--intro-cols" as string]: String(items.length) }}
      >
        {items.map((item, idx) => (
          <article key={`intro-col-${idx}-${item.heading.slice(0, 24)}`} className="intro-card">
            <h2>{item.heading}</h2>
            <div className="intro-card-body">
              {item.paragraphs.map((text, pIdx) => (
                <p key={`intro-p-${idx}-${pIdx}-${text.slice(0, 24)}`}>{text}</p>
              ))}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export function ProgrammesSection({
  copy,
  programmes
}: {
  copy: Sections;
  programmes: Programmes;
}) {
  const [featured, second, third, fourth, fifth, ...extras] = programmes;
  return (
    <section id="programmes" className="programmes-section section-space">
      <div className="container">
        <div className="programmes-header">
          <h2 className="display-h2">{copy.programmesHeading}</h2>
          <p className="illustrative-note">{copy.illustrativeNote}</p>
        </div>

        <div className="editorial-grid">
          {/* 1. Lead panoramic spread */}
          {featured && (
            <article className="prog-card prog-lead">
              <div className="prog-media">
                <Photo
                  image={featured.image}
                  variant={0}
                  sizes="(max-width: 850px) 92vw, 66vw"
                  className="prog-frame-lead"
                />
              </div>
              <div className="prog-copy">
                <span className="prog-num" aria-hidden="true">01</span>
                <h3>{featured.name}</h3>
                <p><FormattedText text={featured.description} /></p>
              </div>
            </article>
          )}

          {/* 2 & 3. Asymmetric pair */}
          <div className="prog-pair-asymmetric">
            {second && (
              <article className="prog-card prog-tall">
                <div className="prog-media">
                  <Photo
                    image={second.image}
                    variant={1}
                    sizes="(max-width: 850px) 92vw, 54vw"
                    className="prog-frame-wide"
                  />
                </div>
                <div className="prog-copy">
                  <span className="prog-num" aria-hidden="true">02</span>
                  <h3>{second.name}</h3>
                  <p><FormattedText text={second.description} /></p>
                </div>
              </article>
            )}
            {third && (
              <article className="prog-card prog-portrait">
                <div className="prog-media">
                  <Photo
                    image={third.image}
                    variant={2}
                    sizes="(max-width: 850px) 92vw, 38vw"
                    className="prog-frame-tall"
                  />
                </div>
                <div className="prog-copy">
                  <span className="prog-num" aria-hidden="true">03</span>
                  <h3>{third.name}</h3>
                  <p><FormattedText text={third.description} /></p>
                </div>
              </article>
            )}
          </div>

          {/* 4 & 5. Reversed editorial pair */}
          <div className="prog-pair-reverse">
            {fourth && (
              <article className="prog-card prog-compact">
                <div className="prog-media">
                  <Photo
                    image={fourth.image}
                    variant={3}
                    sizes="(max-width: 850px) 92vw, 38vw"
                    className="prog-frame-square"
                  />
                </div>
                <div className="prog-copy">
                  <span className="prog-num" aria-hidden="true">04</span>
                  <h3>{fourth.name}</h3>
                  <p><FormattedText text={fourth.description} /></p>
                </div>
              </article>
            )}
            {fifth && (
              <article className="prog-card prog-banner">
                <div className="prog-media">
                  <Photo
                    image={fifth.image}
                    variant={4}
                    sizes="(max-width: 850px) 92vw, 54vw"
                    className="prog-frame-banner"
                  />
                </div>
                <div className="prog-copy">
                  <span className="prog-num" aria-hidden="true">05</span>
                  <h3>{fifth.name}</h3>
                  <p><FormattedText text={fifth.description} /></p>
                </div>
              </article>
            )}
          </div>
          {/* Additional programmes created via /admin */}
          {extras.length > 0 && (
            <div className="prog-extras-grid">
              {extras.map((item, idx) => (
                <article key={item.id} className="prog-card">
                  <div className="prog-media">
                    <Photo
                      image={item.image}
                      variant={idx + 5}
                      sizes="(max-width: 850px) 92vw, 44vw"
                      className="prog-frame-wide"
                    />
                  </div>
                  <div className="prog-copy">
                    <span className="prog-num" aria-hidden="true">
                      {String(idx + 6).padStart(2, "0")}
                    </span>
                    <h3>{item.name}</h3>
                    <p><FormattedText text={item.description} /></p>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>

        <div className="audience-band">
          <div className="audience-head">
            <h3>{copy.audience.heading}</h3>
            <p>{copy.audience.closing}</p>
          </div>
          <ul className="audience-list">
            {copy.audience.groups.map((group) => (
              <li key={group}>{group}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

function WhyIcon({ title }: { title: string }) {
  const props = {
    width: 20,
    height: 20,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const
  };
  const exact = title.trim().toLowerCase();

  switch (exact) {
    case "your child, our priority":
      // shield-check
      return (
        <svg {...props} data-icon="shield-check">
          <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      );
    case "first aid and emergency support":
      // shield-plus (medical cross inside a shield)
      return (
        <svg {...props} data-icon="shield-plus">
          <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
          <path d="M9 12h6" />
          <path d="M12 9v6" />
        </svg>
      );
    case "trained camp leaders and activity instructors":
    case "something for every age":
      // users-round
      return (
        <svg {...props} data-icon="users-round">
          <path d="M18 21a8 8 0 0 0-16 0" />
          <circle cx="10" cy="8" r="5" />
          <path d="M22 20c0-3.37-2-6.5-4-8a5 5 0 0 0-.45-8.3" />
        </svg>
      );
    case "more than 20 years of experience":
      // award
      return (
        <svg {...props} data-icon="award">
          <path d="m15.477 12.89 1.515 8.526a.5.5 0 0 1-.81.47l-3.58-2.687a1 1 0 0 0-1.197 0l-3.586 2.686a.5.5 0 0 1-.81-.469l1.514-8.526" />
          <circle cx="12" cy="8" r="6" />
        </svg>
      );
    case "trusted vendors":
      // handshake
      return (
        <svg {...props} data-icon="handshake">
          <path d="m11 17 2 2a1 1 0 1 0 3-3" />
          <path d="m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4" />
          <path d="m21 3 1 11h-2" />
          <path d="M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3" />
          <path d="M3 4h8" />
        </svg>
      );
    case "daily whatsapp updates and photographs":
    case "daily activity reports through whatsapp updates and photographs":
      // messages-square
      return (
        <svg {...props} data-icon="messages-square">
          <path d="M14 9a2 2 0 0 1-2 2H6l-4 4V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2z" />
          <path d="M18 9h2a2 2 0 0 1 2 2v11l-4-4h-6a2 2 0 0 1-2-2v-1" />
        </svg>
      );
    case "learning beyond classrooms":
      // book-open
      return (
        <svg {...props} data-icon="book-open">
          <path d="M12 7v14" />
          <path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z" />
        </svg>
      );
    case "female instructor with every group":
      // user-round-check
      return (
        <svg {...props} data-icon="user-round-check">
          <path d="M2 21a8 8 0 0 1 13.292-6" />
          <circle cx="10" cy="8" r="5" />
          <path d="m16 19 2 2 4-4" />
        </svg>
      );
    case "knowledge and values":
      // compass
      return (
        <svg {...props} data-icon="compass">
          <circle cx="12" cy="12" r="10" />
          <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
        </svg>
      );
    default:
      return (
        <svg {...props} data-icon="circle-check">
          <circle cx="12" cy="12" r="9" />
          <path d="M8.5 12.2l2.4 2.4 4.6-4.8" />
        </svg>
      );
  }
}

export function WhySection({ copy }: { copy: Sections }) {
  return (
    <section className="why-section section-space">
      <div className="container">
        <div className="why-header">
          <h2 className="display-h2">{copy.why.heading}</h2>
        </div>
        <ul className="why-grid">
          {copy.why.items.map((item, idx) => (
            <li key={item.id || `${idx}-${item.title}`} className="why-card">
              <span className="why-card-icon">
                <WhyIcon title={item.title} />
              </span>
              <div className="why-card-body">
                <p className="why-card-title">{item.title}</p>
                {item.description ? <p className="why-card-desc">{item.description}</p> : null}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function SafetySection({
  copy,
  safety
}: {
  copy: Sections;
  safety: Safety;
}) {
  const items = safety.filter((item) => item.placement === "safety");
  return (
    <div className="safety-wrapper">
      {/* Selective ridge transition into deep forest */}
      <svg
        className="ridge-divider ridge-to-forest"
        viewBox="0 0 1440 88"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M0 58 Q180 28 360 52 T720 34 T1080 54 T1440 24 V88 H0 Z"
          fill="#1B4535"
          fillOpacity="0.32"
        />
        <path
          d="M0 70 Q210 38 430 62 T860 44 T1240 60 L1440 42 V88 H0 Z"
          fill="#1B4535"
        />
      </svg>

      <section id="safety" className="safety-section section-space">
        <div className="container">
          <div className="safety-layout">
            <div className="safety-heading-col">
              <h2 className="display-h2 safety-h2">{copy.safetyHeading}</h2>
            </div>
            <ul className="safety-grid">
              {items.map((item, idx) => (
                <li
                  key={item.id}
                  className={idx === items.length - 1 ? "safety-item safety-item-wide" : "safety-item"}
                >
                  <span className="safety-icon">
                    <SafetyIcon id={item.id} />
                  </span>
                  <span className="safety-text">{item.text}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}

export function ParentSection({
  copy,
  safety
}: {
  copy: Sections;
  safety: Safety;
}) {
  const items = safety.filter((item) => item.placement === "parent").reverse();
  const updateItem = items.find((i) => i.id === "updates");
  const emergencyItem = items.find((i) => i.id === "emergency");

  return (
    <section className="parent-section section-space">
      <div className="container parent-grid">
        <div className="parent-copy">
          <h2 className="display-h2">{copy.parent.heading}</h2>
          <ul className="parent-features">
            {updateItem && (
              <li className="parent-feature">
                <span className="parent-feature-icon" aria-hidden="true">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                  </svg>
                </span>
                <div>
                  <h3>{copy.parent.reportLabel}</h3>
                  <p>{updateItem.text}</p>
                </div>
              </li>
            )}
            {emergencyItem && (
              <li className="parent-feature">
                <span className="parent-feature-icon" aria-hidden="true">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                  </svg>
                </span>
                <div>
                  <h3>{copy.parent.emergencyLabel}</h3>
                  <p>{emergencyItem.text}</p>
                </div>
              </li>
            )}
          </ul>
        </div>

        {/* Calm phone frame clearly labelled "Example" — no invented names, times, or quotes */}
        <div className="parent-phone-col">
          <div className="example-badge-row">
            <span className="example-badge">{copy.parent.exampleBadge}</span>
          </div>
          <figure className="phone-frame" aria-label={copy.parent.exampleCaption}>
            <div className="phone-notch" aria-hidden="true" />
            <div className="phone-header">
              <div className="phone-avatar" aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 19l6-9 4 5 3-4 5 8H3z" />
                </svg>
              </div>
              <div className="phone-header-text">
                <span className="phone-title">{copy.parent.channelTitle}</span>
                <span className="phone-sub">{copy.parent.photoLabel}</span>
              </div>
              <span className="phone-pill" aria-hidden="true">{copy.parent.exampleBadge}</span>
            </div>

            <div className="phone-chat" aria-hidden="true">
              {/* Abstract landscape photo grid illustration (no real/fake child photos) */}
              <div className="chat-bubble chat-bubble-media">
                <div className="chat-thumb-grid">
                  <div className="chat-thumb chat-thumb-main">
                    <svg viewBox="0 0 220 120" preserveAspectRatio="xMidYMid slice">
                      <rect width="220" height="120" fill="#d5e9e8" />
                      <circle cx="170" cy="30" r="14" fill="#f3ebd2" />
                      <path d="M0 86 L45 48 L92 78 L142 36 L190 70 L220 56 V120 H0 Z" fill="#4f837d" />
                      <path d="M0 98 Q60 76 118 92 T220 82 V120 H0 Z" fill="#1b4535" />
                    </svg>
                  </div>
                  <div className="chat-thumb">
                    <svg viewBox="0 0 110 80" preserveAspectRatio="xMidYMid slice">
                      <rect width="110" height="80" fill="#e6e1d3" />
                      <path d="M0 54 L36 28 L72 48 L110 24 V80 H0 Z" fill="#8b7d5e" />
                      <path d="M0 64 Q45 50 110 60 V80 H0 Z" fill="#415239" />
                    </svg>
                  </div>
                  <div className="chat-thumb">
                    <svg viewBox="0 0 110 80" preserveAspectRatio="xMidYMid slice">
                      <rect width="110" height="80" fill="#dce9ed" />
                      <path d="M0 46 L28 32 L68 50 L110 28 V80 H0 Z" fill="#5e8794" />
                      <path d="M0 60 Q55 46 110 58 V80 H0 Z" fill="#214b52" />
                    </svg>
                  </div>
                </div>
                <div className="chat-skeleton-group">
                  <span className="chat-line chat-line-lg" />
                  <span className="chat-line chat-line-md" />
                </div>
              </div>

              <div className="chat-bubble chat-bubble-note">
                <span className="chat-line chat-line-xl" />
                <span className="chat-line chat-line-lg" />
                <span className="chat-line chat-line-sm" />
              </div>

              <div className="chat-bubble chat-bubble-short">
                <span className="chat-line chat-line-md" />
              </div>
            </div>

            <figcaption className="phone-caption">
              {copy.parent.exampleCaption}
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
