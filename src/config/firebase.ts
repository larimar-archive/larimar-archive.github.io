export const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyANn6qgeszjZuRFSOtsidFi64YIwais6yg',
  authDomain: 'larimar-archive.firebaseapp.com',
  projectId: 'larimar-archive',
  storageBucket: 'larimar-archive.firebasestorage.app',
  messagingSenderId: '357463478411',
  appId: '1:357463478411:web:a9e54a5b208fe4feb1048e',
} as const;

export const REACTION_ITEMS = [
  { key: 'like', emoji: '👍', label: '좋아요' },
  { key: 'bookmark', emoji: '📌', label: '저장각' },
  { key: 'useful', emoji: '🔥', label: '유용해요' },
  { key: 'godpatch', emoji: '🎉', label: '갓패치' },
  { key: 'wow', emoji: '😮', label: '놀라워요' },
  { key: 'sad', emoji: '😢', label: '아쉬워요' },
] as const;

export type ReactionKey = (typeof REACTION_ITEMS)[number]['key'];
