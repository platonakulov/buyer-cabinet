import { useId } from 'react'

// The same pipe profile is reused for the barrel, socket and sealing rings.
const stops = [
  [0, '#bd5024'], [0.11, '#f88546'], [0.25, '#ffb373'], [0.36, '#ff904b'],
  [0.59, '#e5652b'], [0.9, '#a93a16'], [1, '#cb572d'],
] as const

export function ProductArt({ id }: { id: number }) {
  const prefix = useId()
  const paint = (name: string) => `url(#${prefix}-${name})`
  const outline = id === 10

  function barrel(length: number, radius: number, start = 0) {
    const cap = `a${radius * 0.47} ${radius} 0 0 1 0 ${2 * radius}`
    return <path d={`M${start} ${-radius} h${length} ${cap} h${-length} Z`}
      fill={outline ? '#f4f6fa' : paint('pvc')} />
  }

  function socket(r: number, closed = false) {
    return <g>
      {barrel(0.99 * r, 1.09 * r)}
      {barrel(0.52 * r, 1.18 * r)}
      <ellipse rx={r * 0.56} ry={r * 1.18} fill={outline ? 'none' : '#fb9556'} />
      {!outline && <>
        <ellipse rx={r * 0.49} ry={r * 1.055} fill={closed ? paint('cap') : paint('inside')}
          stroke="#ffbd83" strokeWidth=".65" />
        {!closed && <path d={`M-1 ${-r * 0.99} a${0.43 * r} ${r} 0 0 1 0 ${1.98 * r}`}
          fill="none" stroke="#412016" strokeWidth={0.13 * r} opacity=".84" />}
      </>}
    </g>
  }

  function straight(length: number, radius: number, angle: number) {
    return <g transform={`translate(50 50) rotate(${angle}) translate(${-length / 2} 0)`}>
      {barrel(length, radius)}
      {id === 6 && barrel(8, radius * 1.13, length - 8)}
      {socket(radius, id === 7)}
    </g>
  }

  function elbow(angle: number) {
    // A circular sweep joins the two straight sections tangentially.
    const a = angle * Math.PI / 180
    const end = (r: number) => `${24 + r * Math.sin(a)} ${r * Math.cos(a) - 24}`
    return <g transform={angle === 45 ? 'translate(15 70) rotate(-11)' : 'translate(15 72) rotate(6)'}>
      <g transform={`translate(${end(24)}) rotate(${-angle})`}>{barrel(26, 17, -0.5)}</g>
      <path d={`M23.5 -17 H24 A7 7 0 0 0 ${end(7)} L${end(41)} A41 41 0 0 1 24 17 H23.5Z`}
        fill={paint('bend')} />
      <path d="M0 -17H24V17H0Z" fill={paint('pvc')} />
      {socket(17)}
    </g>
  }

  function tee() {
    return <g transform="translate(51 59) rotate(-18)" stroke={outline ? '#8897ab' : 'none'}
      strokeWidth="2.4" strokeDasharray="5 3">
      <g transform="rotate(45) translate(-45 0)">
        {barrel(45, outline ? 10 : 13)}
        {socket(outline ? 10 : 13)}
      </g>
      <g transform="translate(-39 0)">
        {barrel(78, outline ? 15 : 13)}
        {socket(outline ? 15 : 13)}
      </g>
    </g>
  }

  function valve() {
    return <g transform="translate(50 56) rotate(-18)">
      {barrel(46, 14, -5)}
      <path fill="#a63c19" d="M-23 -19H22V18L5 26H-23Z" />
      <path fill="#db6028" d="M-23 -19L-6 -11V26L-23 18Z" />
      <path fill="#ed7033" d="M-6 -11H23V18L-6 26Z" />
      <g transform="translate(-39 0)">{barrel(18, 14)}{socket(14)}</g>
      <path fill="#a23e1c" d="M-28 -26H28V-16L-8 -7L-28 -16Z" />
      <path fill="#ff9657" d="M-28 -26L12 -35L28 -26L-8 -15Z" />
      <path stroke="#4b3831" strokeWidth="3" strokeLinecap="round" d="M-19 -25h1M-7 -20h1M18 -26h1M10 -31h1" />
      <path fill="#34383d" d="M-6 -27V-39L12 -42V-34L2 -32V-26Z" />
    </g>
  }

  function shape() {
    switch (id) {
      case 1: return straight(99, 12, -38)
      case 2: return straight(84, 14, -32)
      case 3: return elbow(45)
      case 4: return elbow(87)
      case 5: case 10: return tee()
      case 6: return straight(54, 22, -32)
      case 7: return straight(28, 26, -28)
      case 8: return straight(86, 18, -39)
      case 9: return valve()
    }
  }

  return <svg viewBox="0 0 100 100" width="46" height="46" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={prefix + '-pvc'} x1="0" y1="0" x2="0" y2="1">
        {stops.map(([offset, color]) => <stop key={color} stopColor={color} offset={offset} />)}
      </linearGradient>
      <radialGradient id={prefix + '-bend'} gradientUnits="userSpaceOnUse" cx="24" cy="-24" r="41">
        {stops.map(([offset, color]) => <stop key={color} stopColor={color} offset={(7 + 34 * offset) / 41} />)}
      </radialGradient>
      <linearGradient id={prefix + '-inside'} x1="0" y1="1" x2=".65" y2=".25">
        <stop stopColor="#e88149" /><stop offset=".5" stopColor="#843412" /><stop offset="1" stopColor="#3c1b13" />
      </linearGradient>
      <linearGradient id={prefix + '-cap'} x1="0" y1="0" x2=".42" y2="1">
        <stop stopColor="#ffae71" /><stop offset="1" stopColor="#e86b34" />
      </linearGradient>
      <radialGradient id={prefix + '-shadow'}>
        <stop stopColor="#843714" stopOpacity=".22" /><stop offset="1" stopColor="#843714" stopOpacity="0" />
      </radialGradient>
    </defs>
    {!outline && <ellipse cx="46" cy={id === 1 || id === 8 ? 89 : 81} rx="41" ry="9" fill={paint('shadow')} />}
    {shape()}
  </svg>
}
