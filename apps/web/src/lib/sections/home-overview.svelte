<script lang="ts">
	import { ArrowUpRight, Card, CardContent, CardHeader, CardTitle } from '@mulverse/ui';

	let { locale }: { locale: 'en' | 'ar' } = $props();
	const capabilities = [
		{
			number: '01',
			title: { en: 'Digital products', ar: 'المنتجات الرقمية' },
			description: {
				en: 'From first principles to polished, useful experiences people return to.',
				ar: 'من الفكرة الأولى إلى تجارب متقنة ونافعة يعود إليها الناس.'
			}
		},
		{
			number: '02',
			title: { en: 'Intelligent systems', ar: 'الأنظمة الذكية' },
			description: {
				en: 'Thoughtful applications of AI, data, and engineering to real problems.',
				ar: 'تطبيق مدروس للذكاء الاصطناعي والبيانات والهندسة لحل تحديات حقيقية.'
			}
		},
		{
			number: '03',
			title: { en: 'Immersive worlds', ar: 'عوالم تفاعلية' },
			description: {
				en: 'Interactive spaces that make complex ideas feel tangible and alive.',
				ar: 'مساحات تفاعلية تجعل الأفكار المعقدة محسوسة وحيوية.'
			}
		}
	] as const;
</script>

<section id="approach" class="overview" aria-labelledby="overview-title">
	<div class="section-shell">
		<div class="overview__intro">
			<p class="section-kicker">{locale === 'ar' ? 'ما وراء المألوف' : 'Beyond the expected'}</p>
			<h2 id="overview-title">
				{locale === 'ar'
					? 'التقنية ليست الوجهة. بل ما تتيحه.'
					: 'Technology is not the destination. It is what it makes possible.'}
			</h2>
			<p>
				{locale === 'ar'
					? 'نبدأ من احتياج حقيقي، ونبني حوله بوضوح — من الأنظمة الأساسية إلى التفاصيل التي تمنح كل تجربة معناها.'
					: 'We start with a real need and build around it with intention — from the underlying systems to the details that give an experience meaning.'}
			</p>
		</div>

		<div id="capabilities" class="capabilities">
			{#each capabilities as capability (capability.number)}
				<Card class="capability-card">
					<CardHeader>
						<span class="capability-card__number">{capability.number}</span>
						<CardTitle>{capability.title[locale]}</CardTitle>
					</CardHeader>
					<CardContent>
						<p>{capability.description[locale]}</p>
						<ArrowUpRight class="capability-card__arrow" size={18} aria-hidden="true" />
					</CardContent>
				</Card>
			{/each}
		</div>
	</div>
</section>

<style>
	.overview {
		padding-block: clamp(5rem, 10vw, 9rem);
		border-top: 1px solid var(--border);
		background: color-mix(in oklch, var(--card), var(--background) 48%);
	}

	.section-shell {
		width: min(100% - 3rem, 80rem);
		margin-inline: auto;
	}

	.overview__intro {
		display: grid;
		max-width: 55rem;
		grid-template-columns: minmax(9rem, 0.55fr) 1.45fr;
		column-gap: 2rem;
	}

	.section-kicker {
		margin: 0.7rem 0 0;
		color: var(--primary-foreground);
		font-size: 0.74rem;
		font-weight: 650;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}

	h2 {
		grid-column: 2;
		margin: 0;
		font-size: clamp(2.2rem, 5vw, 4.4rem);
		font-weight: 550;
		letter-spacing: -0.065em;
		line-height: 1.08;
	}

	.overview__intro > p:last-child {
		grid-column: 2;
		max-width: 36rem;
		margin: 1.4rem 0 0;
		color: var(--muted-foreground);
		font-size: 1rem;
		line-height: 1.8;
	}

	.capabilities {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 1rem;
		margin-top: clamp(3rem, 7vw, 5.5rem);
	}

	:global(.capability-card) {
		min-height: 15rem;
		border-radius: 1rem;
		box-shadow: var(--shadow-card);
		transition:
			transform var(--motion-standard) var(--motion-ease-standard),
			border-color var(--motion-standard) var(--motion-ease-standard);
	}

	:global(.capability-card):hover {
		transform: translateY(-4px);
		border-color: color-mix(in oklch, var(--primary), var(--border) 55%);
	}

	.capability-card__number {
		color: var(--muted-foreground);
		font-size: 0.7rem;
		letter-spacing: 0.08em;
	}

	:global(.capability-card) :global([data-slot='card-title']) {
		margin-top: 2rem;
		font-size: 1.25rem;
		font-weight: 570;
		letter-spacing: -0.03em;
	}

	:global(.capability-card) :global([data-slot='card-content']) {
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		gap: 1rem;
		height: 100%;
		color: var(--muted-foreground);
		font-size: 0.87rem;
		line-height: 1.65;
	}

	:global(.capability-card) :global([data-slot='card-content'] p) {
		max-width: 17rem;
		margin: 0;
	}

	:global(.capability-card__arrow) {
		flex: 0 0 auto;
		color: var(--primary-foreground);
	}

	@media (max-width: 54rem) {
		.capabilities {
			grid-template-columns: 1fr;
		}

		:global(.capability-card) {
			min-height: 12rem;
		}
	}

	@media (max-width: 46rem) {
		.section-shell {
			width: min(100% - 2rem, 80rem);
		}

		.overview__intro {
			grid-template-columns: 1fr;
		}

		.section-kicker,
		h2,
		.overview__intro > p:last-child {
			grid-column: 1;
		}

		.section-kicker {
			margin-bottom: 1.5rem;
		}
	}
</style>
