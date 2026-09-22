'use client';

import Image from 'next/image';
import BannerCarousel from './BannerCarousel';
import ImageLightbox from './ImageLightbox';
import type { CampanhaItem } from '../lib/campaign';

function CampaignPreview({ item }: { item: CampanhaItem }) {
  return (
    <ImageLightbox
      src={item.imagem}
      alt={item.imageAlt || item.titulo}
      title={item.titulo}
      label={`Ver campanha: ${item.titulo}`}
      trigger={
        <Image
          src={item.imagem}
          alt={item.imageAlt || item.titulo}
          width={900}
          height={600}
          unoptimized
          className="promotion-image"
        />
      }
    >
      {item.descricao && <p className="whitespace-pre-line">{item.descricao}</p>}
      {item.regulationKey && (
        <a
          className="promotion-action"
          href={`/api/campanha/${encodeURIComponent(item.id)}/regulamento`}
          target="_blank"
          rel="noopener noreferrer"
        >
          Ler regulamento
        </a>
      )}
    </ImageLightbox>
  );
}

export default function CampaignShowcase({
  items,
  carousel = false,
}: {
  items: CampanhaItem[];
  carousel?: boolean;
}) {
  if (carousel)
    return (
      <BannerCarousel
        label="Campanhas do Salina"
        items={items.map((item) => ({
          id: item.id,
          kind: 'banner',
          title: item.titulo,
          description: item.descricao,
          imageAlt: item.imageAlt || item.titulo,
          imageUrl: item.imagem,
          ctaLabel: '',
          ctaUrl: '',
          endsAt: item.endsAt,
        }))}
        renderImage={(item) => (
          <CampaignPreview item={items.find((campaign) => campaign.id === item.id)!} />
        )}
      />
    );
  return (
    <div className="grid gap-6 md:grid-cols-2">
      {items.map((item) => (
        <article key={item.id} className="campaign-card">
          <CampaignPreview item={item} />
          <h3 className="px-5 py-4 font-semibold">{item.titulo}</h3>
        </article>
      ))}
    </div>
  );
}
