/** Original diagrams, all in page space. Geometric conventions and limits
 * in data/worldviews3.ts. No tracing, modern land mask or inference engine. */
type Options = { cs: boolean; variant: boolean }
const ink = '#573f26', red = '#a64125', water = '#28616c'

function Cloak({cs, variant}: Options) {
  return <>
    <rect x="28" y="46" width="744" height="398" fill="var(--wv-paper)" stroke={ink} strokeWidth="3" />
    {!variant && <path d="M28 243 Q166 58 365 46 Q597 63 772 243 Q628 436 365 444 Q147 414 28 243Z"
      fill="#d2af72" stroke={red} strokeWidth="4" strokeDasharray="9 7" />}
    <g fill="none" stroke={ink} strokeWidth="4">
      <path d="M28 243H772" />
      <path d="M365 46V444" strokeDasharray="4 7" />
      <path d="M365 218H390V243" strokeWidth="2"/>
    </g>
    <g fill={red}>{[86,209,310,422,546].map(x=><circle key={x} cx={x} cy="243" r="7"/>)}</g>
    <g>
      <text x="92" y="215">{cs ? 'Sloupy' : 'Pillars'}</text>
      <text x="192" y="283">{cs ? 'Sicílie' : 'Sicily'}</text>
      <text x="306" y="187">{cs ? 'Rhodos' : 'Rhodes'}</text>
      <text x="427" y="283">Issus</text><text x="543" y="215">Taurus</text>
      <text x="672" y="283">{cs ? 'Východní moře' : 'Eastern Sea'}</text>
      <text x="410" y="345">{cs ? 'Nil' : 'Nile'}</text>
    </g>
  </>
}

function Tripartite({cs, variant}: Options) {
  // East on top becomes east on the right, with labels kept upright.
  const label = (x:number,y:number,name:string,water=false) =>
    <text className={water ? 'wv-water-label' : ''} x={x} y={y}
      transform={variant ? 'rotate(-90 '+x+' '+y+')' : undefined}>{name}</text>
  return <g transform={variant ? 'rotate(90 320 320)' : undefined}>
    <circle cx="320" cy="320" r="301" className="wv-sea"/>
    <circle cx="320" cy="320" r="258" className="wv-land"/>
    <g stroke={water} strokeWidth="26" fill="none"><path d="M59 320H581M320 318V581"/></g>
    <circle cx="320" cy="320" r="285" fill="none" stroke="#fff4c2" strokeWidth="4" strokeDasharray="2 12"/>
    {label(320,108,cs ? 'Východ' : 'East')}
    {label(320,233,cs ? 'Asie' : 'Asia')}
    {label(196,431,cs ? 'Evropa' : 'Europe')}
    {label(449,431,cs ? 'Afrika' : 'Africa')}
    {label(104,327,'Don',true)}
    {label(527,327,cs ? 'Nil' : 'Nile',true)}
    <text transform="translate(320 378) rotate(-90)" y="8" className="wv-water-label">
      {cs ? 'Moře' : 'Sea'}</text>
  </g>
}

function Rivers({cs, variant}: Options) {
  return <>
    <rect x="24" y="9" width="592" height="592" fill="#534938" rx="8"/>
    <rect x="40" y="25" width="560" height="560" className="wv-land"/>
    {!variant && <g className="wv-grid">{Array.from({length:15},(_,i)=>
      <path key={i} d={'M40 '+(25+i*40)+'h560M'+(40+i*40)+' 25v560'} />)}</g>}
    <path d="M600 25V585H286L290 547L378 520L456 492L520 454L537 400L504 362L537 336L493 274L523 241L538 202L475 212L450 178L479 152L512 171L541 126L559 69Z"
      fill={water} stroke={ink} strokeWidth="2"/>
    <g stroke={water} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path strokeWidth="8" d="M91 245Q123 276 163 252T229 168Q230 105 283 114T343 134L329 227Q315 270 383 258L423 224L485 213
        M86 282Q127 274 137 339T212 405L237 366Q273 332 299 337L356 360Q425 349 452 373L510 357"/>
      <path strokeWidth="3" d="M207 260L268 261L325 251M235 299L302 322L345 356M400 439L401 365M341 364L338 467M257 351L220 317L190 292"/>
      <g fill={water}><ellipse cx="339" cy="389" rx="17" ry="12"/><ellipse cx="403" cy="395" rx="11" ry="22"/></g>
    </g>
    <text x="248" y="211">{cs ? 'Žlutá řeka' : 'Yellow River'}</text>
    <text x="241" y="462">{cs ? 'Jang-c’-ťiang' : 'Yangtze'}</text>
  </>
}

function Nasaw({variant}: Options) {
  const others = [[217,128],[352,79],[520,134],[600,247],[464,396],[256,389]]
  return <>
    <rect x="18" y="29" width="764" height="432" fill="var(--wv-paper)" stroke={ink} strokeWidth="2" rx="22"/>
    {!variant && <g stroke={ink} strokeWidth="4" strokeLinecap="round" fill="none">
      <path d="M85 260L399 236" stroke={red} strokeWidth="8"/>
      {others.map(([x,y])=><path key={x} d={'M399 236L'+x+' '+y} strokeDasharray="9 8"/>)}
      <path d="M600 247L719 227" strokeDasharray="9 8"/>
    </g>}
    <g fill="#e1bd7c" stroke={ink} strokeWidth="4">
      {others.map(([x,y])=><circle key={x} cx={x} cy={y} r="29"/>)}
      <circle cx="399" cy="236" r="80" fill="#f3d9a2"/>
      <circle cx="399" cy="236" r="72" stroke={red} strokeWidth="1.8"/>
      <rect x="43" y="218" width="84" height="84"/><rect x="677" y="185" width="84" height="84"/>
    </g>
    <text x="399" y="288">Nasaw</text>
    <text x="105" y="340">Charlestown</text><text x="713" y="305">Virginia</text>
  </>
}

function Bamum({cs, variant}: Options) {
  return <g transform={variant ? 'rotate(180 320 320)' : undefined}>
    <rect x="22" y="22" width="596" height="596" className="wv-land" rx="10"/>
    <rect x="34" y="34" width="572" height="572" stroke={red} fill="none" strokeWidth="7" strokeDasharray="3 7"/>
    {[219,179].map((r,k)=><path key={k} d={Array.from({length:181},(_,i)=>{
      const a=i*Math.PI/90, b=r+Math.sin(9*a+k)*7+Math.sin(19*a)*3
      return (i===0?'M':'L')+(320+b*Math.cos(a))+' '+(320+b*Math.sin(a))
    }).join('')+'Z'} stroke={water} strokeWidth={8-k*3} fill="none" />)}
    {Array.from({length:14},(_,i)=><g key={i} transform={'rotate('+(i*360/14)+' 320 320)'}>
      <path d="M320 239V128" stroke={ink} strokeWidth="3"/>
      <circle cx="320" cy="127" r="7" fill={ink}/>
    </g>)}
    <circle cx="320" cy="320" r="91" fill="#ecc472" stroke={ink} strokeWidth="6"/>
    <circle cx="320" cy="320" r="82" fill="none" stroke={red} strokeWidth="6" strokeDasharray="8 5"/>
    <text x="320" y="372" transform={variant ? 'rotate(180 320 363)' : undefined}>Fumban</text>
    {[67,573].map((x,i)=><g key={x}>
      <circle cx={x} cy="320" r="25" fill={red} stroke={ink} strokeWidth="4"/>
      <path d={'M'+(x-22)+' 320h44'} stroke="#fff6c8" strokeWidth="6"/>
      <text x={x} y="265" transform={variant ? 'rotate(180 '+x+' 257)' : undefined}>{i ? cs ? 'Z' : 'W' : cs ? 'V' : 'E'}</text>
    </g>)}
  </g>
}

function Mattang({variant}: Options) {
  return <>
    <rect x="22" y="22" width="596" height="596" rx="28" fill="#164751" stroke="#678f92" strokeWidth="2"/>
    <path d="M110 75V565M530 75V565M75 110H565M75 530H565" stroke="#d4b273" fill="none" strokeWidth="12"/>
    {[0,45,90,135].map((angle,i)=><g key={angle} transform={'rotate('+angle+' 320 320)'} opacity={variant && i ? .12 : 1}>
      <path d="M110 110Q320 434 530 110M110 530Q320 206 530 530"
        stroke={i ? '#cfa96c' : '#ffe5a0'} strokeWidth={i ? 7 : 10} fill="none" strokeLinecap="round"/>
    </g>)}
    {[[110,110],[530,110],[110,530],[530,530]].map(([x,y])=>
      <path key={x+'-'+y} d={'M'+(x-11)+' '+(y-11)+'l22 22m0 -22l-22 22'} stroke="#f8efd9" strokeWidth="6"/>)}
    <ellipse cx="320" cy="320" rx="24" ry="32" fill="#fff5da" stroke="#d8ae6e" strokeWidth="4"/>
    <path d="M320 298Q306 320 320 342Q334 320 320 298" fill={ink}/>
  </>
}

export const sketches = { strabo:Cloak, tripartite:Tripartite, yuji:Rivers, catawba:Nasaw, bamum:Bamum, mattang:Mattang }
