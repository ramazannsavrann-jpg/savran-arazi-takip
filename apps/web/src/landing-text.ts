import type { Lang } from '@savran/i18n';

/**
 * Tanıtım sayfasının metinleri (arazi.aisaasavran.com, /en/, /es/ …). Yalnız site kullanır. packages/ altında değildir: orada her değişiklik
 * telefonlara otomatik güncelleme gönderir (guncelleme.yml). Fiyat yazılmaz (Ramazan, 2026-12-26). İsimler örnektir.
 */
export type LandingText = {
  appName: string;
  /** Tarayıcı ve arama sonucu başlığı / açıklaması. */
  metaTitle: string;
  metaDescription: string;
  title: string;
  sub: string;
  audience: string;
  /** Yalnız Türkiye: ücretsiz dönem bitene kadar gösterilir (KARARLAR 83). */
  freeEarly?: string;
  free: string;
  login: string;
  noAccount: string;
  signUp: string;
  iphone: string;
  android: string;
  mapAlt: string;
  /** Gün sayısı (yazı), birimi, çiftçi, arazi, not. Sıra: hiç, 30, 8, 2, 5. */
  pins: [string, string, string, string, string][];
  tryTitle: string;
  tryText: string;
  tryNote: string;
  stage: string;
  perArea: string;
  /** Gübre, birim, başlangıç miktarı, artış. */
  rows: [string, string, number, number][];
  less: string;
  more: string;
  farmerPhone: string;
  myPlans: string;
  arrived: string;
  field: string;
  fieldInfo: string;
  pickOne: string;
  screensTitle: string;
  /** Ekran dosyaları 1, 2, 4, 3, 6 sırasıyla. */
  screens: [string, string, string, string, string];
  faqTitle: string;
  faqEarly?: [string, string];
  faq: [string, string][];
  endTitle: string;
  /** Bu dildeki sayfaya çağrı (tarayıcısı bu dilde olan kişiye öteki dildeki sayfada gösterilir). */
  alsoIn: string;
  support: string;
  privacy: string;
  terms: string;
  languages: string;
};

const metric = (humic: string, nitrate: string): LandingText['rows'] => [
  ['18-18-18', 'KG', 20, 5],
  [humic, 'L', 10, 5],
  ['16-8-24', 'KG', 0, 5],
  [nitrate, 'KG', 0, 5],
];

export const landing: Record<Lang, LandingText> = {
  tr: {
    appName: 'Savran Arazi Takip',
    metaTitle: 'Savran Arazi Takip | Gübre bayileri ve zirai danışmanlar için uygulama',
    metaDescription:
      'Gübre bayileri ve zirai danışmanlar için gübreleme planı, çiftçi ve arazi kaydı, ziyaret takibi. Planı arazide yazın, çiftçinin telefonuna gitsin.',
    title: 'Hangi araziye kaç gündür gitmediniz?',
    sub: 'Haritada görün, gidin, gübreleme planını orada yazın. Plan siz araziden çıkmadan çiftçinin telefonunda.',
    audience: 'Gübre bayileri ve zirai danışmanlar için.',
    freeEarly: '2 Şubat 2027’ye kadar ücretsiz kullanın. Sonrasında 7 gün daha ücretsiz deneyin.',
    free: 'İlk 7 gün ücretsiz kullanın. Kart bilgisi istenmez.',
    login: 'Giriş yap',
    noAccount: 'Hesabınız yok mu?',
    signUp: 'Ücretsiz hesap açın',
    iphone: 'iPhone için indir',
    android: 'Android için indir',
    mapAlt: 'Kuşbakışı seralar ve tarlalar',
    pins: [
      ['Hiç', 'gidilmedi', 'Osman Koç', 'Büyük Sera · Domates', 'Henüz hiç gidilmedi'],
      ['30', 'gün', 'Hüseyin Çetin', 'Yol Üstü · Patlıcan · 7 dekar', 'Önce buraya gidin'],
      ['8', 'gün', 'Mehmet Demir', 'Biber Serası · Biber · 3 dekar', 'Ziyaret sınırını aştı'],
      ['2', 'gün', 'Zeynep Aydın', 'Ev Önü Serası · Hıyar', 'Yakın zamanda gidildi'],
      ['5', 'gün', 'Fatma Çelik', 'Alt Sera · Domates', 'Yakın zamanda gidildi'],
    ],
    tryTitle: 'Buyurun, bir plan yazın',
    tryText: 'Gübreye dokunun, miktarı ayarlayın. Çiftçinin telefonunda ne göründüğüne bakın.',
    tryNote: 'Bu bir denemedir, gübreleme tavsiyesi değildir.',
    stage: '1. Sulama',
    perArea: 'dekar başına',
    rows: [
      ['18-18-18', 'KG', 2, 0.5],
      ['Humik asit', 'L', 1, 0.5],
      ['16-8-24', 'KG', 0, 0.5],
      ['Potasyum nitrat', 'KG', 0, 0.5],
    ],
    less: 'azalt',
    more: 'artır',
    farmerPhone: 'Çiftçinin telefonu',
    myPlans: 'Planlarım',
    arrived: 'Yeni gübreleme planınız geldi',
    field: 'Domates Serası',
    fieldInfo: 'Domates · 5,5 dekar',
    pickOne: 'Listeden bir gübre seçin.',
    screensTitle: 'Uygulamanın gerçek ekranları',
    screens: ['Bugünün planları', 'Üç sulamalı plan', 'Ziyaret listesi', 'Harita', 'Çiftçinin ekranı'],
    faqTitle: 'Sık sorulanlar',
    faqEarly: [
      'Uygulama ücretsiz mi?',
      'Türkiye’de 2 Şubat 2027’ye kadar herkese ücretsiz. Bu tarihten sonra 7 gün daha ücretsiz kullanırsınız, kart bilgisi istenmez. Devam etmek isteyen bayi/zirai danışman abone olur.',
    ],
    faq: [
      [
        'Uygulama ücretsiz mi?',
        'İlk 7 gün ücretsiz kullanırsınız, kart bilgisi istenmez. Devam etmek isteyen bayi/zirai danışman abone olur.',
      ],
      ['Çiftçi ücret öder mi?', 'Hayır. Çiftçiler uygulamayı şimdilik ücretsiz kullanıyor.'],
      [
        'Çiftçinin uygulaması yoksa ne olur?',
        'Gübreleme planını WhatsApp ile paylaşırsınız. Çiftçi yazılı olarak okur.',
      ],
      [
        'Çalışanlarım da kullanabilir mi?',
        'Evet. Çalışan kendi girişiyle plan yazar, planı kimin yazdığı görünür.',
      ],
      [
        'Bilgisayardan da bakabilir miyim?',
        'Evet. Bu siteden giriş yapıp planları, çiftçileri, ziyaretleri ve haritayı görürsünüz. Yeni plan telefondaki uygulamada yazılır.',
      ],
      [
        'Android telefona nasıl kurulur?',
        '“Android için indir”e dokunun, inen dosyayı açın ve “Yükle”ye basın.',
      ],
    ],
    endTitle: 'İlk planınızı bugün yazın',
    alsoIn: 'Bu sayfanın Türkçesi var',
    support: 'Yardım',
    privacy: 'Gizlilik',
    terms: 'Kullanım koşulları',
    languages: 'Diller',
  },
  en: {
    appName: 'Savran Field',
    metaTitle: 'Savran Field | Fertilization plans and field visits for dealers and agronomists',
    metaDescription:
      'Fertilization plans, farmer and field records and visit tracking for fertilizer dealers and agronomists. Write the plan in the field and the farmer gets it on the phone.',
    title: 'How long since you visited each field?',
    sub: 'See it on the map, go there and write the fertilization plan on the spot. The farmer has it before you leave the field.',
    audience: 'For fertilizer dealers and agronomists.',
    free: 'Free for the first 7 days. No card details needed.',
    login: 'Sign in',
    noAccount: 'No account yet?',
    signUp: 'Create a free account',
    iphone: 'Download for iPhone',
    android: 'Download for Android',
    mapAlt: 'Greenhouses and fields seen from above',
    pins: [
      ['Never', 'visited', 'Henry Brooks', 'Big Greenhouse · Tomato', 'Not visited yet'],
      ['30', 'days', 'Christopher Montgomery', 'Roadside · Eggplant · 8 acres', 'Visit this one first'],
      ['8', 'days', 'James Miller', 'Pepper Greenhouse · Pepper · 3 acres', 'Visit overdue'],
      ['2', 'days', 'Emily Carter', 'Home Greenhouse · Cucumber', 'Visited recently'],
      ['5', 'days', 'Sarah Hill', 'Lower Greenhouse · Tomato', 'Visited recently'],
    ],
    tryTitle: 'Go ahead, write a plan',
    tryText: 'Tap a fertilizer and set the amount. See what the farmer gets on the phone.',
    tryNote: 'This is only a demo, not fertilization advice.',
    stage: 'Irrigation 1',
    perArea: 'per acre',
    rows: [
      ['18-18-18', 'lb', 20, 5],
      ['Humic acid', 'L', 2, 1],
      ['16-8-24', 'lb', 0, 5],
      ['Potassium nitrate', 'lb', 0, 5],
    ],
    less: 'less',
    more: 'more',
    farmerPhone: 'The farmer’s phone',
    myPlans: 'My plans',
    arrived: 'You have a new fertilization plan',
    field: 'Tomato Greenhouse',
    fieldInfo: 'Tomato · 5 acres',
    pickOne: 'Pick a fertilizer from the list.',
    screensTitle: 'Real screens from the app',
    screens: ['Today’s plans', 'A three-irrigation plan', 'Visit list', 'Map', 'The farmer’s screen'],
    faqTitle: 'Common questions',
    faq: [
      [
        'Is the app free?',
        'The first 7 days are free and no card details are needed. Dealers and agronomists who want to continue then subscribe.',
      ],
      ['Do farmers pay?', 'No. The app is currently free for farmers.'],
      [
        'What if the farmer doesn’t have the app?',
        'Share the fertilization plan on WhatsApp. The farmer reads it as text.',
      ],
      [
        'Can my employees use it?',
        'Yes. Employees write plans with their own sign-in, and each plan shows who wrote it.',
      ],
      [
        'Can I use it on a computer?',
        'Yes. Sign in on this site to see plans, farmers, visits and the map. New plans are written in the phone app.',
      ],
      [
        'How do I install it on Android?',
        'Tap “Download for Android”, open the downloaded file and tap “Install”.',
      ],
    ],
    endTitle: 'Write your first plan today',
    alsoIn: 'This page is available in English',
    support: 'Help',
    privacy: 'Privacy policy',
    terms: 'Terms of use',
    languages: 'Languages',
  },
  es: {
    appName: 'Savran Field',
    metaTitle: 'Savran Field | Planes de fertilización y visitas para distribuidores y asesores',
    metaDescription:
      'Planes de fertilización, registro de agricultores y parcelas y control de visitas para distribuidores de fertilizantes y asesores. Escriba el plan en el campo y el agricultor lo recibe en el móvil.',
    title: '¿Cuántos días lleva sin visitar cada parcela?',
    sub: 'Véalo en el mapa, vaya y escriba allí el plan de fertilización. El agricultor lo tiene en el móvil antes de que usted se marche.',
    audience: 'Para distribuidores de fertilizantes y asesores.',
    free: 'Los primeros 7 días son gratis. Sin datos de tarjeta.',
    login: 'Entrar',
    noAccount: '¿No tiene cuenta?',
    signUp: 'Cree una cuenta gratis',
    iphone: 'Descargar para iPhone',
    android: 'Descargar para Android',
    mapAlt: 'Invernaderos y parcelas vistos desde arriba',
    pins: [
      ['Nunca', 'visitada', 'Javier Molina', 'Invernadero grande · Tomate', 'Todavía sin visitar'],
      ['30', 'días', 'Francisco Fernández', 'Junto al camino · Berenjena · 8 ha', 'Visite esta primero'],
      ['8', 'días', 'Antonio García', 'Invernadero de pimiento · 3 ha', 'Visita atrasada'],
      ['2', 'días', 'Carmen Ruiz', 'Invernadero de casa · Pepino', 'Visitada hace poco'],
      ['5', 'días', 'Lucía Ortega', 'Invernadero bajo · Tomate', 'Visitada hace poco'],
    ],
    tryTitle: 'Adelante, escriba un plan',
    tryText: 'Toque un fertilizante y ajuste la cantidad. Vea lo que recibe el agricultor en su móvil.',
    tryNote: 'Es solo una prueba, no una recomendación de fertilización.',
    stage: 'Riego 1',
    perArea: 'por hectárea',
    rows: metric('Ácido húmico', 'Nitrato potásico'),
    less: 'menos',
    more: 'más',
    farmerPhone: 'El móvil del agricultor',
    myPlans: 'Mis planes',
    arrived: 'Tiene un nuevo plan de fertilización',
    field: 'Invernadero de tomate',
    fieldInfo: 'Tomate · 5 hectáreas',
    pickOne: 'Elija un fertilizante de la lista.',
    screensTitle: 'Pantallas reales de la aplicación',
    screens: ['Planes de hoy', 'Plan de tres riegos', 'Lista de visitas', 'Mapa', 'Pantalla del agricultor'],
    faqTitle: 'Preguntas frecuentes',
    faq: [
      [
        '¿La aplicación es gratis?',
        'Los primeros 7 días son gratis y no se piden datos de tarjeta. Después, el distribuidor o asesor que quiera seguir se suscribe.',
      ],
      ['¿Paga el agricultor?', 'No. Por ahora la aplicación es gratuita para los agricultores.'],
      [
        '¿Y si el agricultor no tiene la aplicación?',
        'Comparta el plan de fertilización por WhatsApp. El agricultor lo lee por escrito.',
      ],
      [
        '¿Pueden usarla mis empleados?',
        'Sí. Cada empleado escribe planes con su propio acceso y se ve quién escribió cada plan.',
      ],
      [
        '¿Puedo verla en el ordenador?',
        'Sí. Entre en este sitio para ver planes, agricultores, visitas y el mapa. Los planes nuevos se escriben en la aplicación del móvil.',
      ],
      [
        '¿Cómo se instala en Android?',
        'Toque «Descargar para Android», abra el archivo descargado y pulse «Instalar».',
      ],
    ],
    endTitle: 'Escriba hoy su primer plan',
    alsoIn: 'Esta página está disponible en español',
    support: 'Ayuda',
    privacy: 'Política de privacidad',
    terms: 'Condiciones de uso',
    languages: 'Idiomas',
  },
  de: {
    appName: 'Savran Field',
    metaTitle: 'Savran Field | Düngepläne und Feldbesuche für Händler und Berater',
    metaDescription:
      'Düngepläne, Landwirte und Felder sowie Besuche für Düngemittelhändler und Berater. Plan auf dem Feld schreiben, der Landwirt erhält ihn auf dem Handy.',
    title: 'Wie lange waren Sie nicht auf dem Feld?',
    sub: 'Auf der Karte sehen, hinfahren und den Düngeplan gleich dort schreiben. Der Landwirt hat ihn auf dem Handy, bevor Sie wieder losfahren.',
    audience: 'Für Düngemittelhändler und Berater.',
    free: 'Die ersten 7 Tage sind kostenlos. Ohne Kartendaten.',
    login: 'Anmelden',
    noAccount: 'Noch kein Konto?',
    signUp: 'Kostenloses Konto erstellen',
    iphone: 'Für iPhone laden',
    android: 'Für Android laden',
    mapAlt: 'Gewächshäuser und Felder von oben',
    pins: [
      ['Nie', 'besucht', 'Karl Brandt', 'Großes Gewächshaus · Tomate', 'Noch nie besucht'],
      ['30', 'Tage', 'Maximilian Hohenberger', 'An der Straße · Aubergine · 8 ha', 'Hier zuerst hinfahren'],
      ['8', 'Tage', 'Hans Müller', 'Paprika-Gewächshaus · 3 ha', 'Besuch überfällig'],
      ['2', 'Tage', 'Anna Schmitt', 'Gewächshaus am Hof · Gurke', 'Kürzlich besucht'],
      ['5', 'Tage', 'Petra Vogel', 'Unteres Gewächshaus · Tomate', 'Kürzlich besucht'],
    ],
    tryTitle: 'Schreiben Sie einen Plan',
    tryText: 'Dünger antippen und Menge einstellen. So sieht es der Landwirt auf dem Handy.',
    tryNote: 'Dies ist nur ein Beispiel, keine Düngeempfehlung.',
    stage: 'Bewässerung 1',
    perArea: 'pro Hektar',
    rows: metric('Huminsäure', 'Kaliumnitrat'),
    less: 'weniger',
    more: 'mehr',
    farmerPhone: 'Handy des Landwirts',
    myPlans: 'Meine Pläne',
    arrived: 'Sie haben einen neuen Düngeplan',
    field: 'Tomaten-Gewächshaus',
    fieldInfo: 'Tomate · 5 Hektar',
    pickOne: 'Wählen Sie einen Dünger aus der Liste.',
    screensTitle: 'Echte Ansichten aus der App',
    screens: [
      'Pläne von heute',
      'Plan mit drei Bewässerungen',
      'Besuchsliste',
      'Karte',
      'Ansicht des Landwirts',
    ],
    faqTitle: 'Häufige Fragen',
    faq: [
      [
        'Ist die App kostenlos?',
        'Die ersten 7 Tage sind kostenlos, Kartendaten sind nicht nötig. Händler und Berater, die weitermachen möchten, schließen danach ein Abo ab.',
      ],
      ['Zahlt der Landwirt?', 'Nein. Für Landwirte ist die App derzeit kostenlos.'],
      [
        'Was ist, wenn der Landwirt die App nicht hat?',
        'Teilen Sie den Düngeplan per WhatsApp. Der Landwirt liest ihn als Text.',
      ],
      [
        'Können meine Mitarbeiter sie nutzen?',
        'Ja. Mitarbeiter schreiben Pläne mit eigenem Zugang, und bei jedem Plan steht, wer ihn geschrieben hat.',
      ],
      [
        'Geht es auch am Computer?',
        'Ja. Melden Sie sich auf dieser Seite an, um Pläne, Landwirte, Besuche und die Karte zu sehen. Neue Pläne schreiben Sie in der App auf dem Handy.',
      ],
      [
        'Wie installiere ich sie auf Android?',
        'Tippen Sie auf „Für Android laden“, öffnen Sie die Datei und tippen Sie auf „Installieren“.',
      ],
    ],
    endTitle: 'Schreiben Sie heute Ihren ersten Plan',
    alsoIn: 'Diese Seite gibt es auf Deutsch',
    support: 'Hilfe',
    privacy: 'Datenschutz',
    terms: 'Nutzungsbedingungen',
    languages: 'Sprachen',
  },
  fr: {
    appName: 'Savran Field',
    metaTitle: 'Savran Field | Plans de fertilisation et visites pour distributeurs et conseillers',
    metaDescription:
      'Plans de fertilisation, suivi des agriculteurs, des parcelles et des visites pour distributeurs d’engrais et conseillers. Rédigez le plan sur place, l’agriculteur le reçoit sur son téléphone.',
    title: 'Depuis combien de jours n’y êtes-vous pas allé ?',
    sub: 'Voyez les parcelles sur la carte, allez-y et rédigez le plan de fertilisation sur place. L’agriculteur l’a sur son téléphone avant votre départ.',
    audience: 'Pour les distributeurs d’engrais et les conseillers.',
    free: 'Les 7 premiers jours sont gratuits. Sans carte bancaire.',
    login: 'Se connecter',
    noAccount: 'Pas encore de compte ?',
    signUp: 'Créez un compte gratuit',
    iphone: 'Télécharger pour iPhone',
    android: 'Télécharger pour Android',
    mapAlt: 'Serres et parcelles vues du ciel',
    pins: [
      ['Jamais', 'visitée', 'Henri Roux', 'Grande serre · Tomate', 'Pas encore visitée'],
      ['30', 'jours', 'Jean-Christophe Beaumont', 'Bord de route · Aubergine · 8 ha', 'À visiter en premier'],
      ['8', 'jours', 'Jean Dupont', 'Serre de poivrons · 3 ha', 'Visite en retard'],
      ['2', 'jours', 'Claire Martin', 'Serre de la maison · Concombre', 'Visitée récemment'],
      ['5', 'jours', 'Sophie Girard', 'Serre du bas · Tomate', 'Visitée récemment'],
    ],
    tryTitle: 'Allez-y, rédigez un plan',
    tryText: 'Touchez un engrais et réglez la quantité. Voyez ce que l’agriculteur reçoit sur son téléphone.',
    tryNote: 'Ceci est un essai, pas un conseil de fertilisation.',
    stage: 'Irrigation 1',
    perArea: 'par hectare',
    rows: metric('Acide humique', 'Nitrate de potassium'),
    less: 'moins',
    more: 'plus',
    farmerPhone: 'Le téléphone de l’agriculteur',
    myPlans: 'Mes plans',
    arrived: 'Vous avez un nouveau plan de fertilisation',
    field: 'Serre de tomates',
    fieldInfo: 'Tomate · 5 hectares',
    pickOne: 'Choisissez un engrais dans la liste.',
    screensTitle: 'De vrais écrans de l’application',
    screens: [
      'Plans du jour',
      'Plan à trois irrigations',
      'Liste des visites',
      'Carte',
      'Écran de l’agriculteur',
    ],
    faqTitle: 'Questions fréquentes',
    faq: [
      [
        'L’application est-elle gratuite ?',
        'Les 7 premiers jours sont gratuits, sans carte bancaire. Le distributeur ou conseiller qui souhaite continuer prend ensuite un abonnement.',
      ],
      ['L’agriculteur paie-t-il ?', 'Non. L’application est actuellement gratuite pour les agriculteurs.'],
      [
        'Et si l’agriculteur n’a pas l’application ?',
        'Partagez le plan de fertilisation par WhatsApp. L’agriculteur le lit par écrit.',
      ],
      [
        'Mes employés peuvent-ils l’utiliser ?',
        'Oui. Chaque employé rédige des plans avec son propre accès, et l’auteur de chaque plan est affiché.',
      ],
      [
        'Puis-je l’utiliser sur ordinateur ?',
        'Oui. Connectez-vous sur ce site pour voir les plans, les agriculteurs, les visites et la carte. Les nouveaux plans se rédigent dans l’application mobile.',
      ],
      [
        'Comment l’installer sur Android ?',
        'Touchez « Télécharger pour Android », ouvrez le fichier téléchargé, puis touchez « Installer ».',
      ],
    ],
    endTitle: 'Rédigez votre premier plan aujourd’hui',
    alsoIn: 'Cette page existe en français',
    support: 'Aide',
    privacy: 'Politique de confidentialité',
    terms: 'Conditions d’utilisation',
    languages: 'Langues',
  },
  pt: {
    appName: 'Savran Field',
    metaTitle: 'Savran Field | Planos de adubação e visitas para revendedores e agrônomos',
    metaDescription:
      'Planos de adubação, cadastro de agricultores e talhões e controle de visitas para revendedores de fertilizantes e agrônomos. Escreva o plano no campo e o agricultor recebe no celular.',
    title: 'Há quantos dias você não visita cada talhão?',
    sub: 'Veja no mapa, vá até lá e escreva o plano de adubação na hora. O agricultor recebe no celular antes de você sair do talhão.',
    audience: 'Para revendedores de fertilizantes e agrônomos.',
    free: 'Os primeiros 7 dias são grátis. Sem dados de cartão.',
    login: 'Entrar',
    noAccount: 'Ainda não tem conta?',
    signUp: 'Crie uma conta grátis',
    iphone: 'Baixar para iPhone',
    android: 'Baixar para Android',
    mapAlt: 'Estufas e talhões vistos de cima',
    pins: [
      ['Nunca', 'visitado', 'José Pereira', 'Estufa grande · Tomate', 'Ainda não visitado'],
      [
        '30',
        'dias',
        'Luiz Fernando Albuquerque',
        'Beira da estrada · Berinjela · 8 ha',
        'Visite este primeiro',
      ],
      ['8', 'dias', 'João da Silva', 'Estufa de pimentão · 3 ha', 'Visita atrasada'],
      ['2', 'dias', 'Maria Souza', 'Estufa de casa · Pepino', 'Visitado há pouco'],
      ['5', 'dias', 'Ana Ribeiro', 'Estufa de baixo · Tomate', 'Visitado há pouco'],
    ],
    tryTitle: 'Vamos lá, escreva um plano',
    tryText: 'Toque em um fertilizante e ajuste a quantidade. Veja o que o agricultor recebe no celular.',
    tryNote: 'Isto é só um teste, não uma recomendação de adubação.',
    stage: 'Irrigação 1',
    perArea: 'por hectare',
    rows: metric('Ácido húmico', 'Nitrato de potássio'),
    less: 'menos',
    more: 'mais',
    farmerPhone: 'O celular do agricultor',
    myPlans: 'Meus planos',
    arrived: 'Você tem um novo plano de adubação',
    field: 'Estufa de tomate',
    fieldInfo: 'Tomate · 5 hectares',
    pickOne: 'Escolha um fertilizante da lista.',
    screensTitle: 'Telas reais do aplicativo',
    screens: [
      'Planos de hoje',
      'Plano com três irrigações',
      'Lista de visitas',
      'Mapa',
      'Tela do agricultor',
    ],
    faqTitle: 'Perguntas frequentes',
    faq: [
      [
        'O aplicativo é grátis?',
        'Os primeiros 7 dias são grátis e não pedimos dados de cartão. Depois, o revendedor ou agrônomo que quiser continuar faz uma assinatura.',
      ],
      ['O agricultor paga?', 'Não. Por enquanto o aplicativo é gratuito para agricultores.'],
      [
        'E se o agricultor não tiver o aplicativo?',
        'Compartilhe o plano de adubação pelo WhatsApp. O agricultor lê por escrito.',
      ],
      [
        'Meus funcionários podem usar?',
        'Sim. Cada funcionário escreve planos com seu próprio acesso, e aparece quem escreveu cada plano.',
      ],
      [
        'Posso usar no computador?',
        'Sim. Entre neste site para ver planos, agricultores, visitas e o mapa. Novos planos são escritos no aplicativo do celular.',
      ],
      [
        'Como instalar no Android?',
        'Toque em “Baixar para Android”, abra o arquivo baixado e toque em “Instalar”.',
      ],
    ],
    endTitle: 'Escreva seu primeiro plano hoje',
    alsoIn: 'Esta página está disponível em português',
    support: 'Ajuda',
    privacy: 'Política de privacidade',
    terms: 'Termos de uso',
    languages: 'Idiomas',
  },
  it: {
    appName: 'Savran Field',
    metaTitle: 'Savran Field | Piani di concimazione e visite per rivenditori e agronomi',
    metaDescription:
      'Piani di concimazione, schede di agricoltori e campi e registro delle visite per rivenditori di fertilizzanti e agronomi. Scrivi il piano sul campo e l’agricoltore lo riceve sul telefono.',
    title: 'Da quanti giorni non visiti ogni campo?',
    sub: 'Guarda sulla mappa, vai e scrivi lì il piano di concimazione. L’agricoltore ce l’ha sul telefono prima che tu riparta.',
    audience: 'Per rivenditori di fertilizzanti e agronomi.',
    free: 'I primi 7 giorni sono gratis. Senza dati della carta.',
    login: 'Accedi',
    noAccount: 'Non hai un account?',
    signUp: 'Crea un account gratis',
    iphone: 'Scarica per iPhone',
    android: 'Scarica per Android',
    mapAlt: 'Serre e campi visti dall’alto',
    pins: [
      ['Mai', 'visitato', 'Giuseppe Gallo', 'Serra grande · Pomodoro', 'Non ancora visitato'],
      ['30', 'giorni', 'Giovanni Battista Colombo', 'Lungo la strada · Melanzana · 8 ha', 'Vai prima qui'],
      ['8', 'giorni', 'Mario Rossi', 'Serra peperoni · 3 ha', 'Visita in ritardo'],
      ['2', 'giorni', 'Giulia Ferrari', 'Serra di casa · Cetriolo', 'Visitato di recente'],
      ['5', 'giorni', 'Paola Conti', 'Serra bassa · Pomodoro', 'Visitato di recente'],
    ],
    tryTitle: 'Prova, scrivi un piano',
    tryText: 'Tocca un fertilizzante e regola la quantità. Guarda cosa riceve l’agricoltore sul telefono.',
    tryNote: 'È solo una prova, non un consiglio di concimazione.',
    stage: 'Irrigazione 1',
    perArea: 'per ettaro',
    rows: metric('Acido umico', 'Nitrato di potassio'),
    less: 'meno',
    more: 'più',
    farmerPhone: 'Il telefono dell’agricoltore',
    myPlans: 'I miei piani',
    arrived: 'Hai un nuovo piano di concimazione',
    field: 'Serra pomodori',
    fieldInfo: 'Pomodoro · 5 ettari',
    pickOne: 'Scegli un fertilizzante dall’elenco.',
    screensTitle: 'Schermate reali dell’app',
    screens: [
      'Piani di oggi',
      'Piano con tre irrigazioni',
      'Elenco visite',
      'Mappa',
      'Schermata dell’agricoltore',
    ],
    faqTitle: 'Domande frequenti',
    faq: [
      [
        'L’app è gratuita?',
        'I primi 7 giorni sono gratis e non servono i dati della carta. Poi il rivenditore o agronomo che vuole continuare si abbona.',
      ],
      ['L’agricoltore paga?', 'No. Per ora l’app è gratuita per gli agricoltori.'],
      [
        'E se l’agricoltore non ha l’app?',
        'Condividi il piano di concimazione su WhatsApp. L’agricoltore lo legge per iscritto.',
      ],
      [
        'Possono usarla i miei dipendenti?',
        'Sì. Ogni dipendente scrive piani con il proprio accesso e si vede chi ha scritto ogni piano.',
      ],
      [
        'Posso usarla dal computer?',
        'Sì. Accedi da questo sito per vedere piani, agricoltori, visite e mappa. I nuovi piani si scrivono nell’app sul telefono.',
      ],
      [
        'Come si installa su Android?',
        'Tocca “Scarica per Android”, apri il file scaricato e tocca “Installa”.',
      ],
    ],
    endTitle: 'Scrivi oggi il tuo primo piano',
    alsoIn: 'Questa pagina è disponibile in italiano',
    support: 'Aiuto',
    privacy: 'Informativa sulla privacy',
    terms: 'Condizioni d’uso',
    languages: 'Lingue',
  },
};

/** Türkiye'de herkese ücretsiz dönemin bittiği an: 3 Şubat 2027, İstanbul (KARARLAR 83). */
const FREE_ENDS = Date.UTC(2027, 1, 2, 21);

/** O günkü metin: 3 Şubat 2027'den sonra Türkçe sayfada da yalnız "ilk 7 gün ücretsiz" yazar. */
export function landingText(l: Lang, now = Date.now()): LandingText {
  const t = landing[l];
  if (now >= FREE_ENDS) return t;
  return { ...t, free: t.freeEarly ?? t.free, faq: t.faqEarly ? [t.faqEarly, ...t.faq.slice(1)] : t.faq };
}

/** Sayfanın adresi: Türkçe kökte, öteki diller kendi klasöründe. */
export const landingPath = (l: Lang): string => (l === 'tr' ? '/' : `/${l}/`);
