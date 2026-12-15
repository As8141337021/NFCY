import Image from 'next/image';
import styles from './stand-designs.module.css';

const designs = [
  { name: 'Rose Duet', image: 'rose-duet', description: 'A two-tone stand for two actions, such as Google Reviews and Instagram.' },
  { name: 'Ivory Arch', image: 'ivory-arch', description: 'A satin ivory acrylic arch for two links, such as Instagram and payments.' },
  { name: 'Obsidian Crest', image: 'obsidian-crest', description: 'A black and champagne stand with one focal scan area for reviews or social links.' },
  { name: 'Facet Trio', image: 'facet-trio', description: 'A faceted countertop stand with three scan areas for reviews, social links and payments.' },
  { name: 'Link Bar', image: 'link-bar', description: 'A low, wide countertop stand for WhatsApp, Instagram and a third link of your choice.' },
  { name: 'Menu Solo', image: 'menu-solo', description: 'A matte ivory acrylic stand with one scan area for a menu or catalogue.' },
] as const;

export default function StandDesigns() {
  return (
    <section className={styles.section} id="stand-designs" aria-labelledby="stand-designs-title">
      <div className="wrap">
        <h2 className="h2" id="stand-designs-title">Countertop stand designs</h2>
        <p className={styles.intro}>Explore six acrylic stand designs. Prices will be announced separately.</p>
        <div className={styles.grid}>
          {designs.map((design) => (
            <article key={design.image} className={styles.card}>
              <div className={styles.visual}>
                <Image
                  src={`/images/stand-designs/${design.image}.webp`}
                  alt={`${design.name} countertop stand concept`}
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
        <p className={styles.note}>Concept images show placeholder scan panels. Designs are preview-only for now.</p>
      </div>
    </section>
  );
}
