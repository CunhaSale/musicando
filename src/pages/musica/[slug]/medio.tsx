import Link from "next/link";
import { useRouter } from "next/router";
import { ChordPlayer, SONGS_MEDIO } from "@/components/songs";

export default function MediumSongPage() {
  const router = useRouter();
  const slug = Array.isArray(router.query.slug) ? router.query.slug[0] : router.query.slug;

  if (!router.isReady) return null;

  const song = SONGS_MEDIO.find((item) => item.slug === slug);

  return (
    <main className="min-h-screen font-sans">
      <header className="mx-auto max-w-5xl px-6 pt-10">
        <Link href="/" className="font-display text-2xl font-extrabold text-primary">← Musicando</Link>
      </header>
      {song ? (
        <ChordPlayer song={song} full />
      ) : (
        <section className="mx-auto max-w-5xl px-6 py-16">
          <h1 className="font-display text-4xl font-extrabold text-foreground">Música não encontrada</h1>
          <p className="mt-3 text-muted-foreground">Esta música não possui partitura no nível médio.</p>
        </section>
      )}
    </main>
  );
}
