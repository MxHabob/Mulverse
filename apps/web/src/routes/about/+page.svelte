<svelte:head>
	<title>About — Giats</title>
	<meta
		name="description"
		content="Meet Evangelos Giatsidis, a front-end developer from Thessaloniki, Greece."
	/>
</svelte:head>

<div id="top" class="about-page">
	<section class="about-hero">
		<p class="eyebrow">ABOUT ME / 01</p>
		<h1>Curious by nature.<br /><span>Developer by choice.</span></h1>
		<div class="about-portrait">
			<img src="/portfolio/giats/front.webp" alt="Evangelos Giatsidis" />
			<span>EVANGELOS GIATSIDIS — THESSALONIKI, GREECE</span>
		</div>
	</section>

	<section class="story-section page-grid">
		<p class="eyebrow">THE SHORT VERSION</p>
		<div class="story-copy">
			<h2>Good work starts with curiosity.</h2>
			<p>
				I’m a self-taught front-end developer from Greece who loves turning ideas into clear,
				considered digital experiences. I care about how things look, how they feel, and how
				naturally they work.
			</p>
			<p>
				My path into development taught me to keep learning, ask better questions and find
				thoughtful solutions to tough problems. I bring that mindset to every project.
			</p>
		</div>
	</section>

	<section class="services-section">
		<p class="eyebrow">WHAT I BRING TO THE TABLE</p>
		<h2>From the first idea<br />to the final detail.</h2>
		<div class="service-list">
			<div><span>01</span><h3>Creative development</h3><span>Design-minded code</span></div>
			<div><span>02</span><h3>Interactive experiences</h3><span>Motion &amp; WebGL</span></div>
			<div><span>03</span><h3>Front-end engineering</h3><span>Fast, responsive, accessible</span></div>
		</div>
	</section>
</div>

<style>
	.about-page {
		background: var(--portfolio-white);
		color: var(--portfolio-ink);
	}

	.eyebrow {
		font-size: 0.68rem;
		letter-spacing: 0.12em;
	}

	.about-hero {
		padding: clamp(9rem, 18vh, 15rem) var(--portfolio-gutter) 0;
	}

	.about-hero h1 {
		margin: 2rem 0 clamp(3rem, 7vw, 7rem);
		font-size: clamp(3.2rem, 8vw, 8rem);
		font-weight: 500;
		letter-spacing: -0.08em;
		line-height: 0.98;
	}

	.about-hero h1 span {
		font-weight: 650;
	}

	.about-portrait {
		position: relative;
		height: min(74vw, 68rem);
		min-height: 26rem;
		overflow: hidden;
		border-radius: clamp(0.7rem, 1.5vw, 1.5rem);
		background: var(--portfolio-gray);
	}

	.about-portrait img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: center 33%;
	}

	.about-portrait span {
		position: absolute;
		right: 1.25rem;
		bottom: 1.25rem;
		left: 1.25rem;
		color: white;
		font-size: 0.65rem;
		letter-spacing: 0.1em;
		text-shadow: 0 1px 5px rgb(0 0 0 / 65%);
	}

	.story-section {
		padding: clamp(6rem, 13vw, 13rem) var(--portfolio-gutter);
	}

	.story-section > .eyebrow {
		grid-column: 1 / 5;
	}

	.story-copy {
		grid-column: 7 / 15;
		max-width: 52rem;
	}

	.story-copy h2,
	.services-section h2 {
		margin-bottom: 2rem;
		font-size: clamp(2.4rem, 5.3vw, 5.3rem);
		font-weight: 550;
		letter-spacing: -0.075em;
		line-height: 1;
	}

	.story-copy p {
		max-width: 38rem;
		font-size: clamp(1rem, 1.4vw, 1.35rem);
		line-height: 1.5;
	}

	.story-copy p + p {
		margin-top: 1rem;
	}

	.services-section {
		background: #e4e9e4;
		padding: clamp(5rem, 10vw, 10rem) var(--portfolio-gutter);
	}

	.services-section h2 {
		margin-top: 3rem;
	}

	.service-list {
		margin-top: clamp(4rem, 8vw, 8rem);
		border-top: 1px solid rgb(40 40 43 / 25%);
	}

	.service-list > div {
		display: grid;
		grid-template-columns: 1fr 8fr 3fr;
		align-items: center;
		gap: 1rem;
		border-bottom: 1px solid rgb(40 40 43 / 25%);
		padding: 1.3rem 0;
	}

	.service-list span {
		font-size: 0.68rem;
	}

	.service-list h3 {
		font-size: clamp(1.3rem, 2.5vw, 2.5rem);
		font-weight: 500;
		letter-spacing: -0.05em;
	}

	@media (max-width: 811px) {
		.about-portrait {
			height: 115vw;
		}

		.story-section {
			gap: 2rem;
		}

		.story-section > .eyebrow,
		.story-copy {
			grid-column: 1 / -1;
		}

		.service-list > div {
			grid-template-columns: 2rem 1fr;
		}

		.service-list > div > span:last-child {
			grid-column: 2;
		}
	}
</style>
