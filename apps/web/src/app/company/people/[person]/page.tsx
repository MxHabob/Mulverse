import { getPerson, getPersonSlugs } from '@mulverse/content';
import { notFound } from 'next/navigation';
import PersonProfile from '@/components/widgets/person-profile/person-profile';

export function generateStaticParams() {
    return getPersonSlugs().map((person) => ({ person }));
}

export default async function PersonPage({ params }: { params: Promise<{ person: string }> }) {
    const { person } = await params;
    const content = getPerson(person);

    if (!content) notFound();

    return <PersonProfile key={content.profile.slug} content={content} />;
}