import { router } from 'expo-router';

/** Geri: önceki ekrana; önceki ekran yoksa (sayfa yenilendi, bağlantıdan açıldı) ana ekrana. */
export const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));
