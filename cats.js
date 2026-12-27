'use strict';
/* Albert (ginger and white, big) and Milly (black and white, small). Drawn in code, no image files.
   mood: sit, happy, judge or shock */
function cat(who, mood) {
  const A = who === 'albert', m = mood || 'sit';
  const fur = A ? '#e8822f' : '#2b2e36', dark = A ? '#b9560f' : '#14161a', white = '#fffaf2', eye = A ? '#f7cf52' : '#a9d873', edge = A ? '#8f420b' : '#5d6673';
  const b = A ? 46 : 32, h = A ? 37 : 33, v = A ? 30 : 28; // body half width, head half width and height
  const eyes = [60 - 15, 60 + 15].map(x => m === 'happy' ? `<path d="M${x - 7} 50q7 -9 14 0" fill="none" stroke="${A ? '#5a2a08' : '#fffaf2'}" stroke-width="3.200" stroke-linecap="round"/>`
    : m === 'judge' ? `<path d="M${x - 8} 46h16a8 8 0 0 1 -16 0z" fill="${eye}"/><path d="M${x - 1.8} 46h3.600v6a1.800 1.800 0 0 1 -3.600 0z" fill="#14161a"/><path d="M${x - 9} 46h18" stroke="${dark}" stroke-width="3" stroke-linecap="round"/>`
      : `<g class="eye"><ellipse cx="${x}" cy="48" rx="${m === 'shock' ? 9 : 8}" ry="${m === 'shock' ? 10 : 8}" fill="${eye}"/><ellipse cx="${x}" cy="48" rx="${m === 'shock' ? 5.500 : 3}" ry="${m === 'shock' ? 7 : 6.500}" fill="#14161a"/><circle cx="${x + 2}" cy="45" r="1.600" fill="#fff"/></g>`).join('');
  const stripes = A ? `<path d="M50 20v8M60 18v11M70 20v8M25 46h8M24 54h8M95 46h-8M96 54h-8M22 96q8 1 12 5M20 108q8 0 13 4M98 96q-8 1 -12 5M100 108q-8 0 -13 4" fill="none" stroke="${dark}" stroke-width="4" stroke-linecap="round"/>` : '';
  return `<svg class="cat ${who}" viewBox="0 0 132 134" aria-hidden="true">
    <path class="tail" d="M${60 + b - 8} 122q34 0 ${A ? 24 : 28} -34" fill="none" stroke="${fur}" stroke-width="${A ? 14 : 11}" stroke-linecap="round"/>
    <path d="M${60 - b} 130C${60 - b - 5} 92 ${60 - b * .55} 70 60 70S${60 + b + 5} 92 ${60 + b} 130Z" fill="${fur}" stroke="${edge}" stroke-width="1.500"/>
    <path d="M60 72C${60 - b * .55} 78 ${60 - b * .5} 130 60 130S${60 + b * .55} 78 60 72Z" fill="${white}"/>
    <path d="M${60 - h + 1} 40L${60 - h + 3} 8Q${60 - h + 5} 4 ${60 - h + 9} 7L${60 - 6} 23ZM${60 + h - 1} 40L${60 + h - 3} 8Q${60 + h - 5} 4 ${60 + h - 9} 7L${60 + 6} 23Z" fill="${fur}" stroke="${edge}" stroke-width="1.500" stroke-linejoin="round"/>
    <path d="M${60 - h + 6} 32L${60 - h + 8} 14L${60 - h + 20} 23ZM${60 + h - 6} 32L${60 + h - 8} 14L${60 + h - 20} 23Z" fill="#e9a3a3"/>
    <ellipse cx="60" cy="48" rx="${h}" ry="${v}" fill="${fur}" stroke="${edge}" stroke-width="1.500"/>${stripes}
    <path d="M60 ${A ? 34 : 26}C57 42 54 50 45 57C38 66 48 ${48 + v - 2} 60 ${48 + v - 2}S82 66 75 57C66 50 63 42 60 ${A ? 34 : 26}Z" fill="${white}"/>
    ${eyes}<path d="M55.500 56.500h9L60 61Z" fill="#d9707a" stroke="#d9707a" stroke-width="1.500" stroke-linejoin="round"/>
    <path d="${m === 'judge' ? 'M60 62v3M53 68q7 -4 14 0' : m === 'shock' ? 'M60 62v2M57 68a3 3.500 0 1 0 6 0a3 3.500 0 1 0 -6 0' : 'M60 62q-4 7 -10 3M60 62q4 7 10 3'}" fill="none" stroke="#5b4a44" stroke-width="2" stroke-linecap="round"/>
    <path d="M40 62l-18 -3M40 66l-17 3M80 62l18 -3M80 66l17 3" stroke="${A ? '#fff3e2' : '#c9d0d8'}" stroke-width="1.300" stroke-linecap="round"/>
    <ellipse cx="46" cy="127" rx="11" ry="6.500" fill="${white}" stroke="${edge}" stroke-width="1.200"/><ellipse cx="74" cy="127" rx="11" ry="6.500" fill="${white}" stroke="${edge}" stroke-width="1.200"/></svg>`;
}
