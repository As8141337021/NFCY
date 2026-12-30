'use client';

import { useId, useRef, useState } from 'react';
import type { ProfileView, BusinessView } from '@/lib/profile';
import { profileDesign, profileAccent } from '@/lib/profile-design';
import { api, rupees } from '@/lib/client';
import {
  SOCIAL_ICONS, SOCIAL_LABELS, IconWhatsApp, IconPhone, IconMail,
  IconMap, IconGlobe, IconDownload, IconCheck, IconExternal, IconCake,
} from '@/components/icons';

type Mode = 'preview' | 'live';

type Props = {
  p: ProfileView;
  mode: Mode;
  /** Live only: where the visitor came from, for the analytics. */
  source?: string | null;
  shareUrl?: string;
};

const DAY_NAMES: Record<string, string> = {
  mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday',
  fri: 'Friday', sat: 'Saturday', sun: 'Sunday',
};

/** The accent as an rgba string, for the soft fills behind badges. */
function rgba(hex: string, a: number): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return `rgba(52,224,240,${a})`;
  const n = parseInt(m[1], 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

/**
 * Dark text on a light accent, light text on a dark one.
 * The Design tab lets anyone pick any colour, and a "Save contact" button
 * nobody can read is not a design choice.
 */
function readableInk(hex: string): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return '#06080C';
  const n = parseInt(m[1], 16);
  const chan = (c: number) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  const L = 0.2126 * chan((n >> 16) & 255) + 0.7152 * chan((n >> 8) & 255) + 0.0722 * chan(n & 255);
  const onBlack = (L + 0.05) / 0.05;
  const onWhite = 1.05 / (L + 0.05);
  return onBlack >= onWhite ? '#06080C' : '#FFFFFF';
}

export default function ProfileRender({ p, mode, source, shareUrl }: Props) {
  const live = mode === 'live';
  const photoDialog = useRef<HTMLDialogElement>(null);
  const exchangeDialog = useRef<HTMLDialogElement>(null);
  function saveContact(e: React.MouseEvent<HTMLAnchorElement>) {
    guard(e);
    if (p.leadFormEnabled) exchangeDialog.current?.showModal();
    // The download is independent of sharing details. The server tracks it.
  }
  const design = profileDesign(p.template);
  const signaturePalette = p.username.toLowerCase() === 'arihantsurana';
  const accent = signaturePalette ? '#ed559a' : profileAccent(design.theme, p.accentColor);

  const products = p.products.filter((product) => product.active);
  const gallery = p.gallery.filter((item) => item.url);
  const active = p.businesses.filter((b) => b.active);
  // the one a visitor meets first, then everything else they also run
  const b = active.find((x) => x.isPrimary) ?? active[0] ?? null;
  const others = active.filter((x) => x !== b);

  const phone = p.phone || b?.phone || null;
  const whatsapp = p.whatsapp || b?.whatsapp || null;
  const email = p.email || b?.email || null;
  const website = p.website || b?.website || null;
  // the main business shows its own address and map link, falling back to the
  // profile's, so nothing entered anywhere is lost and nothing appears twice
  const bizAddress = b ? b.address || p.address || null : null;
  const bizMaps = b ? b.mapsUrl || p.mapsUrl || null : null;

  function hit(type: string, label?: string) {
    if (!live) return;
    void api('/api/track', {
      json: { profileId: p.id, type, label: label ?? null, source: source ?? null },
      keepalive: true,
    } as RequestInit & { json: unknown });
  }

  /** In the preview nothing should navigate away from the editor. */
  const guard = (e: React.MouseEvent) => {
    if (!live) e.preventDefault();
  };

  const initials = p.fullName
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  return (
    <div
      className={`pp pp-${design.theme} pp-template-${design.template} profile-type-${design.resolvedTypography}${live ? '' : ' pp-preview'}${signaturePalette ? ' pp-violet-signature' : ''}`}
      style={
        {
          // the whole profile, buttons included, takes the colour they picked
          '--pp-accent': accent,
          '--accent': accent,
          '--accent-hover': accent,
          '--accent-muted': rgba(accent, 0.16),
          '--ink': readableInk(accent),
        } as React.CSSProperties
      }
    >
      <div className={p.coverUrl ? 'pp-cover pp-cover-photo' : 'pp-cover'}>
        {p.coverUrl ? <img src={p.coverUrl} alt="" /> : null}
      </div>

      <div className="pp-body">
        {p.photoUrl ? (
          <>
            <button type="button" className="pp-avatar pp-avatar-button" aria-label={`View full photo of ${p.fullName}`} onClick={() => photoDialog.current?.showModal()}>
              <img src={p.photoUrl} alt={p.fullName} />
            </button>
            <dialog ref={photoDialog} className="pp-photo-dialog" aria-label={`Photo of ${p.fullName}`} onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
              <div className="pp-photo-content">
                <button type="button" className="btn btn-quiet" onClick={() => photoDialog.current?.close()} autoFocus aria-label="Close photo">✕</button>
                <img src={p.photoUrl} alt={p.fullName} loading="lazy" />
              </div>
            </dialog>
          </>
        ) : (
          <div className="pp-avatar" aria-hidden="true">{initials || '?'}</div>
        )}

        <h1 className="pp-name">
          {p.fullName}
          {p.verified ? (
            <span className="pp-verified" title="Verified by Kagzi">
              <IconCheck /> Verified
            </span>
          ) : null}
        </h1>

        {(p.designation || p.company || b?.name) && (
          <p className="pp-role">
            {p.designation}
            {p.designation && (p.company || b?.name) ? ' at ' : ''}
            {p.company || b?.name}
          </p>
        )}

        {p.bio ? <p className="pp-bio">{p.bio}</p> : null}

        {p.birthday ? (
          <p className="pp-birthday">
            <IconCake /> Birthday {p.birthday}
          </p>
        ) : null}

        {/* the actions a visitor most likely wants */}
        <div className="pp-actions">
          <a
            className="btn btn-accent wide"
            href={live ? `/api/profile/${p.id}/vcard` : '#'}
            onClick={saveContact}
          >
            <IconDownload /><span>Save contact</span>
          </a>

          {p.leadFormEnabled ? <button type="button" className="btn btn-ghost wide" onClick={() => exchangeDialog.current?.showModal()}><IconExternal /><span>Exchange contact</span></button> : null}

          {whatsapp ? (
            <a
              className="btn btn-ghost"
              href={`https://wa.me/91${whatsapp}${p.whatsappNote ? `?text=${encodeURIComponent(p.whatsappNote)}` : ''}`}
              target="_blank" rel="noopener"
              onClick={(e) => { guard(e); hit('CLICK_WHATSAPP'); }}
            >
              <IconWhatsApp /><span>WhatsApp</span>
            </a>
          ) : null}

          {phone ? (
            <a className="btn btn-ghost" href={`tel:+91${phone}`} onClick={(e) => { guard(e); hit('CLICK_CALL'); }}>
              <IconPhone /><span>Call</span>
            </a>
          ) : null}

          {/* No Directions here. Each business carries its own, in its own block,
              so a person with three shops does not get three identical buttons
              at the top of the page pointing at whichever address won. */}

          {email ? (
            <a className="btn btn-ghost" href={`mailto:${email}`} onClick={(e) => { guard(e); hit('CLICK_EMAIL'); }}>
              <IconMail /><span>Email</span>
            </a>
          ) : null}

          {website ? (
            <a className="btn btn-ghost" href={website} target="_blank" rel="noopener" onClick={(e) => { guard(e); hit('CLICK_WEBSITE'); }}>
              <IconGlobe /><span>Website</span>
            </a>
          ) : null}
          {p.referralOffer && p.referralAudience && shareUrl ? (
            <ReferralButton name={p.fullName} company={p.company || b?.name} offer={p.referralOffer}
              audience={p.referralAudience} url={shareUrl} live={live} />
          ) : null}
        </div>

        {p.introVideoUrl ? (
          <details className="pp-section pp-disclosure">
            <summary><span className="pp-section-icon"><IconExternal /></span><span>Business introduction</span></summary>
            <video className="pp-intro-video" src={p.introVideoUrl} controls playsInline preload="none"
              poster={p.coverUrl ?? undefined} aria-label={`Business introduction by ${p.fullName}`} />
          </details>
        ) : null}

        {/* The main business, with everything that was entered for it.
            It used to render only when "About" was filled in, so a logo, a
            category, an address and a GST number that someone had carefully
            typed never reached the page at all. */}
        {b ? (
          <details className="pp-section pp-disclosure">
            <summary><span className="pp-section-icon">{b.logoUrl ? <img src={b.logoUrl} alt="" loading="lazy" /> : <IconGlobe />}</span><span>{b.name}</span></summary>

            <div className="pp-biz-card">
              <div className="pp-biz-main">
                {b.logoUrl ? (
                  <img src={b.logoUrl} alt={b.name} loading="lazy" decoding="async" />
                ) : (
                  <span className="pp-org-mark" aria-hidden="true">{b.name.slice(0, 2).toUpperCase()}</span>
                )}
                <div className="grow">
                  {/* the name is already the section heading above */}
                  {b.category ? <p className="pp-biz-cat">{b.category}</p> : <b className="pp-biz-name">{b.name}</b>}
                </div>
              </div>

              {b.about ? <p className="pp-biz-about">{b.about}</p> : null}

              {(bizAddress || b.phone || b.whatsapp || b.email || b.website || b.gstNumber) ? (
                <dl className="pp-biz-rows">
                  {bizAddress ? (
                    <div><dt><IconMap /> Address</dt><dd>{bizAddress}</dd></div>
                  ) : null}
                  {b.phone ? (
                    <div><dt><IconPhone /> Phone</dt><dd><a href={`tel:+91${b.phone}`} onClick={(e) => { guard(e); hit('CLICK_CALL', b.name); }}>+91 {b.phone}</a></dd></div>
                  ) : null}
                  {b.whatsapp && b.whatsapp !== b.phone ? (
                    <div><dt><IconWhatsApp /> WhatsApp</dt><dd><a href={`https://wa.me/91${b.whatsapp}`} target="_blank" rel="noopener" onClick={(e) => { guard(e); hit('CLICK_WHATSAPP', b.name); }}>+91 {b.whatsapp}</a></dd></div>
                  ) : null}
                  {b.email ? (
                    <div><dt><IconMail /> Email</dt><dd><a href={`mailto:${b.email}`} onClick={(e) => { guard(e); hit('CLICK_EMAIL', b.name); }}>{b.email}</a></dd></div>
                  ) : null}
                  {b.website ? (
                    <div><dt><IconGlobe /> Website</dt><dd><a href={b.website} target="_blank" rel="noopener" onClick={(e) => { guard(e); hit('CLICK_WEBSITE', b.name); }}>{b.website.replace(/^https?:\/\//, '')}</a></dd></div>
                  ) : null}
                  {b.gstNumber ? (
                    <div><dt>GST</dt><dd className="num">{b.gstNumber}</dd></div>
                  ) : null}
                </dl>
              ) : null}

              {(bizMaps || b.googleReviewUrl || b.instagramUrl) ? (
                <div className="pp-biz-links">
                  {bizMaps ? (
                    <a className="btn btn-ghost btn-sm" href={bizMaps} target="_blank" rel="noopener"
                       onClick={(e) => { guard(e); hit('CLICK_MAPS', b.name); }}>
                      <IconMap /> Directions
                    </a>
                  ) : null}
                  {b.googleReviewUrl ? (
                    <a className="btn btn-ghost btn-sm" href={b.googleReviewUrl} target="_blank" rel="noopener"
                       onClick={(e) => { guard(e); hit('REVIEW_REDIRECT', b.name); }}>
                      <IconExternal /> Write a review
                    </a>
                  ) : null}
                  {b.instagramUrl ? (
                    <a className="btn btn-ghost btn-sm" href={b.instagramUrl} target="_blank" rel="noopener"
                       onClick={(e) => { guard(e); hit('CLICK_LINK', b.name); }}>
                      <IconExternal /> Instagram
                    </a>
                  ) : null}
                </div>
              ) : null}
            </div>
          </details>
        ) : null}

        {b?.showHours && b.hours && b.hours.length > 0 ? (
          <details className="pp-section pp-disclosure">
            <summary><span className="pp-section-icon"><IconCake /></span><span>Opening hours</span></summary>
            <div className="pp-hours">
              {b.hours.map((h) => (
                <div key={h.day}>
                  <span>{DAY_NAMES[h.day] ?? h.day}</span>
                  <span className={h.closed ? 'muted' : ''}>{h.closed ? 'Closed' : `${h.open} to ${h.close}`}</span>
                </div>
              ))}
            </div>
          </details>
        ) : null}

        {/* everything else this person runs */}
        {others.length > 0 && (
          <details className="pp-section pp-disclosure">
            <summary><span className="pp-section-icon"><IconGlobe /></span><span>{others.length === 1 ? 'Also runs' : 'Also runs these'}</span></summary>
            <div className="stack-sm">
              {others.map((biz) => (
                <OtherBusiness key={biz.id} biz={biz} live={live} guard={guard} hit={hit} />
              ))}
            </div>
          </details>
        )}

        {p.documents.filter((d) => d.active).length > 0 && (
          <details className="pp-section pp-disclosure">
            <summary><span className="pp-section-icon"><IconDownload /></span><span>Files you can download</span></summary>
            <div className="stack-sm">
              {p.documents.filter((d) => d.active).map((d) => (
                <a
                  key={d.id}
                  className="pp-doc"
                  href={live ? `/api/profile/${p.id}/documents/${d.id}/open` : '#'}
                  target="_blank"
                  rel="noopener"
                  onClick={(e) => { guard(e); hit('DOCUMENT_OPENED', d.title); }}
                >
                  <span className="pp-doc-mark" aria-hidden="true">PDF</span>
                  <span className="grow">
                    <b>{d.title}</b>
                    {d.description ? <span className="muted tiny">{d.description}</span> : null}
                  </span>
                  <span className="pp-doc-size">{d.sizeLabel}</span>
                  <IconDownload />
                </a>
              ))}
            </div>
          </details>
        )}

        {p.services.filter((s) => s.active).length > 0 && (
          <details className="pp-section pp-disclosure">
            <summary><span className="pp-section-icon"><IconCheck /></span><span>Services</span></summary>
            <div className="stack-sm">
              {p.services.filter((s) => s.active).map((s) => (
                <a
                  key={s.id}
                  className="pp-card"
                  href={s.bookingUrl || '#'}
                  target={s.bookingUrl ? '_blank' : undefined}
                  rel="noopener"
                  onClick={(e) => { if (!s.bookingUrl) e.preventDefault(); else { guard(e); hit('CLICK_SERVICE', s.name); } }}
                >
                  {s.imageUrl ? <img src={s.imageUrl} alt="" loading="lazy" decoding="async" /> : null}
                  <span className="grow">
                    <b>{s.name}</b>
                    {s.description ? <p>{s.description}</p> : null}
                    {s.durationMin ? <p className="tiny">{s.durationMin} minutes</p> : null}
                  </span>
                  {s.priceMinor != null ? <span className="pp-price">{rupees(s.priceMinor)}</span> : null}
                </a>
              ))}
            </div>
          </details>
        )}

        {products.length > 0 && (
          <details className="pp-section pp-disclosure">
            <summary><span className="pp-section-icon"><IconCheck /></span><span>Products</span></summary>
            <div className="pp-products">
              {products.map((product) => (
                <article key={product.id} className="pp-product">
                  <div className="pp-product-image">
                    {product.imageUrl ? (
                      <img src={product.imageUrl} alt="" loading="lazy" decoding="async" />
                    ) : (
                      <span aria-hidden="true">{product.name.trim().slice(0, 1).toUpperCase()}</span>
                    )}
                  </div>
                  <div className="pp-product-info">
                    <h3>{product.name}</h3>
                    {product.description ? <p>{product.description}</p> : null}
                    {product.priceMinor != null ? <span className="pp-price">{rupees(product.priceMinor)}</span> : null}
                    {product.url ? (
                      <a className="btn btn-accent pp-buy" href={product.url} target="_blank" rel="noopener noreferrer"
                        onClick={(event) => { guard(event); hit('CLICK_PRODUCT', product.name); }}>
                        {product.buttonLabel || 'Buy now'}
                      </a>
                    ) : null}
                  </div>
                </article>
              ))}
            </div>
          </details>
        )}

        {gallery.length > 0 ? <ProfileGallery items={gallery} /> : null}

        {/* networking bodies: BNI, Rotary, a chamber of commerce */}
        {p.affiliations.length > 0 && (
          <details className="pp-section pp-disclosure">
            <summary><span className="pp-section-icon"><IconGlobe /></span><span>Member of</span></summary>
            <div className="pp-orgs">
              {p.affiliations.map((a) => {
                const inner = (
                  <>
                    {a.logoUrl ? (
                      <img src={a.logoUrl} alt="" loading="lazy" decoding="async" />
                    ) : (
                      <span className="pp-org-mark" aria-hidden="true">
                        {a.name.slice(0, 2).toUpperCase()}
                      </span>
                    )}
                    <span className="grow">
                      <b>{a.name}</b>
                      {a.role || a.chapter ? (
                        <p>{[a.role, a.chapter].filter(Boolean).join(' · ')}</p>
                      ) : null}
                    </span>
                    {a.url ? <IconExternal /> : null}
                  </>
                );
                return a.url ? (
                  <a
                    key={a.id}
                    className="pp-org"
                    href={a.url}
                    target="_blank"
                    rel="noopener"
                    onClick={(e) => { guard(e); hit('CLICK_SOCIAL', `affiliation:${a.name}`); }}
                  >
                    {inner}
                  </a>
                ) : (
                  <div key={a.id} className="pp-org">{inner}</div>
                );
              })}
            </div>
          </details>
        )}

        {p.socials.length > 0 && (
          <details className="pp-section pp-disclosure">
            <summary><span className="pp-section-icon"><IconExternal /></span><span>Find me on</span></summary>
            <div className="pp-socials">
              {p.socials.map((s) => {
                const Icon = SOCIAL_ICONS[s.platform] ?? SOCIAL_ICONS.custom;
                return (
                  <a
                    key={s.id}
                    className="pp-social"
                    href={s.url}
                    target="_blank"
                    rel="noopener"
                    aria-label={s.label || SOCIAL_LABELS[s.platform] || s.platform}
                    title={s.label || SOCIAL_LABELS[s.platform] || s.platform}
                    onClick={(e) => { guard(e); hit('CLICK_SOCIAL', s.platform); }}
                  >
                    <Icon />
                  </a>
                );
              })}
            </div>
          </details>
        )}

        {/* Only for someone with no business at all. Once there is one, its
            address and its Directions live in its own block, and repeating them
            here just gave the same link a second and third button. */}
        {!b && (p.address || p.mapsUrl) && (
          <details className="pp-section pp-disclosure">
            <summary><span className="pp-section-icon"><IconMap /></span><span>Where to find me</span></summary>
            {p.address ? <p className="muted" style={{ whiteSpace: 'pre-wrap' }}>{p.address}</p> : null}
            {p.mapsUrl ? (
              <p style={{ marginTop: 12 }}>
                <a className="btn btn-ghost" href={p.mapsUrl} target="_blank" rel="noopener" onClick={(e) => { guard(e); hit('CLICK_MAPS'); }}>
                  <IconMap /> Open in Google Maps
                </a>
              </p>
            ) : null}
          </details>
        )}

        {p.upiId ? (
          <details className="pp-section pp-disclosure">
            <summary><span className="pp-section-icon"><IconExternal /></span><span>Pay</span></summary>
            <a
              className="pp-card"
              href={`upi://pay?pa=${encodeURIComponent(p.upiId)}&pn=${encodeURIComponent(b?.name || p.fullName)}`}
              onClick={(e) => { guard(e); hit('CLICK_UPI'); }}
            >
              <span className="grow">
                <b>UPI</b>
                <p>{p.upiId}</p>
                {p.paymentNote ? <p className="tiny">{p.paymentNote}</p> : null}
              </span>
            </a>
          </details>
        ) : null}

        {p.leadFormEnabled ? (
          <LeadForm profileId={p.id} title={p.leadFormTitle} live={live} onSent={() => {}} />
        ) : null}

        <footer className="pp-foot">
          <a href={live ? 'https://nfcy.in' : '#'} onClick={guard}>
            Made with Kagzi
          </a>
        </footer>
      </div>

      {p.leadFormEnabled ? (
        <dialog ref={exchangeDialog} className="pp-exchange-dialog" aria-label="Exchange contact details" onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
          <div className="pp-exchange-content">
            <div className="row" style={{justifyContent:'space-between',alignItems:'center'}}>
              <span className="mono-label">Kagzi · CONNECT</span>
              <button type="button" className="btn btn-quiet btn-sm" aria-label="Close contact exchange" onClick={() => exchangeDialog.current?.close()}>✕</button>
            </div>
            <LeadForm profileId={p.id} title="Let's stay connected" live={live} exchange ownerName={p.fullName} onSent={() => {}} />
            <button type="button" className="btn btn-ghost full" onClick={() => exchangeDialog.current?.close()}>Close / skip</button>
          </div>
        </dialog>
      ) : null}
      <div className="pp-bar">
        <div className="pp-bar-in">
          <a
            className="btn btn-accent"
            href={live ? `/api/profile/${p.id}/vcard` : '#'}
            onClick={saveContact}
          >
            Save contact
          </a>
          {whatsapp ? (
            <a
              className="btn btn-ghost"
              href={`https://wa.me/91${whatsapp}`}
              target="_blank" rel="noopener"
              onClick={(e) => { guard(e); hit('CLICK_WHATSAPP'); }}
            >
              WhatsApp
            </a>
          ) : phone ? (
            <a className="btn btn-ghost" href={`tel:+91${phone}`} onClick={(e) => { guard(e); hit('CLICK_CALL'); }}>
              Call
            </a>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/** A second or third venture, with its own logo and its own way to reach it. */
function ReferralButton({ name, company, offer, audience, url, live }: {
  name: string;
  company?: string | null;
  offer: string;
  audience: string;
  url: string;
  live: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [message, setMessage] = useState('');
  const identity = company ? `${name} from ${company}` : name;
  const text = `I’d like to introduce you to ${identity}.\n\nWhat they do: ${offer}\nWho they’d like to meet: ${audience}\n\nConnect with them: ${url}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setMessage('Referral copied.');
    } catch {
      setMessage('Select and copy the introduction above.');
    }
  }

  async function share() {
    if (!navigator.share) {
      await copy();
      return;
    }
    try {
      await navigator.share({ title: `Meet ${name}`, text });
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) {
        setMessage('Sharing is unavailable. You can copy the referral instead.');
      }
    }
  }

  return (
    <>
      <button type="button" className="btn btn-ghost wide" onClick={() => { setMessage(''); dialog.current?.showModal(); }}>
        <IconExternal /><span>Share a referral</span>
      </button>
      <dialog ref={dialog} className="pp-exchange-dialog" aria-labelledby={titleId}
        onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
        <div className="pp-exchange-content">
          <div className="row pp-referral-title">
            <h2 id={titleId}>Introduce {name}</h2>
            <button type="button" className="btn btn-quiet btn-sm" aria-label="Close referral" onClick={() => dialog.current?.close()}>✕</button>
          </div>
          <textarea className="pp-referral-text" aria-label="Referral introduction" value={text} readOnly rows={7} />
          <div className="row pp-referral-actions">
            {live ? <button type="button" className="btn btn-accent" onClick={() => void share()}>Share</button> : null}
            <button type="button" className="btn btn-ghost" onClick={() => void copy()}>Copy introduction</button>
            {live ? (
              <a className="btn btn-ghost" href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
            ) : null}
          </div>
          {message ? <p role="status" className="muted small">{message}</p> : null}
        </div>
      </dialog>
    </>
  );
}

function ProfileGallery({ items }: { items: ProfileView['gallery'] }) {
  const headingId = useId();
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const current = Math.min(index, items.length - 1);

  function goTo(slide: number) {
    const element = track.current;
    if (!element || slide < 0 || slide >= items.length) return;
    element.scrollTo({
      left: slide * element.clientWidth,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
  }

  return (
    <details className="pp-section pp-disclosure" aria-labelledby={headingId}>
      <summary id={headingId}><span className="pp-section-icon"><IconExternal /></span><span>Product Gallery</span></summary>
      <div
        className="pp-photo-slider" ref={track}
        tabIndex={items.length > 1 ? 0 : undefined}
        onScroll={({ currentTarget }) => {
          if (currentTarget.clientWidth) {
            setIndex(Math.round(currentTarget.scrollLeft / currentTarget.clientWidth));
          }
        }}
        onKeyDown={(event) => {
          const direction = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
          if (direction) {
            event.preventDefault();
            goTo(current + direction);
          }
        }}
      >
        {items.map((item, i) => (
          <figure className="pp-photo-slide" key={item.id}>
            <img src={item.url ?? undefined} alt={item.caption || `Profile photo ${i + 1}`} loading="lazy" decoding="async" />
          </figure>
        ))}
      </div>
      {items.length > 1 ? (
        <div className="pp-photo-controls">
          <button type="button" className="btn btn-ghost" aria-label="Previous photo" disabled={current === 0} onClick={() => goTo(current - 1)}>‹</button>
          <span aria-live="polite" aria-atomic="true">{current + 1} / {items.length}</span>
          <button type="button" className="btn btn-ghost" aria-label="Next photo" disabled={current === items.length - 1} onClick={() => goTo(current + 1)}>›</button>
        </div>
      ) : null}
    </details>
  );
}

function OtherBusiness({
  biz,
  live,
  guard,
  hit,
}: {
  biz: BusinessView;
  live: boolean;
  guard: (e: React.MouseEvent) => void;
  hit: (type: string, label?: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const hasMore = Boolean(biz.about || biz.phone || biz.whatsapp || biz.website || biz.mapsUrl || (biz.showHours && biz.hours));

  return (
    <div className="pp-biz">
      <div className="pp-biz-head">
        {biz.logoUrl ? (
          <img src={biz.logoUrl} alt="" loading="lazy" decoding="async" />
        ) : (
          <span className="pp-org-mark" aria-hidden="true">{biz.name.slice(0, 2).toUpperCase()}</span>
        )}
        <span className="grow">
          <b>{biz.name}</b>
          {biz.category ? <p>{biz.category}</p> : null}
        </span>
        {hasMore ? (
          <button type="button" className="btn btn-quiet btn-sm" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
            {open ? 'Less' : 'More'}
          </button>
        ) : null}
      </div>

      {open ? (
        <div className="pp-biz-body">
          {biz.about ? <p className="muted small" style={{ whiteSpace: 'pre-wrap' }}>{biz.about}</p> : null}

          <div className="pp-actions" style={{ marginTop: 14 }}>
            {biz.whatsapp ? (
              <a className="btn btn-ghost btn-sm" href={`https://wa.me/91${biz.whatsapp}`} target="_blank" rel="noopener"
                 onClick={(e) => { guard(e); hit('CLICK_WHATSAPP', biz.name); }}>
                <IconWhatsApp /><span>WhatsApp</span>
              </a>
            ) : null}
            {biz.phone ? (
              <a className="btn btn-ghost btn-sm" href={`tel:+91${biz.phone}`}
                 onClick={(e) => { guard(e); hit('CLICK_CALL', biz.name); }}>
                <IconPhone /><span>Call</span>
              </a>
            ) : null}
            {biz.mapsUrl ? (
              <a className="btn btn-ghost btn-sm" href={biz.mapsUrl} target="_blank" rel="noopener"
                 onClick={(e) => { guard(e); hit('CLICK_MAPS', biz.name); }}>
                <IconMap /> Directions
              </a>
            ) : null}
            {biz.website ? (
              <a className="btn btn-ghost btn-sm" href={biz.website} target="_blank" rel="noopener"
                 onClick={(e) => { guard(e); hit('CLICK_WEBSITE', biz.name); }}>
                <IconGlobe /><span>Website</span>
              </a>
            ) : null}
          </div>

          {biz.showHours && biz.hours && biz.hours.length > 0 ? (
            <div className="pp-hours" style={{ marginTop: 16 }}>
              {biz.hours.map((h) => (
                <div key={h.day}>
                  <span>{DAY_NAMES[h.day] ?? h.day}</span>
                  <span className={h.closed ? 'muted' : ''}>{h.closed ? 'Closed' : `${h.open} to ${h.close}`}</span>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function LeadForm({
  profileId,
  title,
  live,
  onSent,
  exchange = false,
  ownerName,
}: {
  profileId: string;
  title: string;
  live: boolean;
  onSent: () => void;
  exchange?: boolean;
  ownerName?: string;
}) {
  const fieldId = useId();
  const [consent,setConsent] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', email: '', message: '', website: '' });
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [fields, setFields] = useState<Record<string, string>>({});

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!live) {
      setError('This is a preview. The form works on your live profile.');
      return;
    }
    setBusy(true);
    setError('');
    setFields({});

    const res = await api(`/api/profile/${profileId}/leads`, { json: {...form,kind:exchange ? 'exchange' : 'enquiry',consent} });
    setBusy(false);

    if (!res.ok) {
      setError(res.error.message);
      setFields(res.error.fields ?? {});
      return;
    }
    setSent(true);
    onSent();
  }

  return (
    <section className="pp-section">
      <h2>{title}</h2>
      {exchange && !sent ? <p className="muted small">Share your details with {ownerName} so they can connect with you. Completely optional — you can still save their contact without sharing yours.</p> : null}
      {sent ? (
        <p className="form-good" role="status">{exchange ? "Thank you! Your contact details have been shared." : "Thanks. Your message has been sent and they will get back to you."}</p>
      ) : (
        <form className="form" onSubmit={submit} noValidate>
          {error ? <p className="form-error" role="alert">{error}</p> : null}

          <div className={`field${fields.name ? ' bad' : ''}`}>
            <label htmlFor={`${fieldId}-name`}>Your name</label>
            <input id={`${fieldId}-name`} type="text" value={form.name} onChange={set('name')} placeholder="Your name" required />
            {fields.name ? <p className="err">{fields.name}</p> : null}
          </div>

          <div className={`field${fields.phone ? ' bad' : ''}`}>
            <label htmlFor={`${fieldId}-phone`}>Phone</label>
            <div className="prefix-wrap">
              <span className="prefix">+91</span>
              <input id={`${fieldId}-phone`} type="tel" inputMode="numeric" value={form.phone} onChange={set('phone')} placeholder="98765 43210" />
            </div>
            {fields.phone ? <p className="err">{fields.phone}</p> : null}
          </div>

          <div className={`field${fields.email ? ' bad' : ''}`}>
            <label htmlFor={`${fieldId}-email`}>Email</label>
            <input id={`${fieldId}-email`} type="email" value={form.email} onChange={set('email')} placeholder="you@example.com" />
            {fields.email ? <p className="err">{fields.email}</p> : null}
          </div>

          <div className="field">
            <label htmlFor={`${fieldId}-message`}>Message</label>
            <textarea id={`${fieldId}-message`} value={form.message} onChange={set('message')} placeholder={exchange ? "Company, meeting or a short note (optional)" : "What would you like to ask?"} />
          </div>

          {/* honeypot: hidden from people, tempting to bots */}
          <input
            type="text"
            name="website"
            value={form.website}
            onChange={set('website')}
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            style={{ position: 'absolute', left: '-9999px', width: 1, height: 1, opacity: 0 }}
          />

          {exchange ? <label style={{display:'flex',gap:10,alignItems:'flex-start',fontSize:'.85rem'}}><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)} required style={{marginTop:3}} /><span>I agree to share these details with {ownerName} for follow-up.</span></label> : null}
          <button type="submit" className="btn btn-accent full" disabled={busy || (exchange && !consent)} aria-busy={busy}>
            {busy ? <span className="spinner" aria-hidden="true" /> : null}
            {busy ? 'Sending' : exchange ? 'Share my contact' : 'Send message'}
          </button>
        </form>
      )}
    </section>
  );
}
