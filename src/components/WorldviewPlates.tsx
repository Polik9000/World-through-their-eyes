import { useId } from 'react'
import type { Lang } from '../i18n'
import type { PlateId } from '../lib/worldview'

// All paths use the plate's private page coordinates. These editorial diagrams
// show selected relations. Never convert a vertex here into longitude/latitude.
function Babylon({ cs }: { cs: boolean }) {
  return <>
    <circle className="wv-sea" cx="320" cy="310" r="217" />
    <circle className="wv-land" cx="320" cy="310" r="169" />
    <g className="wv-conjecture">
      {Array.from({ length: 8 }, (_, i) =>
        <path key={i} transform={'rotate(' + i * 45 + ' 320 310)'} d="M259 102 L320 20 L381 102" />)}
    </g>
    <g className="wv-river">
      <path d="M250 166 L311 341 L300 422 L325 466 L358 423 L344 347 L285 154" />
      <path d="M277 357 Q237 327 197 370 L215 389 L262 377 L298 386 L339 365" />
    </g>
    <g className="wv-land" fill="none">
      <rect x="218" y="238" width="207" height="48" transform="rotate(-5 320 260)" />
      <path d="M208 185 L254 158 L282 166 L250 200Z" />
      {[[210,311],[242,425],[343,200],[395,310],[445,254],[409,376]].map(([x,y]) =>
        <circle key={x} cx={x} cy={y} r={13} />)}
    </g>
    <text className="wv-water-label" x="320" y="510">{cs ? 'Slané moře' : 'Salt sea'}</text>
  </>
}

function Idrisi({ cs }: { cs: boolean }) {
  return <>
    <circle className="wv-sea" cx="320" cy="310" r="286"/>
    <path className="wv-land" d="M83 253 Q101 148 193 102 Q285 48 380 73 Q510 101 557 245 L553 281
      L528 310 L516 343 L493 348 L475 333 L453 339 L440 325 L410 326 L395 307 L367 299 L366 326
      L384 355 L406 375 L453 365 L467 375 L499 366 L540 349 L569 362 L558 395 L536 404
      L533 426 L521 441 L500 442 L481 427 L468 448 L454 450 L473 486 L460 499 L447 475
      L436 477 L440 508 L427 522 L402 510 L395 527 L350 552 L305 549 L277 540 L259 549
      Q201 531 183 505 L178 474 L155 461 L145 433 L120 430 L116 404 L97 390 L90 354
      L111 329 L135 335 L150 310 L169 326 L189 314 L203 342 L226 307 L252 295
      L280 315 L310 315 L302 303 L287 294 L315 278 L357 305 L319 263 L293 257
      L273 270 L260 253 L230 251 L203 222 L183 223 L169 202 L139 207 L118 244 Z"/>
    <g className="wv-river">
      <path d="M371 308 Q399 287 391 269 T400 222 Q378 203 381 170 L363 155 M398 223 L430 181 L423 155" />
      <path d="M387 259 Q437 243 463 252 Q501 270 525 247 M389 275 Q416 298 414 319" />
      <path d="M170 413 Q224 392 246 411 T283 387 M292 441 L285 418 L306 402 M465 417 L495 427" />
      <ellipse cx="273" cy="405" rx="20" ry="31" />
      <path d="M383 378 Q405 418 361 426 Q325 415 331 398 Q366 399 374 378Z" />
    </g>
    <g className="wv-land">
      <path d="M566 405 L585 374 L574 453 L557 460Z M537 457 L521 481 L532 469Z" />
      <path d="M102 302 L126 281 L140 284 L145 301 L127 309Z M176 253 L182 237 L200 259 L198 269Z M205 291 L212 271 L220 286 L214 300Z M247 281 L254 270 L259 280 L251 288Z"/>
      <path d="M414 341 L429 344 L422 351Z M473 357 L484 347 L487 357Z" />
    </g>
    <text x="284" y="153">{cs ? 'Afrika' : 'Africa'}</text>
    <text x="204" y="452">{cs ? 'Asie' : 'Asia'}</text>
    <text x="383" y="478">{cs ? 'Evropa' : 'Europe'}</text>
  </>
}

function Kangnido({ cs }: { cs: boolean }) {
  return <>
    <rect className="wv-sea" x="15" y="20" width="795" height="565" />
    <path className="wv-land" d="M75 199 L48 172 L65 138 L59 103 L120 73 L167 80 L213 59 L256 74 L281 66
      L310 87 L356 70 L402 75 L425 60 L471 49 L509 62 L530 52 L567 58 L611 48 L644 55
      L700 50 L752 74 L778 100 L783 159 L754 190 L719 194 L699 223 L687 252
      L720 273 L715 290 L732 327 L728 346 L705 344 L706 366 L685 375 L680 391
      L653 392 L630 411 L626 384 L612 379 L621 360 L608 350 L625 343 L620 325 L595 306
      L619 293 L608 279 L574 282 L583 258 L564 246 L553 274 L530 275 L526 292
      L540 313 L522 331 L544 324 L563 333 L541 348 L556 364 L543 390 L503 414 L483 453
      L460 448 L439 470 L461 501 L449 527 L430 531 L418 506 L398 504 L380 476 L367 474
      L344 472 L341 496 L327 472 L310 449 L285 461 L262 446 L255 411 L241 399
      L229 352 L211 357 L218 387 L202 411 L184 381 L169 336 L153 336 L164 378
      L191 412 L169 440 L164 481 L142 495 L118 486 L102 426 L73 413 L59 379
      L55 351 L70 315 L100 302 L117 311 L140 304 L100 274 L77 283 L58 271 L49 240
      L65 242 L103 262 L112 236 L96 215Z" />
    <g className="wv-river">
      <path d="M147 316 Q111 342 128 376 L119 393 L133 414 M121 384 L104 371" />
      <ellipse cx="212" cy="240" rx="34" ry="19" />
      <path d="M267 287 C326 261 358 282 348 223 S407 158 423 194 S405 251 464 251 L525 285" />
      <path d="M273 312 Q315 303 340 333 Q391 355 437 333 C476 307 485 356 524 332" />
      <path d="M320 341 Q359 352 373 395 L410 429 L424 456 M344 276 Q362 300 383 299 L421 325" />
      <path d="M478 78 L509 95 Q483 131 528 156 L580 153 Q614 131 630 172 L697 174 L723 141 L776 153" />
      <path d="M628 184 Q649 231 602 266 L607 276 M655 237 Q700 268 658 288 L627 305 M684 321 Q650 343 673 372" />
    </g>
    <g className="wv-land">
      <path d="M550 434 L545 450 L532 453 L537 438Z M513 505 L548 519 L563 502 L579 510 L579 539 L544 547 L516 534Z"/>
      <path d="M612 480 Q625 466 633 479 L650 465 L671 480 L680 463 L695 463 L687 479
        L725 486 L719 500 L739 521 L769 527 L767 539 L730 538 L704 512 L696 522
        L657 498 L643 504 L631 493 L617 509Z M656 519 L679 527 L673 535 L645 529Z" />
    </g>
    <text x="432" y="276">{cs ? 'Čína' : 'China'}</text>
    <text x="454" y="204" className="wv-small">{cs ? 'Huang He' : 'Huang He'}</text>
    <text className="wv-water-label" x="622" y="459">{cs ? 'Japonsko' : 'Japan'}</text>
    <text className="wv-water-label" x="269" y="543">{cs ? 'Indický oceán' : 'Indian Ocean'}</text>
  </>
}

function Ulm({ cs }: { cs: boolean }) {
  const id = 'ulm' + useId().replace(/:/g, '')
  const frame = 'M238 142 Q480 228 722 142 Q872 230 941 454 Q480 626 19 454 Q88 230 238 142 Z'
  return <>
    <defs><clipPath id={id}><path d={frame}/></clipPath></defs>
    <path d={frame} className="wv-land"/>
    <path className="wv-land" d="M242 144 L235 103 L217 93 L211 71 L239 51 L261 63 L281 49 L308 52 L311 37 L352 49 L371 60 L410 50 L421 76 L402 93 L394 111 L407 118 L400 161 L414 180" />
    <g clipPath={'url(#' + id + ')'}>
      <path className="wv-sea" d="M10 80 L213 99 L246 126 L276 162 L266 177 L296 185 L309 201 L291 208 L283 189
        L273 215 L247 218 L232 205 L206 211 L233 219 L245 243 L219 239 L202 256 L180 240
        L155 259 L167 266 L179 280 L190 285 L207 266 L231 266 L227 281 L244 292 L252 277
        L274 292 L297 300 L299 286 L274 262 L310 265 L326 275 L312 295 L338 302 L351 308 L389 305
        L391 325 L372 329 L363 319 L315 314 L302 323 L277 316 L251 319 L233 310 L209 313
        L204 301 L176 307 L159 293 L145 315 L109 321 L93 346 L76 344 L64 367 L84 411 L74 449
        L107 480 L97 536 L-25 500Z"/>
      <path className="wv-sea" d="M319 276 Q305 255 341 245 L358 220 L365 240 L390 250 L383 265 L356 264 L342 282Z" />
      <path className="wv-sea" d="M446 235 C490 211 538 222 522 251 L503 267 L462 259 L442 245Z" />
      <path className="wv-sea" d="M405 333 L446 373 L436 389 L477 380 L506 359 L484 349 L492 326 L533 357
        L546 356 L550 343 L548 334 L577 328 L588 347 L616 346 L630 319 L654 325 L671 308 L697 317
        L715 344 L732 351 L727 320 L718 298 L732 290 L750 321 L771 314 L792 293 L794 269 L811 264
        L831 283 L835 309 L862 310 L866 333 L891 335 L873 350 L850 357 L844 377 L825 396
        L799 382 L772 409 L742 418 L719 413 L717 435 L699 459 L681 450 L669 471
        L620 478 L574 468 L560 482 L530 484 L510 472 L483 471 L461 452 L457 431
        L443 421 L416 420 L429 399 L416 375Z"/>
      <path className="wv-land" d="M616 360 L653 355 L680 348 L693 373 L684 396 L659 420 L638 412 L638 397 L610 378Z"/>
      <path className="wv-land" d="M185 203 L178 174 L209 166 L226 181 L209 183 L199 212Z M145 212 L160 189 L167 207 L153 218Z
        M240 295 L245 278 L256 285 L253 298Z M274 297 L293 311 L267 307Z M350 295 L369 295 L364 302Z"/>
      <g className="wv-river">
        <path d="M356 318 L367 348 L355 368 L341 404 L329 420 L330 450 M341 404 L363 418 L376 458 M282 437 Q281 408 324 424 M309 393 L282 377 L246 386 L192 370 L122 379" />
        <path d="M416 230 Q428 261 453 266 L464 309 L490 329 M746 228 Q720 235 701 260 L667 267 L650 318 M551 248 Q578 273 552 300 L569 330" />
        <path d="M223 222 Q249 236 271 226 L313 256 M411 261 L425 275 L449 283 L458 322" />
      </g>
      <g className="wv-grid">
        {Array.from({length: 17}, (_, i) => <path key={i} d={`M${480+(i-8)*27} 135 Q${480+(i-8)*50} 266 ${480+(i-8)*56} 524`} />)}
        {Array.from({length: 10}, (_, i) => <path key={i} d={`M0 ${43*i} Q480 ${260+39*i} 960 ${43*i}`} />)}
      </g>
      <path className="wv-grid" d="M480 144 V550" />
    </g>
    <path className="wv-sea" d="M279 165 L313 150 L336 114 L353 100 L369 110 L369 152 L351 170 L336 159 L347 141 L310 179 L297 181Z" />
    <path d={frame} fill="none" stroke="var(--wv-ink)" strokeWidth="2"/>
    <text x="280" y="249">{cs ? 'Evropa' : 'Europe'}</text>
    <text x="237" y="453">{cs ? 'Afrika' : 'Africa'}</text>
    <text x="614" y="230">{cs ? 'Asie' : 'Asia'}</text>
    <text x="613" y="511" className="wv-small">{cs ? 'Neznámá země' : 'Unknown land'}</text>
  </>
}

function Tupaia() {
  // A small subset of relative island positions, with two editorial bearing rays.
  return <>
    <rect className="wv-sea" x="15" y="16" width="930" height="608" />
    <g className="wv-grid">
      <path d="M464 16 V624 M15 294 H945"/>
    </g>
    <g className="wv-land">
      <path d="M48 75 L61 60 L108 57 L119 80 L147 91 L144 130 L118 155 L110 145 L77 151 L68 115 L47 105Z
        M218 110 L241 107 L254 115 L213 122Z M242 229 L303 220 L323 231 L279 235Z
        M610 105 L689 94 L709 105 L613 120Z M726 183 L735 166 L789 161 L791 174 L759 188Z
        M667 228 L672 183 L710 177 L729 187 L687 220 L689 235Z M328 269 L335 242 L359 252 L352 266Z
        M321 313 L356 288 L376 293 L390 313 L382 346 L333 340Z
        M375 363 Q415 353 419 377 L397 408 L355 381Z
        M523 304 L553 307 L559 324 L583 338 L569 350 L550 342 L541 338 L523 337Z
        M508 278 L517 270 L526 284 L511 289Z M523 254 L539 241 L564 255 L547 274 L520 272Z
        M775 346 L804 336 L824 346 L819 366 L804 374 L777 363Z
        M551 458 L574 409 L593 408 L588 438 L569 472Z M782 469 L805 465 L840 486 L839 515 L795 521Z
        M743 572 L793 575 L803 586 L752 592Z M203 573 L270 546 L289 564 L205 597Z
        M81 406 L104 413 L99 465 L91 483 L76 458Z"/>
    </g>
    <path className="wv-ray" d="M96 108 L766 579 L464 294" />
    <text className="wv-water-label" x="485" y="244">Avatea</text>
    <text className="wv-water-label" x="622" y="376">Otaheite</text>
    <text className="wv-water-label" x="157" y="202">Oahourou</text>
  </>
}

const plates = { babylon: Babylon, idrisi: Idrisi, ptolemy: Ulm, kangnido: Kangnido, tupaia: Tupaia }
export function HistoricalPlate({ id, lang }: { id: PlateId; lang: Lang }) {
  const Plate = plates[id]
  return <Plate cs={lang === 'cs'} />
}
