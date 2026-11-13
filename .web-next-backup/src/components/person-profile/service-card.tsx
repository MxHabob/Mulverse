import type { Service } from '@mulverse/content';

type ServiceCardProps = {
    card: Service;
};

export default function ServiceCard({ card }: ServiceCardProps): React.ReactElement {
    return (
        <div className={`card card-${card.color}`}>
            <div className={`card-sticker sticker-${card.sticker}`}>
                <img
                    src={`/assets/Card-Sticker SVG/sticker-${card.sticker}.svg`}
                    alt=""
                    width="100%"
                    loading="lazy"
                    aria-hidden="true"
                />
            </div>
            <h3 className="card-title">{card.title}</h3>
            <svg width="100%" height="10" className="card-divider-svg" aria-hidden="true">
                <use href="#card-divider" />
            </svg>
            <ul className="card-list">
                {card.services.map((service) => (
                    <li key={service}>
                        <svg xmlns="http://www.w3.org/2000/svg" width="13" height="16" className="services-card__bullet-svg" aria-hidden="true">
                            <use href="#bullet-icon" />
                        </svg>
                        {service}
                    </li>
                ))}
            </ul>
        </div>
    );
}