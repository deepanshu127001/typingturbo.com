import type { SoundProfile } from './settings';

export type ThemeCategory = 'anime' | 'heroines' | 'superheroes' | 'wizarding' | 'cinematic' | 'sports' | 'cars' | 'minimal';

export interface Theme {
  id: string;
  name: string;
  category: ThemeCategory;
  mode: 'light' | 'dark';
  background: string;
  foreground: string;
  muted: string;
  accent: string;
  error: string;
  caret: string;
  selection: string;
  /** Path without size or extension: `${wallpaper}-1600.avif`, `-1600.webp`, `-800.avif`, `-800.webp`. */
  wallpaper: string;
  thumbnail: string;
  /** CSS object position of the artwork inside its right-hand frame. */
  imagePosition: string;
  imageOpacity: number;
  /**
   * Higher pushes the fade further right, over more of the artwork (useful range 0.3 to 1.5).
   * Each value is the lowest that keeps muted text at 4.5:1 over its own artwork
   * at 1366x768, 1440x900 and 1920x1080.
   */
  gradientStrength: number;
  /** Key sound played when the sound setting is "match theme". */
  sound: SoundProfile;
}

type Palette = Pick<Theme, 'background' | 'foreground' | 'muted' | 'accent'>;

/** Only the palette is required; everything else has a convention-based default. */
function theme(id: string, name: string, category: ThemeCategory, options: Palette & Partial<Theme>): Theme {
  return {
    id,
    name,
    category,
    mode: 'dark',
    error: '#FF5964',
    caret: options.accent,
    selection: `${options.accent}40`,
    wallpaper: `/themes/${category}/${id}`,
    thumbnail: `/thumbnails/${id}.webp`,
    imagePosition: '100% 50%',
    imageOpacity: 1,
    gradientStrength: 0.5,
    sound: 'creamy',
    ...options,
  };
}

export const DEFAULT_THEME_ID = 'moonfall';

export const CATEGORIES: { id: ThemeCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'all' },
  { id: 'anime', label: 'anime' },
  { id: 'heroines', label: 'heroines' },
  { id: 'superheroes', label: 'superheroes' },
  { id: 'wizarding', label: 'wizarding' },
  { id: 'cinematic', label: 'cinematic' },
  { id: 'sports', label: 'sports' },
  { id: 'cars', label: 'cars' },
  { id: 'minimal', label: 'minimal' },
];

export const THEMES: readonly Theme[] = [
  theme('limitless', 'Limitless', 'anime', { background: '#0D0F13', foreground: '#F4F4F5', muted: '#909BA6', accent: '#83D9FF', imagePosition: '55% 50%', gradientStrength: 1.05, sound: 'glass' }),
  theme('rumbling', 'Rumbling', 'anime', { background: '#131616', foreground: '#F4F4F5', muted: '#919797', accent: '#86B66B', imagePosition: '45% 50%', gradientStrength: 0.9, sound: 'thock' }),
  theme('humanitys-strongest', 'Humanity’s Strongest', 'anime', { background: '#0D1012', foreground: '#F4F4F5', muted: '#959898', accent: '#ACBE73', imagePosition: '80% 50%', gradientStrength: 1.05, sound: 'tack' }),
  theme('heavenly-restriction', 'Heavenly Restriction', 'anime', { background: '#0E0E13', foreground: '#F4F4F5', muted: '#9793A6', accent: '#C186FF', imagePosition: '70% 50%', gradientStrength: 1.35, sound: 'blue' }),
  theme('sharingan', 'Sharingan', 'anime', { background: '#161516', foreground: '#F4F4F5', muted: '#9D8A95', accent: '#FF315A', error: '#FFB224', imagePosition: '65% 50%', gradientStrength: 1.5, sound: 'tack' }),
  theme('hollow', 'Hollow', 'anime', { background: '#121010', foreground: '#F4F4F5', muted: '#9D938F', accent: '#FF851B', imagePosition: '40% 50%', gradientStrength: 1.35, sound: 'thock' }),
  theme('sun-god', 'Sun God', 'anime', { background: '#151517', foreground: '#F4F4F5', muted: '#A8A6B6', accent: '#D2A8FF', imagePosition: '45% 50%', gradientStrength: 1.5, sound: 'marimba' }),
  theme('solo', 'Solo', 'anime', { background: '#151517', foreground: '#F4F4F5', muted: '#9590A6', accent: '#AE69FF', imagePosition: '60% 50%', gradientStrength: 1.5, sound: 'futuristic' }),
  theme('eclipse', 'Eclipse', 'anime', { background: '#161515', foreground: '#F4F4F5', muted: '#A8979F', accent: '#FF4747', error: '#FFB224', imagePosition: '35% 50%', gradientStrength: 1.5, sound: 'thock' }),
  theme('moonfall', 'Moonfall', 'anime', { background: '#0B0D10', foreground: '#F4F4F5', muted: '#909DA2', accent: '#79EADB', imagePosition: '50% 50%', gradientStrength: 0.75, sound: 'thock' }),
  theme('yellow-flash', 'Yellow Flash', 'anime', { background: '#0E0C09', foreground: '#F4F4F5', muted: '#A7A295', accent: '#FFC94A', gradientStrength: 1.2, sound: 'tack' }),
  theme('straw-hat', 'Straw Hat', 'anime', { background: '#0E0B09', foreground: '#F4F4F5', muted: '#A79B95', accent: '#FF8A4C', gradientStrength: 0.9, sound: 'bubbles' }),
  theme('three-blades', 'Three Blades', 'anime', { background: '#090E0A', foreground: '#F4F4F5', muted: '#95A79A', accent: '#6FD98A', gradientStrength: 1.05, sound: 'wood' }),
  theme('water-breathing', 'Water Breathing', 'anime', { background: '#090C0E', foreground: '#F4F4F5', muted: '#95A1A7', accent: '#5CCBFF', gradientStrength: 1.35, sound: 'rain' }),
  theme('white-fang', 'White Fang', 'anime', { background: '#090B0E', foreground: '#F4F4F5', muted: '#959DA7', accent: '#7DB8FF', gradientStrength: 1.35, sound: 'tack' }),
  theme('blue-flame', 'Blue Flame', 'anime', { background: '#090B0E', foreground: '#F4F4F5', muted: '#959BA7', accent: '#6C9DFF', gradientStrength: 0.9, sound: 'creamy' }),
  theme('alchemy', 'Alchemy', 'anime', { background: '#0E0C09', foreground: '#F4F4F5', muted: '#A7A095', accent: '#FFC15A', gradientStrength: 1.2, sound: 'typewriter' }),
  theme('space-cowboy', 'Space Cowboy', 'anime', { background: '#0B090E', foreground: '#F4F4F5', muted: '#9C95A7', accent: '#B98AFF', gradientStrength: 1.05, sound: 'piano' }),
  theme('red-scarf', 'Red Scarf', 'heroines', { background: '#0E0909', foreground: '#F4F4F5', muted: '#A79695', accent: '#FF6B61', error: '#FFB224', gradientStrength: 1.2, sound: 'thock' }),
  theme('thorn-rose', 'Thorn Rose', 'heroines', { background: '#0E090A', foreground: '#F4F4F5', muted: '#A79598', accent: '#FF6F85', error: '#FFB224', gradientStrength: 1.05, sound: 'piano' }),
  theme('butterfly', 'Butterfly', 'heroines', { background: '#0B090E', foreground: '#F4F4F5', muted: '#9D95A7', accent: '#C99BFF', gradientStrength: 1.2, sound: 'glass' }),
  theme('blue-bloom', 'Blue Bloom', 'heroines', { background: '#09090E', foreground: '#F4F4F5', muted: '#9596A7', accent: '#A3A6FF', gradientStrength: 1.05, sound: 'rain' }),
  theme('pirate-queen', 'Pirate Queen', 'heroines', { background: '#0E0C09', foreground: '#F4F4F5', muted: '#A7A095', accent: '#FFBE55', gradientStrength: 1.05, sound: 'marimba' }),
  theme('evergreen', 'Evergreen', 'heroines', { background: '#090E0B', foreground: '#F4F4F5', muted: '#95A79D', accent: '#8FE0B4', gradientStrength: 1.2, sound: 'chime' }),
  theme('violet-letters', 'Violet Letters', 'heroines', { background: '#090B0E', foreground: '#F4F4F5', muted: '#959CA7', accent: '#9CC0FF', gradientStrength: 1.35, sound: 'typewriter' }),
  theme('starlight', 'Starlight', 'heroines', { background: '#0E090B', foreground: '#F4F4F5', muted: '#A7959C', accent: '#FF8FB8', error: '#FFB224', gradientStrength: 1.35, sound: 'musicbox' }),
  theme('lo-fi-library', 'Lo-fi Library', 'heroines', { background: '#0E0C09', foreground: '#F4F4F5', muted: '#A79F95', accent: '#F2AE5C', gradientStrength: 1.05, sound: 'paper' }),
  theme('peach-soda', 'Peach Soda', 'heroines', { background: '#0E0A09', foreground: '#F4F4F5', muted: '#A79895', accent: '#FF9A8C', error: '#FFB224', gradientStrength: 1.35, sound: 'bubbles' }),
  theme('night-drive', 'Night Drive', 'heroines', { background: '#0E090C', foreground: '#F4F4F5', muted: '#A7959F', accent: '#FF6EC0', gradientStrength: 1.05, sound: 'futuristic' }),
  theme('matcha-break', 'Matcha Break', 'heroines', { background: '#0B0E09', foreground: '#F4F4F5', muted: '#9EA795', accent: '#B4DE8E', gradientStrength: 1.2, sound: 'soft' }),
  theme('vinyl-dreams', 'Vinyl Dreams', 'heroines', { background: '#0C090E', foreground: '#F4F4F5', muted: '#9F95A7', accent: '#CD93FF', gradientStrength: 1.2, sound: 'creamy' }),
  theme('sakura-train', 'Sakura Train', 'heroines', { background: '#0E090C', foreground: '#F4F4F5', muted: '#A7959E', accent: '#FF9FD0', gradientStrength: 1.2, sound: 'musicbox' }),
  theme('rain-check', 'Rain Check', 'heroines', { background: '#090B0E', foreground: '#F4F4F5', muted: '#959DA7', accent: '#73B0FF', gradientStrength: 1.2, sound: 'rain' }),
  theme('last-chord', 'Last Chord', 'heroines', { background: '#0E0909', foreground: '#F4F4F5', muted: '#A79595', accent: '#FF6565', error: '#FFB224', gradientStrength: 1.2, sound: 'thock' }),
  theme('arc-reactor', 'Arc Reactor', 'superheroes', { background: '#080607', foreground: '#F4F4F5', muted: '#9D8E95', accent: '#FF5353', error: '#FFB224', gradientStrength: 1.2, sound: 'futuristic' }),
  theme('webslinger', 'Webslinger', 'superheroes', { background: '#070809', foreground: '#F4F4F5', muted: '#8F99A6', accent: '#78C6FF', gradientStrength: 1.05, sound: 'tack' }),
  theme('symbiote', 'Symbiote', 'superheroes', { background: '#070708', foreground: '#F4F4F5', muted: '#9D9FA6', accent: '#FFFFFF', gradientStrength: 0.75, sound: 'bubbles' }),
  theme('asgard', 'Asgard', 'superheroes', { background: '#090D15', foreground: '#F4F4F5', muted: '#8C98A6', accent: '#54BFFF', gradientStrength: 1.5, sound: 'chime' }),
  theme('wakanda', 'Wakanda', 'superheroes', { background: '#08080B', foreground: '#F4F4F5', muted: '#9691A6', accent: '#BC77FF', gradientStrength: 1.2, sound: 'marimba' }),
  theme('mystic-arts', 'Mystic Arts', 'superheroes', { background: '#070807', foreground: '#F4F4F5', muted: '#9D9593', accent: '#FF9C42', gradientStrength: 1.2, sound: 'chime' }),
  theme('multiverse', 'Multiverse', 'superheroes', { background: '#080608', foreground: '#F4F4F5', muted: '#9D8A95', accent: '#FF315A', error: '#FFB224', gradientStrength: 1.05, sound: 'arcade' }),
  theme('god-of-mischief', 'God of Mischief', 'superheroes', { background: '#060808', foreground: '#F4F4F5', muted: '#8A9D9B', accent: '#40E995', gradientStrength: 1.05, sound: 'glass' }),
  theme('gryffindor', 'Gryffindor', 'wizarding', { background: '#0E0D0D', foreground: '#F4F4F5', muted: '#9B9794', accent: '#EEB14E', gradientStrength: 1.2, sound: 'wood' }),
  theme('slytherin', 'Slytherin', 'wizarding', { background: '#0A0F0F', foreground: '#F4F4F5', muted: '#8C9A9B', accent: '#51CD96', gradientStrength: 1.2, sound: 'bubbles' }),
  theme('ravenclaw', 'Ravenclaw', 'wizarding', { background: '#0A0C0F', foreground: '#F4F4F5', muted: '#8F98A6', accent: '#75B7FF', gradientStrength: 0.9, sound: 'musicbox' }),
  theme('hufflepuff', 'Hufflepuff', 'wizarding', { background: '#11110C', foreground: '#F4F4F5', muted: '#9D9A94', accent: '#FFCF48', gradientStrength: 1.35, sound: 'marimba' }),
  theme('hogwarts-winter', 'Hogwarts Winter', 'wizarding', { background: '#0D0F13', foreground: '#F4F4F5', muted: '#969CA6', accent: '#BCDFFF', gradientStrength: 0.75, sound: 'musicbox' }),
  theme('forbidden-forest', 'Forbidden Forest', 'wizarding', { background: '#0C1212', foreground: '#F4F4F5', muted: '#939B9E', accent: '#98DBAB', gradientStrength: 0.9, sound: 'wood' }),
  theme('patronus', 'Patronus', 'wizarding', { background: '#0A0F15', foreground: '#F4F4F5', muted: '#909AA6', accent: '#83CBFF', gradientStrength: 0.9, sound: 'chime' }),
  theme('dark-arts', 'Dark Arts', 'wizarding', { background: '#0C1111', foreground: '#F4F4F5', muted: '#909C97', accent: '#83E36C', gradientStrength: 1.2, sound: 'thock' }),
  theme('tokyo-midnight', 'Tokyo Midnight', 'cinematic', { background: '#0A0A12', foreground: '#F4F4F5', muted: '#9892A6', accent: '#D282FF', gradientStrength: 0.9, sound: 'creamy' }),
  theme('rainy-seoul', 'Rainy Seoul', 'cinematic', { background: '#0A0C13', foreground: '#F4F4F5', muted: '#949AA6', accent: '#A8D0FF', gradientStrength: 0.3, sound: 'rain' }),
  theme('cyberpunk', 'Cyberpunk', 'cinematic', { background: '#0C0A13', foreground: '#F4F4F5', muted: '#9D8EA3', accent: '#FF53DE', gradientStrength: 0.9, sound: 'arcade' }),
  theme('japanese-sakura', 'Japanese Sakura', 'cinematic', { background: '#0F0E15', foreground: '#F4F4F5', muted: '#9D949E', accent: '#FF98B2', gradientStrength: 1.2, sound: 'musicbox' }),
  theme('cosmic-space', 'Cosmic Space', 'cinematic', { background: '#0B0B16', foreground: '#F4F4F5', muted: '#9793A6', accent: '#C08AFF', gradientStrength: 1.2, sound: 'futuristic' }),
  theme('nordic-mountains', 'Nordic Mountains', 'cinematic', { background: '#0C1216', foreground: '#F4F4F5', muted: '#8F9DA0', accent: '#75EBC4', gradientStrength: 1.35, sound: 'piano' }),
  theme('cristiano-ronaldo', 'Cristiano Ronaldo', 'sports', { background: '#0E0909', foreground: '#F4F4F5', muted: '#A79695', accent: '#FF6259', error: '#FFB224', gradientStrength: 1.2, sound: 'thock' }),
  theme('virat-kohli', 'Virat Kohli', 'sports', { background: '#090B0E', foreground: '#F4F4F5', muted: '#959EA7', accent: '#5FAEFF', gradientStrength: 1.05, sound: 'wood' }),
  theme('lionel-messi', 'Lionel Messi', 'sports', { background: '#090D0E', foreground: '#F4F4F5', muted: '#95A3A7', accent: '#86DDF5', gradientStrength: 1.2, sound: 'marimba' }),
  theme('ms-dhoni', 'MS Dhoni', 'sports', { background: '#0E0D09', foreground: '#F4F4F5', muted: '#A7A395', accent: '#FFD23F', gradientStrength: 1.2, sound: 'wood' }),
  theme('kobe-bryant', 'Kobe Bryant', 'sports', { background: '#0B090E', foreground: '#F4F4F5', muted: '#9C95A7', accent: '#BE93FF', gradientStrength: 1.35, sound: 'thock' }),
  theme('serena-williams', 'Serena Williams', 'sports', { background: '#0C0E09', foreground: '#F4F4F5', muted: '#A1A795', accent: '#B6E84C', gradientStrength: 1.2, sound: 'tack' }),
  theme('lewis-hamilton', 'Lewis Hamilton', 'sports', { background: '#0E0909', foreground: '#F4F4F5', muted: '#A79695', accent: '#FF625C', error: '#FFB224', gradientStrength: 1.2, sound: 'futuristic' }),
  theme('usain-bolt', 'Usain Bolt', 'sports', { background: '#0E0D09', foreground: '#F4F4F5', muted: '#A7A495', accent: '#FFE04A', gradientStrength: 0.75, sound: 'tack' }),
  theme('porsche-911-gt3-rs', 'Porsche 911 GT3 RS', 'cars', { background: '#0E0909', foreground: '#F4F4F5', muted: '#A79595', accent: '#FF6464', error: '#FFB224', gradientStrength: 1.2, sound: 'blue' }),
  theme('nissan-gt-r-r34', 'Nissan GT-R R34', 'cars', { background: '#090B0E', foreground: '#F4F4F5', muted: '#959CA7', accent: '#6FA8FF', gradientStrength: 1.35, sound: 'arcade' }),
  theme('ferrari-f40', 'Ferrari F40', 'cars', { background: '#0E0A09', foreground: '#F4F4F5', muted: '#A79795', accent: '#FF6A58', error: '#FFB224', gradientStrength: 1.2, sound: 'typewriter' }),
  theme('lamborghini-revuelto', 'Lamborghini Revuelto', 'cars', { background: '#0C0E09', foreground: '#F4F4F5', muted: '#A1A795', accent: '#B5F03C', gradientStrength: 0.9, sound: 'futuristic' }),
  theme('toyota-supra-mk4', 'Toyota Supra MK4', 'cars', { background: '#0E0B09', foreground: '#F4F4F5', muted: '#A79D95', accent: '#FF9A4D', gradientStrength: 1.05, sound: 'creamy' }),
  theme('bmw-m4', 'BMW M4', 'cars', { background: '#090E0C', foreground: '#F4F4F5', muted: '#95A79F', accent: '#4FDDA0', gradientStrength: 1.05, sound: 'soft' }),
  theme('ford-mustang', 'Ford Mustang', 'cars', { background: '#0E0C09', foreground: '#F4F4F5', muted: '#A79F95', accent: '#FFB454', gradientStrength: 1.2, sound: 'thock' }),
  theme('mclaren-p1', 'McLaren P1', 'cars', { background: '#0B090E', foreground: '#F4F4F5', muted: '#9E95A7', accent: '#C48BFF', gradientStrength: 1.2, sound: 'futuristic' }),
  theme('retro-terminal', 'Retro Terminal', 'minimal', { background: '#020502', foreground: '#DDFFD6', muted: '#6FA466', accent: '#73FF51', gradientStrength: 0.3, sound: 'blue' }),
  theme('coffee-house', 'Coffee House', 'minimal', { background: '#110D0B', foreground: '#F4F4F5', muted: '#999697', accent: '#DBA36D', gradientStrength: 0.3, sound: 'creamy' }),
  theme('pure-oled-black', 'Pure OLED Black', 'minimal', { background: '#000000', foreground: '#F4F4F5', muted: '#9D9FA6', accent: '#FFFFFF', gradientStrength: 0.3, sound: 'soft' }),
  theme('minimal-ivory', 'Minimal Ivory', 'minimal', { background: '#F4ECE1', foreground: '#241D16', muted: '#70614F', accent: '#895D32', error: '#B3231B', mode: 'light', gradientStrength: 0.6, sound: 'paper' }),
  theme('matcha-green', 'Matcha Green', 'minimal', { background: '#0F120D', foreground: '#F4F4F5', muted: '#969A97', accent: '#B6D36A', gradientStrength: 1.05, sound: 'bubbles' }),
  theme('vintage-newspaper', 'Vintage Newspaper', 'minimal', { background: '#E6D0AE', foreground: '#2A1E12', muted: '#604A33', accent: '#78411E', error: '#9C1A14', mode: 'light', gradientStrength: 1.35, sound: 'typewriter' }),
];

const byId = new Map(THEMES.map((t) => [t.id, t]));

export function findTheme(id: string | null | undefined): Theme | undefined {
  return id ? byId.get(id) : undefined;
}

/** Every theme as a scoped block of custom properties, so any element can opt in with data-theme. */
export function themeStyles(): string {
  return THEMES.map((t) => {
    // :where keeps the default at zero specificity, so it never beats a chosen theme.
    const selector = t.id === DEFAULT_THEME_ID ? `:where(:root),[data-theme="${t.id}"]` : `[data-theme="${t.id}"]`;
    const image = (size: number) =>
      `image-set(url("${t.wallpaper}-${size}.avif") type("image/avif"),url("${t.wallpaper}-${size}.webp") type("image/webp"))`;
    return (
      `${selector}{color-scheme:${t.mode};--bg:${t.background};--fg:${t.foreground};--muted:${t.muted};` +
      `--accent:${t.accent};--error:${t.error};--caret:${t.caret};--selection:${t.selection};` +
      `--art-large:${image(1600)};--art-small:${image(800)};--art-position:${t.imagePosition};` +
      `--art-opacity:${t.imageOpacity};--art-fade:${t.gradientStrength}}`
    );
  }).join('');
}
