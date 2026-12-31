import type { Metadata } from 'next';
import { Column } from '../components/column';
import { TextLink } from '../components/text-link';
import { LinkLabel, NotFoundText } from '../copy';
import { Route } from '../routes';

export const metadata: Metadata = {
  title: NotFoundText.Title,
};

const NotFound = () => (
  <section className="pt-10">
    <Column>
      <h1 className="font-medium">{NotFoundText.Title}</h1>
      <p className="text-muted-foreground">{NotFoundText.Body}</p>
      <p className="mt-6 text-muted-foreground">
        <TextLink href={Route.Home}>{LinkLabel.GoHome}</TextLink>
      </p>
    </Column>
  </section>
);

export default NotFound;
