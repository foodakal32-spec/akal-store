/**
 * The AKAL seal with a thin gold ring, no white backing. The ring is fitted to the disc itself
 * (it sits slightly low in the image file), so nothing shows between them. Size it with a width class.
 */
export default function LogoBadge({ className = "", alt = "" }: { className?: string; alt?: string }) {
  return (
    <div className={`relative aspect-[1052/1032] overflow-hidden rounded-full shadow-[0_0_0_3px_#C6A664,0_16px_30px_rgba(0,0,0,0.35)] ${className}`}>
      <img src="/assets/logo.png.png" alt={alt} loading="lazy" className="absolute left-[-1.33%] top-[-3.68%] w-[102.66%] max-w-none" />
    </div>
  );
}
