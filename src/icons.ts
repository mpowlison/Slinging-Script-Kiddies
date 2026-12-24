const paths: Record<string, string> = {
  play: '<path fill="#151534" stroke="#151534" stroke-width="9" d="M14 8L56 32 14 56Z"/>',
  map: `<g stroke="#111336" stroke-width="4"><path fill="#32ccee" d="M7 16L24 9 41 15 57 10 62 48 42 56 23 50 2 57Z"/><path fill="#a4fc62" d="M24 9 22 50 42 56 41 15Z"/><path fill="#66ee78" stroke="none" d="M9 24l9-2 1 13-10 6zm37-1 9-4 3 26-12 6z"/><path d="M11 44q12-19 22-8t18-9" stroke-dasharray="3 6" fill="none" stroke-width="3"/><path fill="#ff4671" d="M39 38Q13 9 38 4Q65 6 39 38Z"/><circle fill="#fff8bc" stroke="none" cx="39" cy="16" r="5"/></g>`,
  crew: `<path d="M5 25H59L55 45Q41 53 36 38L32 31L27 37Q21 55 7 44Z" fill="#262649" stroke="#080e2c" stroke-width="7"/><path fill="#4cdfff" d="M6 26H28L25 41Q10 50 8 39ZM36 26H58L56 39Q52 47 40 42Z"/><path d="M12 35l5-6m0 12 8-11m17 6 6-7m-1 12 7-10" stroke="white" stroke-width="3.5"/><path d="M50 4L54 12 62 15 54 18 50 25 47 18 39 15 47 12Z" fill="#fff76d" stroke="none"/>`,
  trophy: `<g stroke="#321637" stroke-width="4"><path fill="#ff9810" d="M15 13H3Q5 35 23 35H41Q60 31 61 13H48L39 23H24Z"/><path fill="#ffca13" d="M15 7H49Q50 32 37 38V47H45L46 55H18L20 47H27V38Q14 32 15 7Z"/><path stroke="none" fill="#ff9515" d="M44 10Q45 33 30 35Q44 43 47 10Z"/><rect x="12" y="4" width="40" height="7" rx="3" fill="#fff68d" stroke-width="3"/><rect x="13" y="49" width="38" height="10" rx="3" fill="#ff9221"/></g><path d="M32 12L35 19 42 20 37 25 38 32 32 29 26 32 27 25 22 20 29 19Z" fill="#fffcb0" stroke="none"/>`,
  star: '<path d="M32 3L41 21 61 24 46 39 50 59 32 49 14 59 17 39 3 24 23 21Z" fill="#ffb50b" stroke="#441e3c" stroke-width="5"/><path d="M32 6L41 23 57 25 40 33 32 46 23 32 8 26 26 22Z" fill="#ffe639" stroke="none"/><path d="M19 28L27 26 32 15" stroke="white" stroke-width="4" fill="none"/>',
  sound:
    '<path d="M7 24H18L33 12V52L18 40H7Z" stroke-width="5"/><path fill="none" stroke-width="6" d="M43 22Q52 32 43 42M51 12Q68 32 51 52"/>',
  muted:
    '<path d="M7 24H18L33 12V52L18 40H7Z" stroke-width="5"/><path stroke="#ff6097" stroke-width="6" d="M43 23L58 41M58 23L43 41"/>',
  gear: `<g stroke="none"><path fill-rule="evenodd" d="M26 4H38L40 12 46 15 54 12 60 22 54 28V36L60 42 54 52 46 49 40 52 38 60H26L24 52 18 49 10 52 4 42 10 36V28L4 22 10 12 18 15 24 12ZM32 21A11 11 0 1 0 32.1 21Z"/></g>`,
  pause:
    '<rect x="12" y="10" width="14" height="44" rx="4"/><rect x="38" y="10" width="14" height="44" rx="4"/>',
  restart: '<path d="M11 30A22 22 0 1 1 19 50M10 10V30L30 29" fill="none" stroke-width="8"/>',
  back: '<path d="M36 11L13 32L36 53M16 32H56" stroke-width="9" fill="none"/>',
  next: '<path d="M23 11L44 32L23 53" stroke-width="9" fill="none"/>',
  close: '<path d="M14 14L50 50M50 14L14 50" stroke-width="10"/>',
  lock: '<path d="M17 31V21A15 15 0 0 1 47 21V31" fill="none" stroke-width="7"/><rect x="9" y="27" width="46" height="31" rx="6"/><path stroke="#31375c" stroke-width="6" d="M32 39V47"/>',
  bolt: '<path fill="#ffda21" stroke="#fff68c" stroke-width="3" d="M32 4H54L36 26H52L17 61 26 36H10Z"/>',
  skull:
    '<path fill="#ff5799" d="M14 44C-8 -4 72 -4 50 44L44 47 43 56H21L20 47Z" stroke="none"/><path fill="#171431" stroke="none" d="M15 25L29 31Q28 44 16 38ZM49 25L35 31Q36 44 48 38ZM26 49H30V57H26ZM35 49H39V57H35Z"/>',
  duck: '<path fill="#ffdc26" stroke="#703340" stroke-width="4" d="M22 34C8 10 43 0 46 24L57 29 42 34Q48 54 31 55Q7 57 5 30Z"/><circle cx="37" cy="21" r="3" fill="#0b1026" stroke="none"/><path d="M43 26L57 29 44 34" stroke="#ff8a00" stroke-width="4"/>',
  power: '<path d="M19 13A23 23 0 1 0 45 13M32 5V29" fill="none" stroke-width="8"/>',
  target: '<circle cx="32" cy="32" r="25" stroke-width="8" fill="none"/><circle cx="32" cy="32" r="10"/>',
  cup: '<path d="M11 17H45V43Q29 62 11 43Z"/><path d="M44 23Q69 24 44 42M8 57H50" stroke-width="6" fill="none"/>',
  mail: '<rect x="5" y="12" width="54" height="40" rx="5"/><path d="M7 16L32 34 57 16" fill="none" stroke="#182149" stroke-width="5"/>',
  file: '<path d="M14 4H39L50 16V60H14Z"/><path d="M23 27H41M23 39H39M23 49H34" stroke="#182149" stroke-width="5"/>',
  server:
    '<path d="M6 9H58V28H6ZM6 36H58V55H6Z"/><path d="M15 19H19M15 46H19" stroke="#182149" stroke-width="7"/>',
  bomb: '<circle cx="28" cy="39" r="20"/><path d="M37 24Q48 0 54 16" stroke-width="7" fill="none"/>',
  laptop: '<path d="M11 10H53V43H11Z" fill="none" stroke-width="6"/><path d="M3 49H61L53 56H11Z"/>',
  shield:
    '<path d="M32 4L56 13Q57 46 32 60Q7 46 8 13Z"/><path d="M32 14V48Q45 40 47 19Z" fill="#182149" stroke="none"/>',
  crown: '<path d="M10 47L5 15L22 29L32 7L42 29L59 15L54 47ZM10 53H54V59H10Z" fill="#ffda28" stroke="none"/>',
}
export const icon = (name: string) =>
  `<svg aria-hidden="true" viewBox="0 0 64 64" fill="currentColor" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">${paths[name]}</svg>`
