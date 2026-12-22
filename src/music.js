// Catalogue de musiques pour les stories.
// Ce sont des morceaux instrumentaux ORIGINAUX (créés pour GrouZ), donc libres de droits.
// Pour ajouter un morceau : dépose le .mp3 dans public/music/ et ajoute une ligne ci-dessous.
export const MUSIC_MOODS = ["Pour toi", "Chill", "Fête", "Énergie", "Pop"];

export const TRACKS = [
  { id: "golden-hour",  title: "Golden Hour",  artist: "GrouZ Studio", mood: "Chill",   dur: 49, c1: "#F7971E", c2: "#FF3CAC" },
  { id: "summer-vibes", title: "Summer Vibes", artist: "GrouZ Studio", mood: "Pop",     dur: 34, c1: "#00C6FF", c2: "#0072FF" },
  { id: "soiree",       title: "Soirée",       artist: "GrouZ Studio", mood: "Fête",    dur: 31, c1: "#E8008A", c2: "#7B2FF7" },
  { id: "energie",      title: "Énergie",      artist: "GrouZ Studio", mood: "Énergie", dur: 27, c1: "#FF512F", c2: "#DD2476" },
  { id: "night-drive",  title: "Night Drive",  artist: "GrouZ Studio", mood: "Chill",   dur: 38, c1: "#0F2027", c2: "#2C5364" },
  { id: "good-morning", title: "Good Morning", artist: "GrouZ Studio", mood: "Pop",     dur: 40, c1: "#F9D423", c2: "#FF4E50" },
  { id: "fiesta",       title: "Fiesta",       artist: "GrouZ Studio", mood: "Fête",    dur: 37, c1: "#11998E", c2: "#38EF7D" },
  { id: "reverie",      title: "Rêverie",      artist: "GrouZ Studio", mood: "Chill",   dur: 28, c1: "#8E2DE2", c2: "#4A00E0" },
].map(t => ({ ...t, file: `/music/${t.id}.mp3` }));
