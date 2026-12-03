import Link from "next/link";

export default function NotFound() {
  return (
    <main className="page message-page">
      <h1>Page not found</h1>
      <p>This demo has only one page: the sustainable paddy score card.</p>
      <Link href="/" className="reset">
        Go to the score card
      </Link>
    </main>
  );
}
