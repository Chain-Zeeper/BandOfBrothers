export default function ImagePlaceholder({ className = "", label = "Image", style }: { className?: string; label?: string; style?: React.CSSProperties }) {
  return <div aria-label={`${label} placeholder`} style={style} className={`image-placeholder ${className}`}><span>{label}</span></div>;
}
