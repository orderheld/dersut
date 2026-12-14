import type { Metadata } from 'next';
import { settingsReady } from '@/lib/db';
import { PageHero } from '@/components/PageHero';
import { config, onlinePayment } from '@/lib/config';
import { companyAddressLines } from '@/lib/format';
import { asLocale, type Locale } from '@/lib/i18n';
import { pageMeta } from '@/lib/seo';

type Props = { params: Promise<{ lang: string }> };

const PATH = '/datenschutz';
const info = config.email.info;
const infoMail = <a href={`mailto:${info}`}>{info}</a>;

const de = {
  metaTitle: 'Datenschutzerklärung',
  metaDescription: 'Datenschutzerklärung von Dersut Kaffee Schweiz gemäss DSG: welche Daten wir bei Bestellungen bearbeiten, eingesetzte Dienstleister, Cookies und Ihre Rechte.',
  crumb: 'Datenschutz',
  title: 'Datenschutzerklärung',
  lead: 'Gemäss dem Schweizer Datenschutzgesetz (DSG)',
  note: '',
  country: 'Schweiz',
  email: 'E-Mail',
  controller: 'Verantwortliche Stelle',
  dataTitle: 'Welche Daten wir bearbeiten',
  ordersTitle: 'Bestellungen',
  orders: 'Wenn Sie im Onlineshop bestellen, bearbeiten wir Name, Firma (optional), Lieferadresse, E-Mail-Adresse, Telefonnummer (optional), Ihre Bemerkungen sowie die bestellten Produkte. Wir verwenden diese Daten ausschliesslich zur Abwicklung der Bestellung, zur Zuordnung Ihrer Zahlung, für den Versand und für die Kommunikation mit Ihnen. Für den Versand geben wir Name und Adresse an die Schweizerische Post weiter.',
  contactTitle: 'Kontaktformular und E-Mail',
  contact: 'Wenn Sie uns schreiben, bearbeiten wir Ihre Angaben, um Ihre Anfrage zu beantworten.',
  processorsTitle: 'Dienstleister',
  processors: 'Für den Betrieb der Webseite setzen wir folgende Dienstleister ein, die Daten in unserem Auftrag bearbeiten: Vercel Inc. (Hosting der Webseite), Neon Inc. (Datenbank für Bestellungen, Rechenzentrum in der EU) und Resend Inc. (Versand der Bestell-E-Mails). Dabei können Daten auch in den USA bearbeitet werden; die Übermittlung erfolgt auf Grundlage der Standardvertragsklauseln bzw. des Swiss-U.S. Data Privacy Framework. Unsere E-Mail-Postfächer werden von cyon GmbH in der Schweiz betrieben.',
  logsTitle: 'Server-Logdaten',
  logs: 'Beim Besuch der Webseite werden technisch notwendige Daten (IP-Adresse, Datum und Uhrzeit, aufgerufene Seite, Browser) verarbeitet. Diese dienen der Sicherheit und dem Betrieb der Webseite.',
  cookiesTitle: 'Cookies, Herkunft der Besuche und Statistik',
  cookies: 'Wir verwenden nur technisch notwendige Cookies, damit Ihr Warenkorb funktioniert. Um zu verstehen, wie Besucher zu uns finden (z. B. über eine Suchmaschine, einen Link in WhatsApp oder eine Werbeanzeige), speichern wir in Ihrem Browser (Local Storage) die Herkunft Ihrer Besuche: verweisende Webseite, Einstiegsseite, Kampagnen-Angaben im Link (utm-Parameter) und gegebenenfalls die Klick-Kennung eines Werbenetzwerks. Diese Angaben bleiben auf Ihrem Gerät und werden erst mit einer Bestellung an uns übermittelt und bei der Bestellung gespeichert. Für eine anonyme Besuchsstatistik übermitteln wir pro Besuch die Herkunft, die aufgerufenen Seiten, Gerätetyp, Betriebssystem, Browser, Sprache sowie eine aus der IP-Adresse abgeleitete ungefähre Region (Land, Kanton, Ort). Die IP-Adresse selbst speichern wir nicht, und wir verwenden keine Kennung, die Sie über mehrere Besuche hinweg wiedererkennt. Wir setzen keine Analyse- oder Werbedienste Dritter ein und geben diese Daten nicht weiter. Besuchsdaten löschen wir nach 13 Monaten. Wenn Sie in Ihrem Browser «Do Not Track» oder «Global Privacy Control» einschalten, erfassen wir nichts; die gespeicherten Angaben können Sie jederzeit löschen, indem Sie die Websitedaten in Ihrem Browser löschen. Schriftarten werden von unserem eigenen Server geladen.',
  retentionTitle: 'Aufbewahrung',
  retention: 'Bestell- und Buchhaltungsdaten bewahren wir gemäss den gesetzlichen Aufbewahrungspflichten während zehn Jahren auf. Anfragen über das Kontaktformular löschen wir, sobald sie erledigt sind und keine Aufbewahrungspflicht besteht.',
  securityTitle: 'Datensicherheit',
  security: 'Die Webseite ist mit TLS verschlüsselt. Zahlungsdaten wie Kreditkarten werden von uns nicht erhoben, da wir nur Vorauskasse per Banküberweisung anbieten.',
  rightsTitle: 'Ihre Rechte',
  rights: <>Sie haben das Recht auf Auskunft, Berichtigung und Löschung Ihrer Personendaten sowie auf Herausgabe Ihrer Daten, soweit keine gesetzliche Aufbewahrungspflicht entgegensteht. Wenden Sie sich dazu an {infoMail}. Sie können sich zudem beim Eidgenössischen Datenschutz- und Öffentlichkeitsbeauftragten (EDÖB) beschweren.</>,
};

const T: Record<Locale, typeof de> = {
  de,
  fr: {
    metaTitle: 'Déclaration de protection des données',
    metaDescription: 'Protection des données chez Dersut Kaffee Schweiz selon la LPD : données traitées lors des commandes, prestataires mandatés, cookies et vos droits.',
    crumb: 'Protection des données',
    title: 'Déclaration de protection des données',
    lead: 'Conformément à la loi fédérale sur la protection des données (LPD)',
    note: 'Seule la version allemande de la présente déclaration fait foi ; en cas de divergence, elle prévaut sur la présente traduction.',
    country: 'Suisse',
    email: 'E-mail',
    controller: 'Responsable du traitement',
    dataTitle: 'Données que nous traitons',
    ordersTitle: 'Commandes',
    orders: 'Lorsque vous passez commande dans la boutique en ligne, nous traitons votre nom, votre entreprise (facultatif), votre adresse de livraison, votre adresse e-mail, votre numéro de téléphone (facultatif), vos remarques ainsi que les produits commandés. Nous utilisons ces données exclusivement pour le traitement de la commande, l’attribution de votre paiement, l’expédition et la communication avec vous. Pour l’expédition, nous transmettons votre nom et votre adresse à La Poste suisse.',
    contactTitle: 'Formulaire de contact et e-mail',
    contact: 'Lorsque vous nous écrivez, nous traitons vos indications afin de répondre à votre demande.',
    processorsTitle: 'Prestataires',
    processors: 'Pour l’exploitation du site, nous faisons appel aux prestataires suivants, qui traitent des données sur notre mandat : Vercel Inc. (hébergement du site), Neon Inc. (base de données des commandes, centre de données dans l’UE) et Resend Inc. (envoi des e-mails de commande). Des données peuvent également être traitées aux États-Unis ; leur communication repose sur les clauses contractuelles types ou sur le Swiss-U.S. Data Privacy Framework. Nos boîtes e-mail sont exploitées par cyon GmbH en Suisse.',
    logsTitle: 'Données des journaux du serveur',
    logs: 'Lors de la visite du site, des données techniquement nécessaires (adresse IP, date et heure, page consultée, navigateur) sont traitées. Elles servent à la sécurité et à l’exploitation du site.',
    cookiesTitle: 'Cookies, provenance des visites et statistiques',
    cookies: 'Nous utilisons uniquement des cookies techniquement nécessaires au fonctionnement de votre panier. Pour comprendre comment les visiteurs nous trouvent (p. ex. via un moteur de recherche, un lien WhatsApp ou une annonce), nous enregistrons dans votre navigateur (Local Storage) la provenance de vos visites : site de provenance, page d’entrée, indications de campagne contenues dans le lien (paramètres utm) et, le cas échéant, l’identifiant de clic d’un réseau publicitaire. Ces indications restent sur votre appareil et ne nous sont transmises qu’avec une commande, avec laquelle elles sont enregistrées. Pour une statistique anonyme des visites, nous transmettons à chaque visite la provenance, les pages consultées, le type d’appareil, le système d’exploitation, le navigateur, la langue ainsi qu’une région approximative déduite de l’adresse IP (pays, canton, localité). Nous n’enregistrons pas l’adresse IP elle-même et n’utilisons aucun identifiant permettant de vous reconnaître d’une visite à l’autre. Nous n’utilisons aucun service d’analyse ou de publicité de tiers et ne transmettons pas ces données. Les données de visite sont supprimées après 13 mois. Si vous activez « Do Not Track » ou « Global Privacy Control » dans votre navigateur, nous ne collectons rien ; vous pouvez supprimer à tout moment les indications enregistrées en effaçant les données du site dans votre navigateur. Les polices de caractères sont chargées depuis notre propre serveur.',
    retentionTitle: 'Conservation',
    retention: 'Nous conservons les données de commande et de comptabilité pendant dix ans, conformément aux obligations légales de conservation. Les demandes reçues via le formulaire de contact sont supprimées dès qu’elles ont été traitées et qu’aucune obligation de conservation ne s’applique.',
    securityTitle: 'Sécurité des données',
    security: 'Le site est chiffré au moyen de TLS. Nous ne collectons aucune donnée de paiement telle que les données de carte de crédit, puisque nous proposons uniquement le paiement anticipé par virement bancaire.',
    rightsTitle: 'Vos droits',
    rights: <>Vous avez le droit d’accéder à vos données personnelles, de les faire rectifier et effacer et d’en obtenir la remise, pour autant qu’aucune obligation légale de conservation ne s’y oppose. Pour ce faire, adressez-vous à {infoMail}. Vous pouvez en outre déposer une plainte auprès du Préposé fédéral à la protection des données et à la transparence (PFPDT).</>,
  },
  it: {
    metaTitle: 'Informativa sulla protezione dei dati',
    metaDescription: 'Protezione dei dati presso Dersut Kaffee Schweiz secondo la LPD: quali dati trattiamo per gli ordini, fornitori incaricati, cookie e i vostri diritti.',
    crumb: 'Protezione dei dati',
    title: 'Informativa sulla protezione dei dati',
    lead: 'Conformemente alla legge federale sulla protezione dei dati (LPD)',
    note: 'Fa stato unicamente la versione tedesca della presente informativa; in caso di divergenze, essa prevale sulla presente traduzione.',
    country: 'Svizzera',
    email: 'E-mail',
    controller: 'Titolare del trattamento',
    dataTitle: 'Quali dati trattiamo',
    ordersTitle: 'Ordini',
    orders: 'Quando ordinate nel negozio online, trattiamo nome, ditta (facoltativa), indirizzo di consegna, indirizzo e-mail, numero di telefono (facoltativo), le vostre osservazioni e i prodotti ordinati. Utilizziamo questi dati esclusivamente per l’evasione dell’ordine, l’attribuzione del vostro pagamento, la spedizione e la comunicazione con voi. Per la spedizione trasmettiamo nome e indirizzo alla Posta Svizzera.',
    contactTitle: 'Modulo di contatto ed e-mail',
    contact: 'Quando ci scrivete, trattiamo i vostri dati per rispondere alla vostra richiesta.',
    processorsTitle: 'Fornitori di servizi',
    processors: 'Per la gestione del sito ci avvaliamo dei seguenti fornitori di servizi, che trattano dati per nostro conto: Vercel Inc. (hosting del sito), Neon Inc. (banca dati degli ordini, centro di calcolo nell’UE) e Resend Inc. (invio delle e-mail relative agli ordini). I dati possono essere trattati anche negli Stati Uniti; la comunicazione avviene sulla base delle clausole contrattuali standard o dello Swiss-U.S. Data Privacy Framework. Le nostre caselle e-mail sono gestite da cyon GmbH in Svizzera.',
    logsTitle: 'Dati di log del server',
    logs: 'Durante la visita del sito vengono trattati dati tecnicamente necessari (indirizzo IP, data e ora, pagina consultata, browser). Essi servono alla sicurezza e al funzionamento del sito.',
    cookiesTitle: 'Cookie, provenienza delle visite e statistiche',
    cookies: 'Utilizziamo solo cookie tecnicamente necessari, affinché il vostro carrello funzioni. Per capire come i visitatori ci trovano (p. es. tramite un motore di ricerca, un link su WhatsApp o un annuncio), salviamo nel vostro browser (Local Storage) la provenienza delle vostre visite: sito di provenienza, pagina d’ingresso, indicazioni di campagna contenute nel link (parametri utm) ed eventualmente l’identificativo di clic di una rete pubblicitaria. Questi dati restano sul vostro dispositivo e ci vengono trasmessi solo con un ordine, insieme al quale vengono salvati. Per una statistica anonima delle visite trasmettiamo per ogni visita la provenienza, le pagine consultate, il tipo di dispositivo, il sistema operativo, il browser, la lingua e una regione approssimativa derivata dall’indirizzo IP (paese, cantone, località). Non salviamo l’indirizzo IP stesso e non utilizziamo alcun identificativo che vi riconosca da una visita all’altra. Non impieghiamo servizi di analisi o pubblicità di terzi e non trasmettiamo questi dati. I dati delle visite vengono cancellati dopo 13 mesi. Se attivate «Do Not Track» o «Global Privacy Control» nel browser, non registriamo nulla; potete cancellare in qualsiasi momento i dati salvati eliminando i dati del sito nel vostro browser. I caratteri tipografici vengono caricati dal nostro server.',
    retentionTitle: 'Conservazione',
    retention: 'Conserviamo i dati relativi agli ordini e alla contabilità per dieci anni, conformemente agli obblighi legali di conservazione. Le richieste pervenute tramite il modulo di contatto vengono cancellate non appena evase e se non sussiste alcun obbligo di conservazione.',
    securityTitle: 'Sicurezza dei dati',
    security: 'Il sito è cifrato con TLS. Non raccogliamo dati di pagamento come quelli delle carte di credito, poiché offriamo unicamente il pagamento anticipato tramite bonifico bancario.',
    rightsTitle: 'I vostri diritti',
    rights: <>Avete il diritto di ottenere informazioni sui vostri dati personali, di chiederne la rettifica e la cancellazione nonché di ottenerne la consegna, nella misura in cui non vi si opponga un obbligo legale di conservazione. A tal fine rivolgetevi a {infoMail}. Potete inoltre presentare reclamo all’Incaricato federale della protezione dei dati e della trasparenza (IFPDT).</>,
  },
  en: {
    metaTitle: 'Privacy policy',
    metaDescription: 'Privacy policy of Dersut Kaffee Schweiz under the revised Swiss FADP: what data we process for orders, the service providers we use, cookies and your rights.',
    crumb: 'Privacy',
    title: 'Privacy policy',
    lead: 'In accordance with the Swiss Federal Act on Data Protection (FADP)',
    note: 'Only the German version of this privacy policy is legally binding; in the event of any discrepancy, it shall prevail over this translation.',
    country: 'Switzerland',
    email: 'E-mail',
    controller: 'Controller',
    dataTitle: 'What data we process',
    ordersTitle: 'Orders',
    orders: 'When you order in the online shop, we process your name, company (optional), delivery address, e-mail address, telephone number (optional), your comments and the products ordered. We use this data exclusively to process the order, to match your payment, for shipping and to communicate with you. For shipping, we pass your name and address on to Swiss Post.',
    contactTitle: 'Contact form and e-mail',
    contact: 'When you write to us, we process the information you provide in order to answer your enquiry.',
    processorsTitle: 'Service providers',
    processors: 'To operate the website, we use the following service providers, who process data on our behalf: Vercel Inc. (website hosting), Neon Inc. (order database, data centre in the EU) and Resend Inc. (sending order e-mails). Data may also be processed in the USA; such transfers are based on the standard contractual clauses or the Swiss-U.S. Data Privacy Framework. Our e-mail mailboxes are operated by cyon GmbH in Switzerland.',
    logsTitle: 'Server log data',
    logs: 'When you visit the website, technically necessary data (IP address, date and time, page accessed, browser) is processed. This data serves the security and operation of the website.',
    cookiesTitle: 'Cookies, visit sources and statistics',
    cookies: 'We only use technically necessary cookies so that your shopping basket works. To understand how visitors find us (e.g. via a search engine, a WhatsApp link or an advert), we store the source of your visits in your browser (local storage): referring website, landing page, campaign details in the link (utm parameters) and, where applicable, an ad network’s click ID. This information stays on your device and is only sent to us with an order, together with which it is stored. For anonymous visit statistics, we transmit for each visit the source, the pages viewed, device type, operating system, browser, language and an approximate region derived from the IP address (country, canton, town). We do not store the IP address itself and do not use any identifier that recognises you across visits. We do not use any third-party analytics or advertising services and do not pass this data on. Visit data is deleted after 13 months. If you enable “Do Not Track” or “Global Privacy Control” in your browser, we collect nothing; you can delete the stored information at any time by clearing the site data in your browser. Fonts are loaded from our own server.',
    retentionTitle: 'Retention',
    retention: 'We retain order and accounting data for ten years in accordance with the statutory retention obligations. Enquiries submitted via the contact form are deleted as soon as they have been dealt with and no retention obligation applies.',
    securityTitle: 'Data security',
    security: 'The website is encrypted with TLS. We do not collect payment data such as credit card details, as we only offer payment in advance by bank transfer.',
    rightsTitle: 'Your rights',
    rights: <>You have the right to access, rectify and erase your personal data and to receive a copy of your data, provided this does not conflict with any statutory retention obligation. To exercise these rights, please contact {infoMail}. You may also lodge a complaint with the Federal Data Protection and Information Commissioner (FDPIC).</>,
  },
};

/** Ergänzungen, sobald Online-Zahlung (Payrexx) aktiv ist */
const ON: Record<Locale, { processorsAdd: string; security: string }> = {
  de: {
    processorsAdd: ' Online-Zahlungen wickelt die Payrexx AG (Thun, Schweiz) ab. Dafür übermitteln wir ihr Name, Adresse, E-Mail, Betrag und Bestellnummer. Zahlungsdaten wie Kartennummern geben Sie direkt bei Payrexx ein; sie werden nach deren Datenschutzerklärung bearbeitet.',
    security: 'Die Webseite ist mit TLS verschlüsselt. Kartendaten und andere Zahlungsdaten erheben wir nicht selbst: Bei einer Online-Zahlung geben Sie diese direkt auf der Zahlungsseite der Payrexx AG ein.',
  },
  fr: {
    processorsAdd: ' Les paiements en ligne sont traités par Payrexx AG (Thoune, Suisse). À cette fin, nous lui transmettons nom, adresse, e-mail, montant et numéro de commande. Vous saisissez les données de paiement, comme les numéros de carte, directement chez Payrexx ; elles sont traitées selon sa déclaration de protection des données.',
    security: 'Le site est chiffré au moyen de TLS. Nous ne collectons pas nous-mêmes les données de carte ni d’autres données de paiement : lors d’un paiement en ligne, vous les saisissez directement sur la page de paiement de Payrexx AG.',
  },
  it: {
    processorsAdd: ' I pagamenti online sono gestiti da Payrexx AG (Thun, Svizzera). A tal fine le trasmettiamo nome, indirizzo, e-mail, importo e numero d’ordine. I dati di pagamento, come i numeri di carta, li inserite direttamente presso Payrexx; sono trattati secondo la sua informativa sulla protezione dei dati.',
    security: 'Il sito è cifrato con TLS. Non raccogliamo noi stessi i dati delle carte né altri dati di pagamento: in caso di pagamento online li inserite direttamente sulla pagina di pagamento di Payrexx AG.',
  },
  en: {
    processorsAdd: ' Online payments are processed by Payrexx AG (Thun, Switzerland). For this purpose we transmit your name, address, email, amount and order number. You enter payment details such as card numbers directly with Payrexx; they are processed in accordance with its privacy policy.',
    security: 'The website is encrypted with TLS. We do not collect card details or other payment data ourselves: for an online payment you enter them directly on the Payrexx AG payment page.',
  },
};

function texts(lang: Locale): typeof de {
  const t = T[lang];
  if (!onlinePayment()) return t;
  return { ...t, processors: t.processors + ON[lang].processorsAdd, security: ON[lang].security };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await settingsReady();
  const lang = asLocale((await params).lang);
  const t = texts(lang);
  return pageMeta(lang, PATH, t.metaTitle, t.metaDescription);
}

export default async function Datenschutz({ params }: Props) {
  await settingsReady();
  const lang = asLocale((await params).lang);
  const t = texts(lang);
  const address = companyAddressLines().map((l) => (l === 'Schweiz' ? t.country : l));
  return (
    <>
      <PageHero lang={lang} crumb={t.crumb} title={t.title} lead={t.lead} />
      <section className="section">
        <div className="wrap prose">
          {t.note && <p><em>{t.note}</em></p>}
          <h2>{t.controller}</h2>
          <p>{address.map((l, i) => <span key={i}>{l}<br /></span>)}{t.email}: {infoMail}</p>
          <h2>{t.dataTitle}</h2>
          <h3>{t.ordersTitle}</h3>
          <p>{t.orders}</p>
          <h3>{t.contactTitle}</h3>
          <p>{t.contact}</p>
          <h3>{t.processorsTitle}</h3>
          <p>{t.processors}</p>
          <h3>{t.logsTitle}</h3>
          <p>{t.logs}</p>
          <h2>{t.cookiesTitle}</h2>
          <p>{t.cookies}</p>
          <h2>{t.retentionTitle}</h2>
          <p>{t.retention}</p>
          <h2>{t.securityTitle}</h2>
          <p>{t.security}</p>
          <h2>{t.rightsTitle}</h2>
          <p>{t.rights}</p>
        </div>
      </section>
    </>
  );
}
