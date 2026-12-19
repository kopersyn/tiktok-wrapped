/** The maker's watermark. It's on every slide, every exported image and every page. */
export const MAKER = 'kopersyn'

export const Credit = ({ className = '' }: { className?: string }) => (
  <a href={`https://github.com/${MAKER}`} target="_blank" rel="noreferrer" className={`regular inline-flex min-h-11 items-center text-lg no-underline underline-offset-4 hover:underline ${className}`}>by {MAKER}</a>
)
