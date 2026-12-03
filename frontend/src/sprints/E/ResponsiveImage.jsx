/**
 * One <img> per photo: no <picture> wrapper, no runtime probing.
 * The intrinsic width/height reserve the box, so nothing shifts while the
 * file decodes. Only the hero opts out of lazy loading.
 */
export default function ResponsiveImage({ image, alt, sizes, priority = false, className = '' }) {
  return (
    <img
      className={className}
      src={image.src}
      srcSet={image.srcSet}
      sizes={sizes}
      width={image.width}
      height={image.height}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
    />
  );
}
