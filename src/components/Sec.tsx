/** A section headed like a shell command: ~/ricekit ❯ <cmd> <note> */
export default function Sec ({ id, cmd, note, lede, children, h1 }: { id?: string; cmd: string; note?: string; lede?: React.ReactNode; children: React.ReactNode; h1?: boolean }) {
  const H = h1 ? 'h1' : 'h2'
  return (
    <section id={id} className="sec">
      <H><span className="ps">~/ricekit ❯</span> {cmd} {note ? <span className="dim">{note}</span> : null}</H>
      {lede ? <p className="lede">{lede}</p> : null}
      {children}
    </section>
  )
}
