import type { Metadata } from 'next';
import { Container } from '../components/container';
import { TextLink } from '../components/text-link';
import { LinkLabel, NotFoundText } from '../copy';
import { Route } from '../routes';

export const metadata: Metadata = {
  title: NotFoundText.Title,
};

const NotFound = () => (
  <section className="py-24">
    <Container>
      <h1 className="text-title text-balance">{NotFoundText.Title}</h1>
      <p className="mt-4 text-body">{NotFoundText.Body}</p>
      <p className="mt-8">
        <TextLink href={Route.Home}>{LinkLabel.GoHome}</TextLink>
      </p>
    </Container>
  </section>
);

export default NotFound;
