import { cta, list, prose, type SeedDivision } from './helpers';

type Lang = {
  path: string;
  title: string;
  nav: string;
  intro: string;
  seoTitle: string;
  description: string;
  focus: string;
  secondary: string;
  about: string[];
  applications: string[];
  terms: string[];
};

const headings = {
  en: { about: 'What this covers', apps: 'Business applications', terms: 'Commercial terms we work with', cta: 'Discuss your requirement', ctaText: 'Send quantity, specification, origin, destination and timing.', button: 'Make an enquiry', contact: '/en/contact', services: 'services' },
  pt: { about: 'O que abrange', apps: 'Aplicações comerciais', terms: 'Termos comerciais utilizados', cta: 'Apresente a sua necessidade', ctaText: 'Indique quantidade, especificação, origem, destino e prazo.', button: 'Pedir informações', contact: '/pt/contactos', services: 'servicos' },
};

function text(locale: 'en' | 'pt', d: Lang) {
  const h = headings[locale];
  return {
    path: `${h.services}/${d.path}`, title: d.title, nav: d.nav, intro: d.intro, seoTitle: d.seoTitle,
    description: d.description, focus: d.focus, secondary: d.secondary,
    blocks: [
      prose(h.about, ...d.about),
      list(h.apps, '', d.applications),
      list(h.terms, '', d.terms),
      cta(h.cta, h.ctaText, h.button, h.contact),
    ],
  };
}

const division = (key: string, en: Lang, pt: Lang, services: SeedDivision['services']): SeedDivision => ({
  key, type: 'DIVISION', en: text('en', en), pt: text('pt', pt), services,
});

export const divisionPages: SeedDivision[] = [
  division(
    'agricultural-commodities',
    {
      path: 'agricultural-commodities', title: 'Agricultural commodities trading', nav: 'Agricultural commodities',
      intro: 'Wholesale trade in cereals, seeds, legumes, oilseeds and animal feed: the company’s primary licensed activity.',
      seoTitle: 'Agricultural Commodity Suppliers in Mozambique | EG Agri',
      description: 'Wholesale trading of cereals, grains, seeds, pulses, oilseeds and animal feed from Beira, Mozambique. Enquire with your specification.',
      focus: 'agricultural commodities trading', secondary: 'grain suppliers Mozambique, cereal suppliers, pulses and legumes, oilseeds trading, animal feed suppliers',
      about: ['We deal in staple and traded agricultural commodities for buyers who purchase in wholesale quantities, and we welcome offers from producers and aggregators with produce to sell.', 'Each enquiry is matched against what can be sourced at the time. We do not publish stock levels or prices; they are confirmed in a written offer.'],
      applications: ['Millers and food processors sourcing grain', 'Animal feed manufacturers', 'Wholesalers and distributors', 'Exporters and importers of pulses and oilseeds', 'Institutional buyers'],
      terms: ['Grade and specification', 'Moisture and purity', 'Bagged or bulk packaging', 'Minimum order quantity', 'Incoterms such as FOB, CFR and CIF', 'Inspection and certification'],
    },
    {
      path: 'commodities-agricolas', title: 'Comércio de produtos agrícolas', nav: 'Produtos agrícolas',
      intro: 'Comércio por grosso de cereais, sementes, leguminosas, oleaginosas e rações: a actividade principal licenciada da empresa.',
      seoTitle: 'Fornecedor de cereais e grãos em Moçambique | EG Agri',
      description: 'Comércio por grosso de cereais, grãos, sementes, leguminosas, oleaginosas e rações a partir da Beira. Envie a sua especificação.',
      focus: 'comércio de produtos agrícolas', secondary: 'comércio de cereais, fornecedores de grãos, exportação de cereais, sementes e leguminosas',
      about: ['Negociamos produtos agrícolas de base para compradores por grosso e recebemos propostas de produtores e agregadores com produção para venda.', 'Cada pedido é confrontado com o que é possível obter no momento. Não publicamos existências nem preços: são confirmados em proposta escrita.'],
      applications: ['Moageiras e indústria alimentar', 'Fabricantes de rações', 'Grossistas e distribuidores', 'Exportadores e importadores de leguminosas e oleaginosas', 'Compradores institucionais'],
      terms: ['Qualidade e especificação', 'Humidade e pureza', 'Ensacado ou a granel', 'Quantidade mínima de encomenda', 'Incoterms como FOB, CFR e CIF', 'Inspecção e certificação'],
    },
    [
      ['Cereals and grains', 'Maize, rice, wheat and other cereals, subject to sourcing.', 'Cereais e grãos', 'Milho, arroz, trigo e outros cereais, sujeito a disponibilidade.'],
      ['Seeds, legumes and oilseeds', 'Pulses, beans and oil-bearing seeds.', 'Sementes, leguminosas e oleaginosas', 'Feijões, outras leguminosas e sementes oleaginosas.'],
      ['Animal feed', 'Feed ingredients and animal feed for wholesale buyers.', 'Alimentos para animais', 'Matérias-primas e rações para compradores grossistas.'],
    ],
  ),
  division(
    'fertilizers',
    {
      path: 'fertilizers-agricultural-inputs', title: 'Fertilizers and agricultural inputs', nav: 'Fertilizers and inputs',
      intro: 'Trading enquiries for fertilizers and inputs used in commercial and smallholder agriculture.',
      seoTitle: 'Fertilizer Suppliers in Mozambique | EG Agri',
      description: 'Fertilizer and agricultural input enquiries for distributors, farms and programmes in Mozambique and Southern Africa.',
      focus: 'fertilizer suppliers Mozambique', secondary: 'fertilizer trading company, bulk fertilizer suppliers, agricultural inputs suppliers Africa',
      about: ['We receive supply requirements for fertilizers and related agricultural inputs and seek sources that match the stated analysis, volume and delivery point.', 'Import and sale of agricultural inputs can require product registration or permits. Supply proceeds only where the applicable requirements are met.'],
      applications: ['Agro-dealers and distributors', 'Commercial farms and plantations', 'Cooperatives', 'Agricultural development programmes'],
      terms: ['NPK analysis', 'Urea, DAP and blends', 'Bulk or 50 kg bags', 'Product registration', 'Safety data sheet', 'Delivery point and season'],
    },
    {
      path: 'fertilizantes-insumos-agricolas', title: 'Fertilizantes e insumos agrícolas', nav: 'Fertilizantes e insumos',
      intro: 'Pedidos comerciais de fertilizantes e insumos para a agricultura comercial e familiar.',
      seoTitle: 'Fornecedores de fertilizantes em Moçambique | EG Agri',
      description: 'Pedidos de fertilizantes e insumos agrícolas para distribuidores, explorações e programas em Moçambique e na África Austral.',
      focus: 'fornecedores de fertilizantes em Moçambique', secondary: 'comércio de fertilizantes, importação de fertilizantes, insumos agrícolas',
      about: ['Recebemos necessidades de fertilizantes e insumos relacionados e procuramos fontes que correspondam à composição, ao volume e ao local de entrega indicados.', 'A importação e venda de insumos agrícolas pode exigir registo do produto ou licenças. O fornecimento só avança quando os requisitos aplicáveis estiverem cumpridos.'],
      applications: ['Lojas de insumos e distribuidores', 'Explorações e plantações comerciais', 'Cooperativas', 'Programas de desenvolvimento agrícola'],
      terms: ['Composição NPK', 'Ureia, DAP e misturas', 'Granel ou sacos de 50 kg', 'Registo do produto', 'Ficha de dados de segurança', 'Local e campanha de entrega'],
    },
    [
      ['Fertilizer supply enquiries', 'Sourcing against a stated analysis and volume.', 'Pedidos de fertilizantes', 'Procura em função da composição e do volume indicados.'],
      ['Other agricultural inputs', 'Related inputs, subject to applicable permits.', 'Outros insumos agrícolas', 'Insumos relacionados, sujeitos às licenças aplicáveis.'],
    ],
  ),
  division(
    'seafood',
    {
      path: 'seafood', title: 'Seafood and marine products', nav: 'Seafood',
      intro: 'Trade in fish, crustaceans and molluscs for wholesale buyers.',
      seoTitle: 'Seafood Suppliers and Trading in Mozambique | EG Agri',
      description: 'Wholesale fish, crustacean and mollusc trading enquiries from Beira: product form, cold chain, volumes and destination.',
      focus: 'seafood suppliers Mozambique', secondary: 'seafood exporters Africa, fish wholesale, seafood trading company',
      about: ['We handle wholesale enquiries for fish and marine products, both from buyers and from suppliers seeking a route to market.', 'Seafood trade depends on sanitary documentation, traceability and an unbroken cold chain. These are agreed for each consignment and destination.'],
      applications: ['Food wholesalers and importers', 'Hotel, restaurant and catering supply', 'Processors and packers'],
      terms: ['Species and size grade', 'Fresh or frozen form', 'Glazing and net weight', 'Reefer container', 'Health certificate', 'Traceability'],
    },
    {
      path: 'pescado-produtos-marinhos', title: 'Pescado e produtos marinhos', nav: 'Pescado',
      intro: 'Comércio de peixe, crustáceos e moluscos para compradores por grosso.',
      seoTitle: 'Comércio de pescado e mariscos em Moçambique | EG Agri',
      description: 'Pedidos grossistas de peixe, crustáceos e moluscos a partir da Beira: apresentação, cadeia de frio, volumes e destino.',
      focus: 'comércio de pescado', secondary: 'fornecedores de produtos do mar, exportação de pescado, comércio de mariscos',
      about: ['Tratamos pedidos grossistas de peixe e produtos marinhos, tanto de compradores como de fornecedores que procuram mercado.', 'O comércio de pescado depende de documentação sanitária, rastreabilidade e cadeia de frio ininterrupta, acordadas para cada remessa e destino.'],
      applications: ['Grossistas e importadores alimentares', 'Abastecimento de hotéis, restaurantes e catering', 'Transformadores e embaladores'],
      terms: ['Espécie e calibre', 'Fresco ou congelado', 'Vidragem e peso líquido', 'Contentor frigorífico', 'Certificado sanitário', 'Rastreabilidade'],
    },
    [
      ['Fish', 'Frozen and fresh fish, subject to sourcing.', 'Peixe', 'Peixe congelado e fresco, sujeito a disponibilidade.'],
      ['Crustaceans and molluscs', 'Prawns, crab, squid and similar products.', 'Crustáceos e moluscos', 'Camarão, caranguejo, lulas e produtos semelhantes.'],
    ],
  ),
  division(
    'import-export',
    {
      path: 'import-export', title: 'Import and export', nav: 'Import and export',
      intro: 'Cross-border sourcing and sales for businesses trading with Mozambique and the region.',
      seoTitle: 'Import Export Company in Mozambique | EG Agri',
      description: 'Import and export support from Beira: sourcing, supplier and buyer contact, trade terms, documentation and shipment planning.',
      focus: 'import export company Mozambique', secondary: 'import export company Beira, African commodity exporters, Mozambique import export suppliers',
      about: ['We act as a commercial counterparty for goods entering or leaving Mozambique, and help overseas businesses that need a partner in the country.', 'A transaction is structured around the product, the permits it needs, the payment and delivery terms and the route it will take.'],
      applications: ['Overseas suppliers entering the Mozambican market', 'Regional importers using Beira', 'Buyers of Mozambican produce', 'Project and business procurement'],
      terms: ['Proforma and commercial invoice', 'Bill of lading', 'Certificate of origin', 'Incoterms', 'Letters of credit and documentary collection', 'Import and export permits'],
    },
    {
      path: 'importacao-exportacao', title: 'Importação e exportação', nav: 'Importação e exportação',
      intro: 'Compras e vendas além-fronteiras para empresas que negoceiam com Moçambique e a região.',
      seoTitle: 'Empresa de importação e exportação em Moçambique',
      description: 'Apoio à importação e exportação a partir da Beira: procura, contactos, condições comerciais, documentação e embarque.',
      focus: 'empresa de importação e exportação em Moçambique', secondary: 'importação de mercadorias, exportação de mercadorias, fornecedores internacionais',
      about: ['Actuamos como contraparte comercial em mercadorias que entram ou saem de Moçambique e apoiamos empresas estrangeiras que procuram um parceiro no país.', 'Cada operação é estruturada em função do produto, das licenças necessárias, das condições de pagamento e entrega e da rota.'],
      applications: ['Fornecedores estrangeiros a entrar no mercado moçambicano', 'Importadores regionais que utilizam a Beira', 'Compradores de produção moçambicana', 'Aprovisionamento de empresas e projectos'],
      terms: ['Factura proforma e comercial', 'Conhecimento de embarque', 'Certificado de origem', 'Incoterms', 'Crédito documentário e cobrança documentária', 'Licenças de importação e exportação'],
    },
    [
      ['Sourcing and procurement', 'Finding supply to a stated specification.', 'Procura e aprovisionamento', 'Identificação de fornecimento segundo a especificação.'],
      ['Export trade', 'Placing goods with buyers outside Mozambique.', 'Exportação', 'Colocação de mercadorias em compradores no exterior.'],
      ['Import trade', 'Bringing goods into Mozambique under agreed terms.', 'Importação', 'Entrada de mercadorias em Moçambique nas condições acordadas.'],
    ],
  ),
  division(
    'freight-clearing',
    {
      path: 'freight-forwarding-clearing', title: 'Freight forwarding and clearing', nav: 'Freight and clearing',
      intro: 'Coordination of forwarding and clearance for cargo moving through Mozambique.',
      seoTitle: 'Freight Forwarding and Cargo Clearing, Beira | EG Agri',
      description: 'Freight forwarding and cargo clearing coordination in Beira: documents, bookings and follow-up for imports, exports and transit.',
      focus: 'freight forwarding Mozambique', secondary: 'freight forwarding company Beira, cargo clearing Mozambique, cargo forwarding Beira',
      about: ['We coordinate the parties and paperwork around a shipment so that the cargo owner has one point of contact.', 'Customs clearance is a regulated activity. Where a licensed customs broker is required, that work is carried out by an authorised broker.'],
      applications: ['Importers awaiting cargo at Beira', 'Exporters preparing shipments', 'Transit cargo for inland markets'],
      terms: ['Customs declaration', 'HS code', 'Duties and taxes', 'Demurrage and detention', 'Packing list', 'Delivery order'],
    },
    {
      path: 'expedicao-desembaraco-de-carga', title: 'Expedição e desembaraço de carga', nav: 'Carga e desembaraço',
      intro: 'Coordenação de expedição e desembaraço de carga que passa por Moçambique.',
      seoTitle: 'Expedição e desembaraço de carga na Beira | EG Agri',
      description: 'Coordenação de expedição e desembaraço aduaneiro na Beira: documentos, reservas e acompanhamento de importação e exportação.',
      focus: 'agenciamento de carga em Moçambique', secondary: 'encaminhamento de carga, despacho aduaneiro, serviços de expedição de carga',
      about: ['Coordenamos os intervenientes e a documentação de cada remessa para que o dono da carga tenha um único ponto de contacto.', 'O desembaraço aduaneiro é uma actividade regulada. Quando é exigido um despachante aduaneiro, esse trabalho é realizado por um despachante autorizado.'],
      applications: ['Importadores com carga na Beira', 'Exportadores a preparar embarques', 'Carga em trânsito para o interior'],
      terms: ['Declaração aduaneira', 'Código pautal', 'Direitos e impostos', 'Sobreestadia', 'Lista de embalagem', 'Ordem de entrega'],
    },
    [
      ['Forwarding coordination', 'Routing and booking support.', 'Coordenação de expedição', 'Apoio em rotas e reservas.'],
      ['Clearing coordination', 'Document preparation and follow-up with authorised parties.', 'Coordenação de desembaraço', 'Preparação documental e acompanhamento com entidades autorizadas.'],
    ],
  ),
  division(
    'cargo-maritime',
    {
      path: 'cargo-maritime-logistics', title: 'Cargo shipment and maritime logistics', nav: 'Cargo and maritime',
      intro: 'Sea freight and onward transport arrangements for trade cargo.',
      seoTitle: 'Maritime Logistics and Cargo Transport, Mozambique | EG Agri',
      description: 'Maritime cargo coordination and transport arrangements: containers, break bulk and bulk shipments to and from Beira.',
      focus: 'maritime logistics Mozambique', secondary: 'cargo transportation Mozambique, cargo shipment services, shipping services Beira',
      about: ['We help shippers arrange the sea leg and the inland legs of a movement, working with carriers and transport providers.', 'We do not present third-party vessels, vehicles or terminals as our own.'],
      applications: ['Containerised trade goods', 'Bagged and bulk commodities', 'Break-bulk and project cargo', 'Road and rail delivery inland'],
      terms: ['FCL and LCL', 'Break bulk', 'Port of loading and discharge', 'Vessel schedule', 'Transit time', 'Marine cargo insurance'],
    },
    {
      path: 'carga-logistica-maritima', title: 'Embarque de carga e logística marítima', nav: 'Carga e marítimo',
      intro: 'Organização de transporte marítimo e subsequente de carga comercial.',
      seoTitle: 'Logística marítima e transporte de carga | EG Agri',
      description: 'Coordenação de carga marítima e transporte: contentores, carga fraccionada e granel com origem ou destino na Beira.',
      focus: 'logística marítima em Moçambique', secondary: 'transporte marítimo de mercadorias, transporte de carga',
      about: ['Ajudamos os carregadores a organizar o troço marítimo e os troços terrestres, em articulação com transportadores e armadores.', 'Não apresentamos navios, viaturas ou terminais de terceiros como nossos.'],
      applications: ['Mercadorias contentorizadas', 'Produtos ensacados e a granel', 'Carga fraccionada e de projecto', 'Entrega rodoviária e ferroviária no interior'],
      terms: ['FCL e LCL', 'Carga fraccionada', 'Porto de carga e descarga', 'Escala de navios', 'Tempo de trânsito', 'Seguro de carga marítima'],
    },
    [
      ['Sea freight coordination', 'Container and bulk shipment arrangements.', 'Coordenação de frete marítimo', 'Organização de embarques em contentor e a granel.'],
      ['Onward transportation', 'Road and rail delivery arrangements.', 'Transporte subsequente', 'Organização de entregas por estrada e caminho-de-ferro.'],
    ],
  ),
  division(
    'oil-transport',
    {
      path: 'oil-transportation', title: 'Oil transportation', nav: 'Oil transportation',
      intro: 'Enquiries for the movement of petroleum products and oils, assessed case by case.',
      seoTitle: 'Oil and Petroleum Transport Services | EG Agri',
      description: 'Oil and petroleum product transportation enquiries in Mozambique, subject to the applicable authorisations and safety requirements.',
      focus: 'oil transportation services', secondary: 'petroleum product transportation, oil logistics services',
      about: ['We receive requirements for transporting oils and petroleum products and establish whether they can be met.', 'Petroleum products are regulated and hazardous. A movement proceeds only with parties, equipment and permits authorised for that product and route.'],
      applications: ['Industrial and commercial fuel users', 'Traders of edible and industrial oils', 'Supply to inland locations'],
      terms: ['Product and UN number', 'Volume', 'Tanker or ISO tank', 'Loading and discharge points', 'Safety and permit requirements'],
    },
    {
      path: 'transporte-de-petroleo', title: 'Transporte de petróleo', nav: 'Transporte de petróleo',
      intro: 'Pedidos de movimentação de produtos petrolíferos e óleos, avaliados caso a caso.',
      seoTitle: 'Transporte de produtos petrolíferos | EG Agri',
      description: 'Pedidos de transporte de petróleo e derivados em Moçambique, sujeitos às autorizações e exigências de segurança aplicáveis.',
      focus: 'transporte de produtos petrolíferos', secondary: 'transporte de petróleo, logística de petróleo',
      about: ['Recebemos necessidades de transporte de óleos e produtos petrolíferos e verificamos se podem ser satisfeitas.', 'Os produtos petrolíferos são regulados e perigosos. A operação só avança com entidades, equipamento e licenças autorizados para o produto e a rota.'],
      applications: ['Consumidores industriais e comerciais', 'Comerciantes de óleos alimentares e industriais', 'Abastecimento de locais no interior'],
      terms: ['Produto e número ONU', 'Volume', 'Camião-cisterna ou tanque ISO', 'Pontos de carga e descarga', 'Requisitos de segurança e licenças'],
    },
    [['Transport enquiry assessment', 'Feasibility review against product, route and permits.', 'Avaliação de pedidos de transporte', 'Análise de viabilidade face ao produto, rota e licenças.']],
  ),
  division(
    'contract-management',
    {
      path: 'contract-commercial-management', title: 'Contract and commercial management', nav: 'Contract management',
      intro: 'Structured follow-through from enquiry to completed transaction.',
      seoTitle: 'Contract and Commercial Management | EG Agri',
      description: 'Commercial coordination for supply contracts: terms, documentation, milestones and communication between the parties.',
      focus: 'contract and commercial management Mozambique', secondary: 'commodity trading company Africa',
      about: ['Supply agreements succeed when obligations are clear and followed up. We help manage the commercial side of contracts we are party to or engaged to coordinate.', 'This is commercial support, not legal advice.'],
      applications: ['Recurring supply arrangements', 'Tender and procurement responses', 'Multi-party transactions', 'Local coordination for overseas principals'],
      terms: ['Scope and specification', 'Delivery schedule', 'Payment terms', 'Performance obligations', 'Claims and dispute handling'],
    },
    {
      path: 'gestao-contratual-comercial', title: 'Gestão contratual e comercial', nav: 'Gestão contratual',
      intro: 'Acompanhamento estruturado desde o pedido até à conclusão da operação.',
      seoTitle: 'Gestão contratual e comercial | EG Agri',
      description: 'Coordenação comercial de contratos de fornecimento: condições, documentação, etapas e comunicação entre as partes.',
      focus: 'gestão contratual e comercial', secondary: 'empresa de comércio internacional',
      about: ['Os acordos de fornecimento resultam quando as obrigações são claras e acompanhadas. Ajudamos a gerir a vertente comercial dos contratos em que somos parte ou que somos chamados a coordenar.', 'Trata-se de apoio comercial e não de aconselhamento jurídico.'],
      applications: ['Fornecimentos recorrentes', 'Respostas a concursos', 'Operações com várias partes', 'Coordenação local para mandantes estrangeiros'],
      terms: ['Âmbito e especificação', 'Calendário de entregas', 'Condições de pagamento', 'Obrigações de desempenho', 'Reclamações e litígios'],
    },
    [['Commercial coordination', 'Terms, documents and milestone follow-up.', 'Coordenação comercial', 'Acompanhamento de condições, documentos e etapas.']],
  ),
  division(
    'general-merchandise',
    {
      path: 'general-merchandise', title: 'General merchandise trading', nav: 'General merchandise',
      intro: 'Wholesale trading of food, household and consumer goods within licensed categories.',
      seoTitle: 'International Merchandise Trading, Mozambique | EG Agri',
      description: 'Wholesale merchandise enquiries: food products, beverages, oils, spices, hygiene products and household appliances.',
      focus: 'international merchandise trading', secondary: 'wholesale suppliers Mozambique',
      about: ['Beyond agricultural commodities, the company’s licence lists further wholesale categories, including foodstuffs, beverages, hygiene products and household appliances.', 'Not every category is traded at all times. Ask us about the goods you need.'],
      applications: ['Wholesalers and retail chains', 'Hospitality and catering suppliers', 'Importers seeking a local counterparty'],
      terms: ['Brand and specification', 'Pack size', 'Shelf life', 'Order quantity', 'Delivery terms'],
    },
    {
      path: 'mercadorias-diversas', title: 'Comércio de mercadorias diversas', nav: 'Mercadorias diversas',
      intro: 'Comércio por grosso de bens alimentares, domésticos e de consumo nas categorias licenciadas.',
      seoTitle: 'Comércio por grosso de mercadorias | EG Agri',
      description: 'Pedidos grossistas: produtos alimentares, bebidas, óleos, especiarias, higiene e electrodomésticos.',
      focus: 'comércio internacional de mercadorias', secondary: 'grossistas em Moçambique',
      about: ['Além dos produtos agrícolas, o alvará da empresa inclui outras categorias de comércio por grosso, como géneros alimentícios, bebidas, produtos de higiene e electrodomésticos.', 'Nem todas as categorias são comercializadas em permanência. Pergunte-nos pelos bens de que precisa.'],
      applications: ['Grossistas e cadeias de retalho', 'Fornecedores de hotelaria e restauração', 'Importadores à procura de contraparte local'],
      terms: ['Marca e especificação', 'Formato de embalagem', 'Prazo de validade', 'Quantidade', 'Condições de entrega'],
    },
    [['Wholesale merchandise', 'Sourcing and supply within licensed categories.', 'Mercadorias por grosso', 'Procura e fornecimento nas categorias licenciadas.']],
  ),
];
