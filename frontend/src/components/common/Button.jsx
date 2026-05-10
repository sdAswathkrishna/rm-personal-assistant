const variants = {
  primary: 'bg-accent text-white border-accent',
  secondary: 'bg-transparent text-text-secondary border-border-dim',
  danger: 'bg-transparent text-tag-risk border-[rgba(181,67,42,0.3)]',
}

export default function Button({ variant = 'secondary', children, onClick, className = '', disabled = false }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`px-[15px] py-[7px] text-[11px] font-semibold rounded-md border tracking-wide transition-opacity hover:opacity-85 disabled:opacity-40 ${variants[variant]} ${className}`}
    >
      {children}
    </button>
  )
}
