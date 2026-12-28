import { prose, type SeedPage } from './helpers';

const page = (key: string, en: [string, string, string, ReturnType<typeof prose>[]], pt: [string, string, string, ReturnType<typeof prose>[]]): SeedPage => {
  const text = ([path, title, intro, blocks]: typeof en) => ({
    path, title, nav: title, intro, seoTitle: `${title} | EG Agri`, description: intro, focus: '', secondary: '', blocks,
  });
  return { key, type: 'LEGAL', en: text(en), pt: text(pt) };
};

export const legalPages: SeedPage[] = [
  page(
    'privacy',
    ['privacy-policy', 'Privacy Policy', 'How EG Agri Import & Export Lda handles personal data received through this website.', [
      prose('Who we are', 'EG AGRI IMPORT & EXPORT, LIMITADA, Av. De Moçambique, N. 25, Beira, Mozambique, is responsible for personal data collected through this website.'),
      prose('What we collect', 'When you send an enquiry we receive your name, email address, message and any company, telephone, country and product details you provide. Our servers also record technical data such as IP address and browser type for security.'),
      prose('Why we use it', 'We use enquiry data to respond to you, prepare quotations and manage the resulting business relationship. Technical data protects the website against abuse.'),
      prose('Sharing', 'We do not sell personal data. It may be processed by providers that host the website or deliver email, and shared where needed to carry out a transaction you request or to meet a legal obligation.'),
      prose('Retention and your choices', 'We keep enquiry records for as long as needed for the purposes above and legal requirements. You may ask to see, correct or delete your data by contacting us through the [contact page](/en/contact).'),
    ]],
    ['politica-de-privacidade', 'Política de Privacidade', 'Como a EG Agri Import & Export Lda trata os dados pessoais recebidos através deste sítio.', [
      prose('Quem somos', 'A EG AGRI IMPORT & EXPORT, LIMITADA, Av. De Moçambique, N. 25, Beira, Moçambique, é responsável pelos dados pessoais recolhidos através deste sítio.'),
      prose('O que recolhemos', 'Quando envia um pedido recebemos o seu nome, e-mail, mensagem e os dados de empresa, telefone, país e produto que indicar. Os nossos servidores registam também dados técnicos, como o endereço IP e o navegador, por razões de segurança.'),
      prose('Finalidades', 'Usamos os dados do pedido para lhe responder, preparar cotações e gerir a relação comercial daí resultante. Os dados técnicos protegem o sítio contra abusos.'),
      prose('Partilha', 'Não vendemos dados pessoais. Podem ser tratados por prestadores que alojam o sítio ou enviam e-mail, e partilhados quando necessário para executar uma operação que solicite ou cumprir uma obrigação legal.'),
      prose('Conservação e direitos', 'Conservamos os registos pelo tempo necessário às finalidades indicadas e às exigências legais. Pode pedir o acesso, a correcção ou a eliminação dos seus dados através da [página de contactos](/pt/contactos).'),
    ]],
  ),
  page(
    'terms',
    ['terms-and-conditions', 'Terms and Conditions', 'Terms that apply to the use of this website.', [
      prose('Website information', 'Content on this website is general information. It is not an offer, quotation or commitment to supply. Product availability, specifications, prices and terms are agreed only in writing for a specific transaction.'),
      prose('Regulated activities', 'Goods and services that require authorisation are undertaken only where the necessary authorisations are in place.'),
      prose('Intellectual property', 'Text, design and branding on this website may not be reused without permission. Third-party photographs remain subject to their stated licences.'),
      prose('Liability and law', 'We aim to keep information accurate but do not guarantee that it is complete or current. These terms are governed by the law of the Republic of Mozambique.'),
    ]],
    ['termos-e-condicoes', 'Termos e Condições', 'Condições aplicáveis à utilização deste sítio.', [
      prose('Informação do sítio', 'Os conteúdos deste sítio são informação geral e não constituem oferta, cotação ou compromisso de fornecimento. A disponibilidade, as especificações, os preços e as condições são acordados por escrito para cada operação.'),
      prose('Actividades reguladas', 'Bens e serviços que exijam autorização só são assegurados quando existam as autorizações necessárias.'),
      prose('Propriedade intelectual', 'O texto, o desenho e a marca deste sítio não podem ser reutilizados sem autorização. Fotografias de terceiros mantêm-se sujeitas às respectivas licenças.'),
      prose('Responsabilidade e lei aplicável', 'Procuramos manter a informação correcta, sem garantir que esteja completa ou actualizada. Estes termos regem-se pela lei da República de Moçambique.'),
    ]],
  ),
  page(
    'cookies',
    ['cookie-policy', 'Cookie Policy', 'Cookies and similar storage used on this website.', [
      prose('Essential storage', 'Your cookie choice is stored in your browser. Signed-in administrators also receive a session cookie. These are required for the website to work.'),
      prose('Analytics', 'If analytics is enabled and you accept it, Google Analytics or Google Tag Manager may set cookies to measure how the website is used. Nothing from these services is loaded before you accept.'),
      prose('Maps', 'Google Maps is loaded only when you choose to show the map.'),
      prose('Changing your choice', 'Use “Cookie preferences” at the foot of any page, or clear the site data in your browser.'),
    ]],
    ['politica-de-cookies', 'Política de Cookies', 'Cookies e armazenamento semelhante utilizados neste sítio.', [
      prose('Armazenamento essencial', 'A sua escolha sobre cookies é guardada no navegador. Os administradores autenticados recebem também um cookie de sessão. São necessários ao funcionamento do sítio.'),
      prose('Análise', 'Se a análise estiver activa e a aceitar, o Google Analytics ou o Google Tag Manager podem definir cookies para medir a utilização do sítio. Nada destes serviços é carregado antes da sua aceitação.'),
      prose('Mapas', 'O Google Maps só é carregado quando opta por mostrar o mapa.'),
      prose('Alterar a escolha', 'Use “Preferências de cookies” no rodapé de qualquer página ou apague os dados do sítio no navegador.'),
    ]],
  ),
];
