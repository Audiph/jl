import type { Metadata } from 'next';

export const metadata: Metadata = {
  alternates: { canonical: '/' },
};

const HomePage = () => (
  <main>
    <h1>Jeff Lagarde</h1>
    <p>Full stack software engineer</p>
  </main>
);

export default HomePage;
