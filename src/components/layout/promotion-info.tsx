'use client';

import { Tag, Truck, ShieldCheck } from 'lucide-react';
import { useLanguage } from '@/lib/language-store';
import type { Lang } from '@/lib/i18n';

const PROMO_COPY: Record<
  Lang,
  {
    shippingTitle: string;
    shippingDesc: string;
    campaignTitle: string;
    campaignDesc: string;
    campaignCta: string;
    secureTitle: string;
    secureDesc: string;
  }
> = {
  en: {
    shippingTitle: 'Free Europe Standard Shipping',
    shippingDesc: 'End-of-Year campaign: €0.00 standard delivery across all supported European and UK destinations with no minimum order. Express delivery remains available at checkout.',
    campaignTitle: 'End-of-Year Sale · 40% OFF',
    campaignDesc: 'New-customer End-of-Year pricing (40% off regular catalogue prices) is applied across our collection. Final prices are always confirmed in your cart and checkout.',
    campaignCta: 'Browse active offers',
    secureTitle: 'Secure checkout',
    secureDesc: 'Local payment methods (Card, Apple Pay, MB WAY, Multibanco, Bizum) depend on your delivery country and are confirmed in our secure checkout.',
  },
  pt: {
    shippingTitle: 'Frete Europa Grátis · Envio Standard',
    shippingDesc: 'Campanha Fim de Ano: portes standard grátis (0,00 €) para toda a Europa e Reino Unido sem valor mínimo. A opção Express continua disponível no checkout.',
    campaignTitle: 'Campanha Fim de Ano · 40% OFF',
    campaignDesc: 'Desconto de 40% de Fim de Ano aplicado em todo o catálogo sobre o preço original. O preço final é sempre confirmado no carrinho e no checkout.',
    campaignCta: 'Ver ofertas em curso',
    secureTitle: 'Checkout seguro',
    secureDesc: 'Os métodos de pagamento disponíveis dependem do país de entrega e são apresentados no checkout seguro.',
  },
  es: {
    shippingTitle: 'Envío Europa Gratis · Estándar',
    shippingDesc: 'Campaña Fin de Año: envío estándar gratis (0,00 €) a toda Europa y Reino Unido sin importe mínimo. La opción Express sigue disponible en el checkout.',
    campaignTitle: 'Campaña Fin de Año · 40% DTO',
    campaignDesc: 'Descuento de 40% de Fin de Año aplicado en todo el catálogo sobre el precio original. El precio final se confirma siempre en el carrito y checkout.',
    campaignCta: 'Ver ofertas activas',
    secureTitle: 'Pago seguro',
    secureDesc: 'Los métodos de pago disponibles dependen del país de entrega y se muestran en el pago seguro.',
  },
  fr: {
    shippingTitle: 'Livraison Europe Gratuite · Standard',
    shippingDesc: 'Offre Fin d’Année : livraison standard offerte (0,00 €) partout en Europe et au Royaume-Uni sans minimum d’achat. L’option Express reste disponible au paiement.',
    campaignTitle: 'Offre Fin d’Année · -40%',
    campaignDesc: 'Remise de 40% de Fin d’Année appliquée sur le catalogue par rapport au prix initial. Le prix final est confirmé dans le panier et au paiement.',
    campaignCta: 'Voir les offres en cours',
    secureTitle: 'Paiement sécurisé',
    secureDesc: 'Les moyens de paiement disponibles dépendent du pays de livraison et s’affichent lors du paiement sécurisé.',
  },
  de: {
    shippingTitle: 'Kostenloser EU-Standardversand',
    shippingDesc: 'Jahresend-Aktion: 0,00 € Standardversand in ganz Europa und UK ohne Mindestbestellwert. Expressversand bleibt im Checkout verfügbar.',
    campaignTitle: 'Jahresend-Aktion · 40% Rabatt',
    campaignDesc: '40% Jahresend-Rabatt auf den gesamten Katalog gegenüber dem regulären Preis. Der Endpreis wird im Warenkorb und Checkout bestätigt.',
    campaignCta: 'Aktive Angebote ansehen',
    secureTitle: 'Sicherer Checkout',
    secureDesc: 'Die verfügbaren Zahlungsmethoden hängen vom Lieferland ab und werden im sicheren Checkout angezeigt.',
  },
  it: {
    shippingTitle: 'Spedizione Europa Gratuita · Standard',
    shippingDesc: 'Promo Fine Anno: spedizione standard gratuita (0,00 €) in tutta Europa e Regno Unito senza ordine minimo. L’opzione Express resta disponibile al checkout.',
    campaignTitle: 'Promo Fine Anno · -40%',
    campaignDesc: 'Sconto del 40% di Fine Anno applicato sul catalogo rispetto al prezzo originale. Il prezzo finale è sempre confermato nel carrello e al checkout.',
    campaignCta: 'Scopri le offerte attive',
    secureTitle: 'Checkout sicuro',
    secureDesc: 'I metodi di pagamento disponibili dipendono dal paese di consegna e vengono mostrati nel checkout sicuro.',
  },
  nl: {
    shippingTitle: 'Gratis EU-Standaardverzending',
    shippingDesc: 'Eindejaarsactie: €0,00 standaardverzending naar heel Europa en het VK zonder minimumbedrag. Expressverzending blijft beschikbaar bij het afrekenen.',
    campaignTitle: 'Eindejaarsactie · 40% Korting',
    campaignDesc: '40% eindejaarskorting op de catalogus ten opzichte van de reguliere prijs. De uiteindelijke prijs wordt altijd in winkelwagen en checkout bevestigd.',
    campaignCta: 'Bekijk actieve aanbiedingen',
    secureTitle: 'Veilig afrekenen',
    secureDesc: 'Beschikbare betaalmethoden zijn afhankelijk van het bezorgland en worden getoond bij het afrekenen.',
  },
};

export function PromotionInfo() {
  const lang = useLanguage((s) => s.lang);
  const copy = PROMO_COPY[lang] ?? PROMO_COPY.en;

  return (
    <aside aria-label="Delivery and shopping information" className="border-b border-olive/15 bg-[#f6f5ef]">
      <div className="container-ecom grid gap-1 py-2 text-xs md:grid-cols-3 md:gap-6">
        <details className="p-2">
          <summary className="cursor-pointer font-semibold"><Truck className="mr-2 inline h-4 w-4" />{copy.shippingTitle}</summary>
          <p className="mt-2 leading-relaxed text-muted-foreground">{copy.shippingDesc}</p>
        </details>
        <details className="p-2">
          <summary className="cursor-pointer font-semibold"><Tag className="mr-2 inline h-4 w-4" />{copy.campaignTitle}</summary>
          <p className="mt-2 leading-relaxed text-muted-foreground">{copy.campaignDesc}</p>
          <a href="/offers" className="mt-2 inline-block underline">{copy.campaignCta}</a>
        </details>
        <details className="p-2">
          <summary className="cursor-pointer font-semibold"><ShieldCheck className="mr-2 inline h-4 w-4" />{copy.secureTitle}</summary>
          <p className="mt-2 leading-relaxed text-muted-foreground">{copy.secureDesc}</p>
        </details>
      </div>
    </aside>
  );
}
