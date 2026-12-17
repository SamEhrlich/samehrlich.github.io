import React from 'react';
import './resources.css';
import './about.css';
import {
  DRAFT,
  PROFILE,
  SOCIALS,
  RESUME_URL,
  MEDIA,
  PORTFOLIO,
  SHOW_PORTFOLIO,
  RESUME_EXPERIENCE,
  RESUME_EDUCATION,
  RESUME_PROJECTS,
  RESUME_SKILLS,
  type Entry,
  type RichText,
  type Bullet,
} from './aboutContent';
import { Icon, type IconName } from './icons';

const initials = PROFILE.name
  .split(' ')
  .map((part) => part[0])
  .join('');

/** Draft-only marker naming the export to fill in. Renders nothing once DRAFT is false. */
const Slot: React.FC<{ label: string; source: string; hint?: string }> = ({
  label,
  source,
  hint,
}) => (
  <div className="about-slot">
    <span className="about-slot-label">{label}</span>
    <code className="about-slot-source">{source}</code>
    {hint && <span className="about-slot-hint">{hint}</span>}
  </div>
);

// Must match `scroll-margin-top` on .resources-section in resources.css — see App.tsx.
const SECTION_ANCHOR_OFFSET = 72;

const SECTIONS = [
  { id: 'media', label: 'In the Media' },
  ...(SHOW_PORTFOLIO ? [{ id: 'portfolio', label: 'Portfolio' }] : []),
];

/** Socials worth prompting for; ghosted in the link row until they are added. */
const SUGGESTED_SOCIALS: { label: string; icon: IconName }[] = [
  { label: 'X', icon: 'x' },
  { label: 'LinkedIn', icon: 'linkedin' },
  { label: 'Email', icon: 'email' },
];

/** Renders a run of text whose links sit mid-sentence. */
const Rich: React.FC<{ parts: RichText }> = ({ parts }) => (
  <>
    {parts.map((part, i) =>
      typeof part === 'string' ? (
        part
      ) : (
        <a key={i} href={part.url} target="_blank" rel="noreferrer">
          {part.text}
        </a>
      )
    )}
  </>
);

const Bullets: React.FC<{ bullets: Bullet[] }> = ({ bullets }) => (
  <ul className="resume-bullets">
    {bullets.map((bullet, i) => (
      <li key={i}>
        <Rich parts={bullet.text} />
        {bullet.sub && (
          <ul className="resume-bullets resume-bullets--sub">
            {bullet.sub.map((line, j) => (
              <li key={j}>
                <Rich parts={line} />
              </li>
            ))}
          </ul>
        )}
      </li>
    ))}
  </ul>
);

const EntrySection: React.FC<{
  id: string;
  title: string;
  entries: Entry[];
  source: string;
  hint: string;
}> = ({ id, title, entries, source, hint }) => {
  if (entries.length === 0 && !DRAFT) return null;
  return (
    <section className="resources-section" id={id}>
      <div className="resources-section-header">
        <h2>{title}</h2>
      </div>
      {entries.length > 0 ? (
        <div className="resources-items-grid about-entry-grid">
          {entries.map((entry) => (
            <article className="resources-item-card about-entry-card" key={entry.url}>
              <div className="resources-item-media about-entry-media">
                {entry.logo ? (
                  <img src={entry.logo} alt="" loading="lazy" />
                ) : (
                  entry.icon && <Icon name={entry.icon} size={20} />
                )}
              </div>
              <div className="resources-item-content">
                <h3>
                  <a
                    className="resources-item-title-link"
                    href={entry.url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {entry.title}
                  </a>
                </h3>
                {(entry.source || entry.date) && (
                  <p className="resources-item-author">
                    {[entry.source, entry.date].filter(Boolean).join(' · ')}
                  </p>
                )}
                {entry.summary && <p className="resources-item-summary">{entry.summary}</p>}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <Slot label={`${title} entries`} source={source} hint={hint} />
      )}
    </section>
  );
};

const AboutPage: React.FC = () => {
  const [activeSection, setActiveSection] = React.useState(SECTIONS[0].id);
  // The resume stays off the page until asked for; nobody lands on About and reads it by
  // default. Opening scrolls to it, closing returns focus to the button that opened it.
  const [isResumeOpen, setIsResumeOpen] = React.useState(false);

  React.useEffect(() => {
    const syncActiveSection = () => {
      const passed = SECTIONS.filter(
        (section) =>
          document.getElementById(section.id)!.getBoundingClientRect().top <=
          SECTION_ANCHOR_OFFSET + 8
      );
      setActiveSection(passed.length > 0 ? passed[passed.length - 1].id : SECTIONS[0].id);
    };
    syncActiveSection();
    window.addEventListener('scroll', syncActiveSection, { passive: true });
    return () => window.removeEventListener('scroll', syncActiveSection);
  }, []);

  React.useEffect(() => {
    const observer = new IntersectionObserver(
      (entries, self) => {
        entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
          .forEach((entry, indexInBatch) => {
            window.setTimeout(
              () => entry.target.classList.add('is-revealed'),
              Math.min(indexInBatch, 10) * 45
            );
            self.unobserve(entry.target);
          });
      },
      { rootMargin: '0px 0px -6% 0px' }
    );
    document
      .querySelectorAll(
        '.resources-section-header, .resources-item-card, .about-prose p, .about-slot'
      )
      .forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [isResumeOpen]);

  React.useEffect(() => {
    if (!isResumeOpen) return;
    // scroll-margin-top on .resources-section puts this at the same offset a nav anchor lands on.
    document.getElementById('resume')!.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [isResumeOpen]);

  const missingSocials = SUGGESTED_SOCIALS.filter(
    (suggestion) => !SOCIALS.some((social) => social.icon === suggestion.icon)
  );

  return (
    <div
      className={`resources-page about-page${SECTIONS.length > 1 ? ' has-section-nav' : ''}`}
    >
      <nav className="about-viewswitch">
        <a className="about-viewswitch-link" href="/">
          Resources
        </a>
        <span className="about-viewswitch-link is-current" aria-current="page">
          About
        </span>
      </nav>

      {DRAFT && (
        <p className="about-draft-banner">
          Draft mode — labelled slots below show what to fill in. Set{' '}
          <code>DRAFT = false</code> in <code>src/aboutContent.ts</code> to hide them before
          publishing.
        </p>
      )}

      <header className="about-hero">
        <div className={`about-hero-media${PROFILE.headshot ? '' : ' is-empty'}`}>
          {PROFILE.headshot ? (
            <img src={PROFILE.headshot} alt={PROFILE.name} />
          ) : (
            <span className="about-hero-initials">{initials}</span>
          )}
        </div>
        {DRAFT && !PROFILE.headshot && (
          <Slot
            label="Headshot"
            source="PROFILE.headshot"
            hint="Drop the image in src/assets/ and import it"
          />
        )}

        <h1 className="about-name">{PROFILE.name}</h1>

        {PROFILE.focus.length > 0 && (
          <p className="about-focus">{PROFILE.focus.join(' · ')}</p>
        )}

        {PROFILE.tagline ? (
          <p className="about-tagline">{PROFILE.tagline}</p>
        ) : (
          DRAFT && (
            <Slot
              label="Tagline"
              source="PROFILE.tagline"
              hint="One line under your name — role and where"
            />
          )
        )}

        <div className="about-links">
          {SOCIALS.map((social) => (
            <a
              className="about-icon-link"
              key={social.url}
              href={social.url}
              title={social.label}
              aria-label={social.label}
              target={social.url.startsWith('http') ? '_blank' : undefined}
              rel={social.url.startsWith('http') ? 'noreferrer' : undefined}
            >
              <Icon name={social.icon} />
            </a>
          ))}
          {DRAFT &&
            missingSocials.map((suggestion) => (
              <span
                className="about-icon-link is-ghost"
                key={suggestion.icon}
                title={`Add ${suggestion.label} to SOCIALS`}
                aria-hidden="true"
              >
                <Icon name={suggestion.icon} />
              </span>
            ))}
          {RESUME_URL ? (
            <button
              className="about-cta"
              onClick={() => setIsResumeOpen((open) => !open)}
              aria-expanded={isResumeOpen}
              aria-controls="resume"
            >
              <Icon name="resume" />
              {isResumeOpen ? 'Hide resume' : 'Resume'}
            </button>
          ) : (
            DRAFT && (
              <span className="about-cta is-ghost" aria-hidden="true">
                <Icon name="resume" />
                Resume
              </span>
            )
          )}
        </div>
        {DRAFT && missingSocials.length > 0 && (
          <Slot
            label="Social links"
            source="SOCIALS"
            hint={`Ghosted above: ${missingSocials.map((s) => s.label).join(', ')}`}
          />
        )}
        {DRAFT && !RESUME_URL && (
          <Slot
            label="Resume"
            source="RESUME_URL"
            hint="Put the PDF in public/ and point here, e.g. '/resume.pdf'"
          />
        )}
      </header>

      {SECTIONS.length > 1 && (
      <nav className="resources-nav">
        {SECTIONS.map((section) => (
          <a
            className={`resources-nav-button${activeSection === section.id ? ' is-active' : ''}`}
            key={section.id}
            href={`#${section.id}`}
          >
            {section.label}
          </a>
        ))}
      </nav>
      )}

      <EntrySection
        id="media"
        title="In the Media"
        entries={MEDIA}
        source="MEDIA"
        hint="{ title, url, source?, date?, summary? } — podcasts, interviews, articles"
      />

      {isResumeOpen && (
      <section className="resources-section" id="resume">
        <div className="resources-section-header resume-header">
          <h2>Resume</h2>
          <a className="about-cta resume-download" href={RESUME_URL} download="SamEhrlichResume.pdf">
            <Icon name="resume" />
            Download PDF
          </a>
        </div>

        <div className="resume-body">
          <h3 className="resume-group">Experience</h3>
          {RESUME_EXPERIENCE.map((role) => (
            <div className="resume-item" key={role.org}>
              <div className="resume-item-head">
                <span className="resume-org">{role.org}</span>
                <span className="resume-dates">{role.dates}</span>
              </div>
              {role.positions.map((position) =>
                position.dates ? (
                  <div className="resume-degree" key={position.title}>
                    <div className="resume-item-head">
                      <span className="resume-role">{position.title}</span>
                      <span className="resume-dates">{position.dates}</span>
                    </div>
                    <Bullets bullets={position.bullets} />
                  </div>
                ) : (
                  <React.Fragment key={position.title}>
                    <p className="resume-role">{position.title}</p>
                    <Bullets bullets={position.bullets} />
                  </React.Fragment>
                ),
              )}
            </div>
          ))}

          <h3 className="resume-group">Education</h3>
          <div className="resume-item">
            <div className="resume-item-head">
              <span className="resume-org">{RESUME_EDUCATION.school}</span>
            </div>
            {RESUME_EDUCATION.degrees.map((degree) => (
              <div className="resume-degree" key={degree.degree}>
                <div className="resume-item-head">
                  <span className="resume-role">{degree.degree}</span>
                  <span className="resume-dates">{degree.dates}</span>
                </div>
                {degree.detail && <p className="resume-detail">{degree.detail}</p>}
              </div>
            ))}
          </div>

          <h3 className="resume-group">Projects</h3>
          <div className="resume-item">
            <Bullets bullets={RESUME_PROJECTS} />
          </div>

          <h3 className="resume-group">Technical Skills</h3>
          <div className="resume-item">
            {RESUME_SKILLS.map((skill) => (
              <p className="resume-detail" key={skill.label}>
                <span className="resume-skill-label">{skill.label}:</span>{' '}
                <Rich parts={skill.body} />
              </p>
            ))}
          </div>
        </div>
      </section>
      )}

      {SHOW_PORTFOLIO && (
        <EntrySection
          id="portfolio"
          title="Portfolio"
          entries={PORTFOLIO}
          source="PORTFOLIO"
          hint="{ title, url, source?, date?, summary?, logo?, icon? } — work samples"
        />
      )}
    </div>
  );
};

export default AboutPage;
