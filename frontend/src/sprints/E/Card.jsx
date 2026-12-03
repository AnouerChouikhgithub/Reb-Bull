import ResponsiveImage from './ResponsiveImage';

function PlayGlyph() {
  return (
    <span className="card__play" aria-hidden="true">
      <svg viewBox="0 0 24 24" focusable="false">
        <path d="M8 5.5v13l10.5-6.5z" />
      </svg>
    </span>
  );
}

/**
 * Shared editorial card. Variants only change the media block and the meta
 * line; the interaction rule is the same everywhere:
 *   href      → overlay <a>
 *   onSelect  → overlay <button> (opens a dialog)
 *   neither   → static card
 *
 * The action is an absolutely positioned overlay labelled by the card title,
 * not a wrapper: a <button> may only contain phrasing content, so headings and
 * paragraphs stay outside it.
 */
export default function Card({
  variant = 'story',
  eyebrow,
  title,
  excerpt,
  meta,
  badge,
  image,
  imageAlt = '',
  imageSizes,
  date,
  monogram,
  href,
  onSelect,
}) {
  const interactive = Boolean(href || onSelect);

  return (
    <article className={`card card--${variant}${interactive ? ' is-interactive' : ''}`}>
      {href && <a className="card__hit" href={href} aria-label={title} />}
      {!href && onSelect && (
        <button
          type="button"
          className="card__hit"
          onClick={onSelect}
          aria-haspopup="dialog"
          aria-label={title}
        />
      )}

      {image && (
        <div className="card__media">
          <ResponsiveImage image={image} alt={imageAlt} sizes={imageSizes} />
          {variant === 'video' && <PlayGlyph />}
        </div>
      )}

      {variant === 'athlete' && monogram && (
        <p className="card__monogram" aria-hidden="true">{monogram}</p>
      )}

      {date && (
        <p className="card__date">
          <span className="card__date-day">{date.day}</span>
          <span className="card__date-month">{date.month}</span>
        </p>
      )}

      <div className="card__body">
        {eyebrow && <p className="card__eyebrow">{eyebrow}</p>}
        <h3 className="card__title">{title}</h3>
        {excerpt && <p className="card__excerpt">{excerpt}</p>}
        {(meta || badge) && (
          <p className="card__foot">
            {meta && <span>{meta}</span>}
            {badge && <span className="card__badge">{badge}</span>}
          </p>
        )}
      </div>
    </article>
  );
}
