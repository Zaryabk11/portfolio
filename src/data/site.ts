export const links = {
  github: 'https://github.com/Zaryabk11',
  linkedin: 'https://www.linkedin.com/in/Zaryab-Hassan99',
};

export const playlist = {
  title: 'Spotify playlist: Exquisite Music',
  embed: 'https://open.spotify.com/embed/playlist/1dnaitU5H8EzK7V2vPyXnt?utm_source=generator&theme=0',
};

export const dota = {
  id: '1145934966',
  rank: 'Legend III',
  persona: 'Radhan',
  profile: 'https://www.dotabuff.com/players/1145934966',
};

export interface Book {
  title: string;
  author: string | null;
  note: 'Reading it now.' | 'Read.';
  cover: string | null;
  height: number;
  bg?: string;
  fg?: string;
  outline?: boolean;
  reading?: boolean;
}

export const books: Book[] = [
  { title: 'Letters to Felice', author: 'Franz Kafka', note: 'Reading it now.', cover: 'covers/felice.jpg', height: 188, reading: true },
  { title: 'The Art of Psychology', author: null, note: 'Read.', cover: null, height: 200, bg: '#3B4A42' },
  { title: 'To Kill a Mockingbird', author: 'Harper Lee', note: 'Read.', cover: 'covers/mockingbird.jpg', height: 172 },
  { title: 'The Richest Man in Babylon', author: 'George S. Clason', note: 'Read.', cover: 'covers/babylon.jpg', height: 184, bg: '#B9BEB2', fg: 'var(--pine)' },
  { title: 'The Subtle Art of Not Giving a F*ck', author: 'Mark Manson', note: 'Read.', cover: 'covers/subtle-art.jpg', height: 196, bg: '#E9ECE4', fg: 'var(--pine)', outline: true },
];

export const shelfCaption =
  'I lean toward Dostoevsky, philosophy and abstraction. Right now it’s Kafka’s letters to Felice.';
