import type { Locale } from './constants';

/* Public interface strings: key -> [English, Portuguese (Mozambique)]. Editable in the admin dashboard. */
const dictionary: Record<string, [string, string]> = {
  'nav.menu': ['Menu', 'Menu'],
  'nav.close': ['Close', 'Fechar'],
  'nav.skip': ['Skip to content', 'Saltar para o conteúdo'],
  'nav.primary': ['Main navigation', 'Navegação principal'],
  'nav.breadcrumb': ['Breadcrumb', 'Caminho de navegação'],
  'nav.home': ['Home', 'Início'],
  'nav.search': ['Search', 'Pesquisar'],
  'nav.enquire': ['Make an enquiry', 'Pedir informações'],
  'nav.language': ['Português', 'English'],
  'nav.languageLabel': ['Ver esta página em português', 'View this page in English'],

  'common.readMore': ['Learn more', 'Saber mais'],
  'common.loading': ['Loading…', 'A carregar…'],
  'common.error': ['Something went wrong. Please try again.', 'Ocorreu um erro. Tente novamente.'],
  'common.retry': ['Try again', 'Tentar novamente'],
  'common.all': ['All', 'Todos'],
  'common.photoCredit': ['Photo', 'Fotografia'],
  'gallery.heading': ['In pictures', 'Em imagens'],
  'gallery.open': ['View larger image', 'Ver imagem ampliada'],
  'gallery.close': ['Close', 'Fechar'],
  'gallery.previous': ['Previous image', 'Imagem anterior'],
  'gallery.next': ['Next image', 'Imagem seguinte'],
  'gallery.note': ['Photographs are illustrative and do not show company premises or assets.', 'As fotografias são ilustrativas e não mostram instalações nem activos da empresa.'],
  'division.related': ['Related business divisions', 'Áreas de negócio relacionadas'],
  'home.heroEyebrow': ['Agricultural supply · Trade · Logistics', 'Abastecimento agrícola · Comércio · Logística'],

  'footer.divisions': ['Business divisions', 'Áreas de negócio'],
  'footer.company': ['Company', 'Empresa'],
  'footer.contact': ['Contact', 'Contactos'],
  'footer.rights': ['All rights reserved.', 'Todos os direitos reservados.'],
  'footer.cookieSettings': ['Cookie preferences', 'Preferências de cookies'],

  'contact.address': ['Address', 'Endereço'],
  'contact.phone': ['Telephone', 'Telefone'],
  'contact.email': ['Email', 'E-mail'],
  'contact.whatsapp': ['WhatsApp', 'WhatsApp'],
  'contact.hours': ['Business hours', 'Horário de funcionamento'],
  'contact.social': ['Follow us', 'Siga-nos'],
  'contact.pending': [
    'Telephone and email details will be published here. Please use the enquiry form.',
    'Os contactos telefónicos e de e-mail serão publicados aqui. Utilize o formulário de contacto.',
  ],
  'contact.map': ['Location map', 'Mapa de localização'],
  'contact.loadMap': ['Load Google Maps', 'Carregar o Google Maps'],
  'contact.mapNotice': [
    'Loading the map connects your browser to Google.',
    'Ao carregar o mapa, o seu navegador estabelece ligação à Google.',
  ],
  'company.nuit': ['NUIT (tax number)', 'NUIT'],
  'company.licence': ['Licence number', 'Número do alvará'],
  'company.licenceDate': ['Licence date', 'Data do alvará'],
  'company.categories': ['Licensed wholesale categories', 'Categorias de comércio por grosso licenciadas'],
  'company.registered': ['Registered name', 'Denominação social'],
  'company.details': ['Company details', 'Dados da empresa'],

  'form.title': ['Business enquiry', 'Pedido comercial'],
  'form.name': ['Full name', 'Nome completo'],
  'form.company': ['Company', 'Empresa'],
  'form.email': ['Email address', 'Endereço de e-mail'],
  'form.phone': ['Telephone', 'Telefone'],
  'form.country': ['Country', 'País'],
  'form.type': ['Enquiry type', 'Tipo de pedido'],
  'form.select': ['Select an option', 'Seleccione uma opção'],
  'form.subject': ['Product or service', 'Produto ou serviço'],
  'form.message': ['Your requirement', 'A sua necessidade'],
  'form.messageHint': [
    'Product or cargo, quantity, origin, destination and timing help us respond.',
    'Indique o produto ou carga, quantidade, origem, destino e prazo para podermos responder.',
  ],
  'form.consent': [
    'I agree that my details may be used to respond to this enquiry, as described in the Privacy Policy.',
    'Aceito que os meus dados sejam usados para responder a este pedido, conforme a Política de Privacidade.',
  ],
  'form.submit': ['Send enquiry', 'Enviar pedido'],
  'form.sending': ['Sending…', 'A enviar…'],
  'form.optional': ['optional', 'opcional'],
  'form.success': ['Thank you. Your enquiry has been received.', 'Obrigado. O seu pedido foi recebido.'],
  'form.reference': ['Your reference', 'A sua referência'],
  'form.another': ['Send another enquiry', 'Enviar outro pedido'],
  'form.failed': [
    'Your enquiry could not be sent. Please try again.',
    'Não foi possível enviar o seu pedido. Tente novamente.',
  ],
  'form.tooMany': [
    'Too many submissions. Please try again later.',
    'Demasiadas tentativas. Tente novamente mais tarde.',
  ],

  'type.commodities': ['Agricultural commodities', 'Produtos agrícolas'],
  'type.fertilizers': ['Fertilizers and agricultural inputs', 'Fertilizantes e insumos agrícolas'],
  'type.seafood': ['Seafood and marine products', 'Pescado e produtos marinhos'],
  'type.import-export': ['Import and export', 'Importação e exportação'],
  'type.freight-clearing': ['Freight forwarding and clearing', 'Expedição e desembaraço de carga'],
  'type.cargo-maritime': ['Cargo and maritime logistics', 'Carga e logística marítima'],
  'type.oil-transport': ['Oil transportation', 'Transporte de petróleo'],
  'type.contracts': ['Contract and commercial management', 'Gestão contratual e comercial'],
  'type.merchandise': ['General merchandise', 'Mercadorias diversas'],
  'type.partnership': ['Commercial partnership', 'Parceria comercial'],
  'type.supplier': ['Supplier introduction', 'Apresentação de fornecedor'],
  'type.other': ['Other', 'Outro'],

  'validation.required': ['This field is required.', 'Este campo é obrigatório.'],
  'validation.email': ['Enter a valid email address.', 'Introduza um endereço de e-mail válido.'],
  'validation.tooLong': ['This entry is too long.', 'O texto introduzido é demasiado longo.'],
  'validation.messageShort': ['Please give at least 20 characters.', 'Escreva pelo menos 20 caracteres.'],
  'validation.consent': ['Your consent is needed to send the enquiry.', 'É necessário o seu consentimento para enviar o pedido.'],

  'products.category': ['Category', 'Categoria'],
  'products.availability': ['Availability', 'Disponibilidade'],
  'products.origin': ['Origin', 'Origem'],
  'products.packaging': ['Packaging', 'Embalagem'],
  'products.minimumOrder': ['Minimum order quantity', 'Quantidade mínima de encomenda'],
  'products.specifications': ['Specifications', 'Especificações'],
  'products.enquire': ['Enquire about this product', 'Pedir informações sobre este produto'],
  'products.empty': [
    'No products are listed in this view yet. Tell us what you need and we will respond to your enquiry.',
    'Ainda não há produtos listados nesta vista. Indique o que procura e responderemos ao seu pedido.',
  ],
  'products.filter': ['Filter by category', 'Filtrar por categoria'],
  'availability.ON_REQUEST': ['On request', 'Sob consulta'],
  'availability.AVAILABLE': ['Available', 'Disponível'],
  'availability.SEASONAL': ['Seasonal', 'Sazonal'],
  'availability.UNAVAILABLE': ['Currently unavailable', 'Indisponível de momento'],

  'insights.empty': ['No articles have been published yet.', 'Ainda não foram publicados artigos.'],
  'insights.by': ['By', 'Por'],
  'insights.published': ['Published', 'Publicado em'],
  'insights.updated': ['Updated', 'Actualizado em'],
  'insights.tags': ['Tags', 'Etiquetas'],

  'search.label': ['Search this website', 'Pesquisar neste sítio'],
  'search.button': ['Search', 'Pesquisar'],
  'search.none': ['No results found for', 'Sem resultados para'],
  'search.results': ['Results for', 'Resultados para'],
  'search.prompt': ['Enter at least two characters.', 'Introduza pelo menos dois caracteres.'],

  'notFound.home': ['Return to the homepage', 'Voltar à página inicial'],

  'sitemap.pages': ['Pages', 'Páginas'],
  'sitemap.divisions': ['Business divisions', 'Áreas de negócio'],
  'sitemap.products': ['Products', 'Produtos'],
  'sitemap.articles': ['Insights', 'Artigos'],

  'cookie.title': ['Cookies on this website', 'Cookies neste sítio'],
  'cookie.text': [
    'We use essential storage to run the site. With your permission we also use analytics cookies to understand how the site is used.',
    'Utilizamos armazenamento essencial para o funcionamento do sítio. Com a sua autorização, usamos também cookies de análise para compreender a sua utilização.',
  ],
  'cookie.accept': ['Accept analytics', 'Aceitar análise'],
  'cookie.reject': ['Essential only', 'Apenas essenciais'],
  'cookie.policy': ['Cookie Policy', 'Política de Cookies'],
};

export const translationKeys = Object.keys(dictionary);

export function messagesFor(locale: Locale, overrides: Record<string, string> = {}): Record<string, string> {
  const index = locale === 'en' ? 0 : 1;
  const base = Object.fromEntries(Object.entries(dictionary).map(([k, v]) => [k, v[index]]));
  return { ...base, ...overrides };
}
