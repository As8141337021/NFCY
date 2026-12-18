import { env } from '@/lib/env';
import Image from 'next/image';
import styles from './stand-designs.module.css';

const designs = [
  { name: 'Layered Duo', image: 'layered-duo', description: 'Layered black and ivory panels with a rounded front.' },
  { name: 'Ivory Arch', image: 'ivory-arch', description: 'An upright ivory arch with a rose-toned base.' },
  { name: 'Counter Solo', image: 'counter-solo', description: 'A compact black rectangle with a gold-toned foot.' },
  { name: 'Obsidian Crest', image: 'obsidian-crest', description: 'A curved black stand framed by a gold accent.' },
  { name: 'Facet Trio', image: 'facet-trio', description: 'A geometric ivory stand with a rose-toned base.' },
  { name: 'Counter Trio Set', image: 'counter-trio-set', description: 'Three low-profile white stands in a matching set.' },
  { name: 'Link Bar', image: 'link-bar', description: 'A wide white display with a slim gold-toned base.' },
  { name: 'Menu Solo', image: 'menu-solo', description: 'A compact upright ivory display for a menu or catalogue.' },
] as const;

export default function StandDesigns() {
  return (
    <section className={styles.section} id="stand-designs" aria-labelledby="stand-designs-title">
      <div className="wrap">
        <h2 className="h2" id="stand-designs-title">Countertop stand designs</h2>
        <p className={styles.intro}>We also offer acrylic countertop stands for Google reviews, menus, and contact sharing.</p>
        <p>
          <a className="btn btn-accent"
            href={`https://wa.me/${env.whatsapp}?text=${encodeURIComponent('Hi Kagzi, I’d like to enquire about your countertop stand designs.')}`}
            target="_blank" rel="noopener noreferrer">
            Inquire now on WhatsApp
          </a>
        </p>
        <div className={styles.grid}>
          {designs.map((design) => (
            <article key={design.image} className={styles.card}>
              <div className={styles.visual}>
                <Image
                  src={`/images/stand-photos/${design.image}.webp`}
                  alt={`${design.name} countertop stand`}
                  fill
                  sizes="(max-width: 599px) 92vw, (max-width: 959px) 46vw, 31vw"
                />
              </div>
              <div className={styles.details}>
                <h3>{design.name}</h3>
                <p>{design.description}</p>
              </div>
            </article>
          ))}
        </div>
        <p className={styles.note}>Sample stand photos with client branding and scan codes removed.</p>
      </div>
    </section>
  );
}
