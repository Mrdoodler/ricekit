/** Shows markup built by lib/preview.ts (all text in it is escaped there). */
export default function Html ({ html, className }: { html: string; className?: string }) {
  return <div className={className} style={className ? undefined : { display: 'contents' }} dangerouslySetInnerHTML={{ __html: html }} />
}
