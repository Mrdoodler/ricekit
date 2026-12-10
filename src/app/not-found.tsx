import Link from 'next/link'

export default function NotFound () {
  return (
    <section className="page">
      <h1><span className="ps">❯</span> 404</h1>
      <p><span style={{ color: 'var(--c1)' }}>zsh: no such file or directory</span></p>
      <p className="dim"><Link href="/">cd ~</Link></p>
    </section>
  )
}
