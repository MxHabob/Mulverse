import { getPerson, getPersonSlugs } from '@mulverse/content';
import Link from 'next/link';

export default function PeoplePage() {
  const profiles = getPersonSlugs()
    .map((slug) => getPerson(slug))
    .filter((profile): profile is NonNullable<typeof profile> => Boolean(profile));

  return (
    <main>
      <header>
        <p>People</p>
        <h1>Meet the people behind the work.</h1>
      </header>
      <ul>
        {profiles.map(({ profile }) => (
          <li key={profile.slug}>
            <Link href={`/company/people/${profile.slug}`}>
              <span>{profile.name}</span>
              <span>{profile.role}</span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
