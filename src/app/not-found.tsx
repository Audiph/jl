import type { Metadata } from 'next';
import { Container } from '../components/container';
import { FIRST_SCREEN_BAND } from '../components/section-band';
import { TextLink } from '../components/text-link';
import { LinkLabel, NotFoundText } from '../copy';
import { Route } from '../routes';

export const metadata: Metadata = {
  title: NotFoundText.Title,
};

const NotFound = () => (
  <section className={FIRST_SCREEN_BAND}>
    <Container>
      <h1 className="type-title text-balance">{NotFoundText.Title}</h1>
      <p className="mt-4 max-w-lead type-lead text-pretty text-muted-foreground">
        {NotFoundText.Body}
      </p>
      <p className="mt-8">
        <TextLink href={Route.Home}>{LinkLabel.GoHome}</TextLink>
      </p>
    </Container>
  </section>
);

export default NotFound;
