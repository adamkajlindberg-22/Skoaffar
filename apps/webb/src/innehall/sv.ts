import type { Innehall } from "./typer";

export const sv: Innehall = {
  sidor: {
    frakt: {
      titel: "Frakt och retur", beskrivning: "Så kommer skorna hem till dig, och så skickar du tillbaka dem om de inte blev rätt.", rubrik: "Hem till dig. Och tillbaka, om det behövs.", ingress: "Varje sko har sin egen leveransdag, för skorna kommer från olika lager i Europa.",
      delar: [
        { id: "leverans", rubrik: "När kommer de?", stycken: ["Dagen står på varje sko, i varukorgen och i mejlet efter köpet. Vi skriver den senaste dagen och räknar bara arbetsdagar.", "Beställer du efter klockan 14 går skorna i väg nästa arbetsdag.", "Köper du två par som ligger i olika lager kan de komma i två paket. Då ser du en leveransdag för varje par."] },
        { id: "frakt", rubrik: "Vad kostar frakten?", stycken: ["Priset räknas ut i kassan, innan du betalar. Där ser du också vilka ombud och paketskåp som finns nära dig.", "Vilka länder vi skickar till skriver vi här innan butiken öppnar."] },
        { id: "retur", rubrik: "Skicka tillbaka", stycken: ["Du har öppet köp i 30 dagar från dagen du fick skorna. Prova dem inne på ett rent golv, så att de går att sälja igen. Osäker? [Provrundan](/provrundan) säger om du ska behålla dem, snöra om eller byta.", { steg: ["Logga in på [ditt konto](/konto) och välj ordern, eller skriv till [kundservice](/kundservice).", "Välj varför skorna inte blev rätt. Var de för små visar vi genast vilken storlek som hade suttit.", "Lägg skorna i sin kartong och lämna paketet hos ombudet."] }, "Pengarna kommer tillbaka på samma sätt som du betalade, senast 14 dagar efter att du ångrade köpet. Vi får vänta med att betala tills skorna är framme eller du har visat att de är skickade."] },
        { id: "byta", rubrik: "Byta storlek", stycken: ["Lämna tillbaka paret och beställ den nya storleken på en gång, om den finns i lager. Då behöver du inte vänta på att det första paketet kommer fram. [Provrundan](/provrundan) säger vilken storlek du ska byta till."] },
        { id: "returfrakt", rubrik: "Vem betalar returfrakten?", stycken: ["Är det fel på skorna betalar vi. Vad en vanlig retur kostar skriver vi här innan butiken öppnar."] },
        { id: "angra", rubrik: "Ångra köpet", stycken: ["Lagen ger dig alltid 14 dagar att ångra ett köp på nätet, utan att säga varför. Det gör du på sidan [Ångra avtalet här](/angra). Ordernummer och mejladress räcker."] },
        { id: "fel", rubrik: "Något är fel på skorna", stycken: ["Släpper sulan eller spricker en söm är det en reklamation och inget du ska betala för. Du kan reklamera i tre år. [Så gör du en reklamation](/reklamation)."] },
      ],
    },
    villkor: {
      titel: "Köpvillkor", beskrivning: "Villkoren när du handlar hos Kardua, på vanlig svenska.", rubrik: "Köpvillkor", ingress: "Du köper av oss, även när skorna skickas från ett annat lager. Går något fel är det oss du vänder dig till.",
      delar: [
        { id: "avtal", rubrik: "Beställning och avtal", stycken: ["Avtalet gäller när du får en orderbekräftelse på mejl. Är du under 18 år behöver du din vårdnadshavares tillåtelse.", "Tar en sko slut innan vi hinner skicka den får du veta det direkt och pengarna tillbaka."] },
        { id: "pris", rubrik: "Pris och betalning", stycken: ["Alla priser är i svenska kronor och med moms. Frakten visas i kassan innan du betalar.", "Är en sko nedsatt står det lägsta priset de senaste 30 dagarna bredvid.", "Betalningen sker i Shopifys kassa. Vi ser aldrig ditt kortnummer."] },
        { id: "matt", rubrik: "Mått och passform", stycken: ["Fotpasset och Skoröntgen räknar på ditt mått och skons innermått. Det är en uträkning, inte ett löfte om hur skon känns, och inte medicinsk rådgivning. Varifrån måttet kommer står alltid bredvid svaret."] },
        { id: "angerratt", rubrik: "Ångerrätt i 14 dagar", stycken: ["Du får ångra köpet inom 14 dagar från dagen du fick skorna. Köpte du flera par i samma order räknas dagarna från det sista paketet.", "Använd [Ångra avtalet här](/angra), skriv till oss eller använd Konsumentverkets blankett. Du får ett kvitto på mejl.", "Skicka tillbaka skorna inom 14 dagar efter att du ångrade dig. Du får tillbaka hela priset och den vanliga frakten hem till dig inom 14 dagar, men vi får vänta tills skorna är framme eller du har visat att de är skickade.", "Har du använt skorna mer än vad som behövs för att prova dem kan vi dra av för att de har minskat i värde."] },
        { id: "oppet", rubrik: "Öppet köp i 30 dagar", stycken: ["Utöver lagens 14 dagar ger vi öppet köp i 30 dagar. Skorna ska vara oanvända och ligga i sin kartong."] },
        { id: "reklamation", rubrik: "Reklamation", stycken: ["Vi ansvarar för fel som fanns när du fick skorna och som visar sig inom tre år. Visar sig felet inom två år räknas det som att det fanns från början, om vi inte kan visa något annat.", "Hör av dig så snart du ser felet. Reklamerar du inom två månader är det alltid i tid.", "Vi lagar skorna, byter dem eller ger pengarna tillbaka. Frakten betalar vi."] },
        { id: "tvist", rubrik: "Om vi inte kommer överens", stycken: ["Du kan vända dig till Allmänna reklamationsnämnden, arn.se. Vi följer deras beslut. Konsumentverket ger gratis råd på hallåkonsument.se."] },
      ],
    },
    reklamation: {
      titel: "Reklamation", beskrivning: "Fel på skorna? Så gör du, det här räknas som ett fel, och det här har du rätt till.", rubrik: "Fel på skorna? Vi löser det.", ingress: "Du har tre års reklamationsrätt på varje par. Det är lag, och det kostar dig ingenting.",
      delar: [
        { id: "sa", rubrik: "Så gör du", stycken: [{ steg: ["Ta ett foto på felet och ett på hela skon.", "Skriv till [kundservice](/kundservice) med ordernumret. Berätta när du såg felet.", "Behöver vi se skorna skickar du dem till oss. Vi betalar frakten."] }] },
        { id: "vad", rubrik: "Vad räknas som ett fel?", stycken: [["Sulan släpper eller en söm går upp, trots att du har använt skorna som vanligt.", "Skon är inte som på sidan: fel färg, fel material eller fel storlek.", "Skon klarar inte det vi har skrivit att den klarar."], "Vanligt slitage är inget fel. Det är inte heller läder som har torkat för att det aldrig fått kräm. [Skovård](/skovard) visar hur du slipper det."] },
        { id: "sedan", rubrik: "Vad händer sedan?", stycken: ["Vi lagar skorna eller byter dem. Går det inte får du pengarna tillbaka. Vill du hellre behålla dem kan du få en del av priset tillbaka."] },
        { id: "lagen", rubrik: "Vad säger lagen?", stycken: ["Vi svarar för fel som fanns när du fick skorna och som visar sig inom tre år. Visar sig felet inom två år räknas det som att det fanns från början, om vi inte kan visa något annat.", "Hör av dig så snart du ser felet. Inom två månader är alltid i tid."] },
        { id: "tvist", rubrik: "Om vi inte kommer överens", stycken: ["Vänd dig till Allmänna reklamationsnämnden, arn.se. Vi följer deras beslut."] },
      ],
    },
    integritet: {
      titel: "Integritet", beskrivning: "Vilka uppgifter vi har om dig, varför, hur länge och hur du tar bort dem.", rubrik: "Dina fötter är dina.", ingress: "Vi sparar det som behövs för att skorna ska sitta och komma fram. Inget säljs vidare.",
      delar: [
        { id: "utan-konto", rubrik: "När du inte är inloggad", stycken: ["Fotpass, hylla, smak och stad ligger bara i din webbläsare. De skickas aldrig till oss. Du ser och raderar allt på sidan [Konto](/konto).", "Skickar du dina mått med en länk, eller flyttar hyllan till en annan enhet med koden på Konto, ligger uppgifterna i själva länken. De passerar aldrig vår server, men den som har länken kan läsa dem."] },
        { id: "bevaka", rubrik: "När du ber oss säga till", stycken: ["Är din storlek slut kan du lämna din mejladress på skons sida. Då sparar vi adressen, skon och storleken. Grunden är ditt samtycke. När storleken finns skickar vi ett enda mejl och tar bort uppgifterna. Har inget hänt på 90 dagar tar vi bort dem ändå."] },
        { id: "konto", rubrik: "När du har ett konto", stycken: ["Då sparas fotmått, skor på hyllan, vilka dagar du haft dem, svar om hur de satt, smak och stad i vår databas, så att de finns på alla dina enheter. Grunden är avtalet om ditt konto. Vi sparar dem tills du raderar dem eller kontot.", "Namn, mejladress och ordrar ligger hos Shopify. Uppgifter om köp sparas i sju år, eftersom bokföringslagen kräver det."] },
        { id: "foton", rubrik: "Foton", stycken: [["Ställer du en sko i ditt eget foto i Studion görs allt i din webbläsare. Fotot skickas aldrig.", "Ser du skon på ditt golv genom kameran är det telefonens egen funktion som visar bilden. Kardua får aldrig se den.", "Vill du se skon på dina egna ben, med AI, skickas fotot när du trycker på knappen. Först tar vi bort plats, tid och kameramodell. Vi sparar varken fotot eller bilden du får.", "Fotar du en sko i Fråga läser en AI av fotot och svarar. Vi sparar det inte."], "Bilder med AI i Studion är bara för vuxna, och bara för den egna bilden eller någon som har sagt ja."] },
        { id: "ai", rubrik: "När du använder AI", stycken: ["Fråga och Studion använder tjänster som behandlar text och foton åt oss: Anthropic för svaren, och FASHN och fal för bilderna. De får inte använda ditt material till något eget. Hur länge var och en sparar det skriver vi här innan verktygen öppnar."] },
        { id: "sparrar", rubrik: "Spärrar mot missbruk", stycken: ["För att ingen ska tömma AI-verktygen räknar vi antalet bilder och frågor. Din IP-adress görs om till en kod som byts varje dygn, så den går inte att läsa tillbaka. Grunden är vårt berättigade intresse av att hålla tjänsten öppen."] },
        { id: "vilka", rubrik: "Vilka som hjälper oss", stycken: ["Shopify sköter kassa, ordrar och inloggning. Supabase lagrar det som hör till kontot. Skornas lager får namn och adress för att kunna skicka paketet. Vädret hämtas från MET Norway för den stad du valt, utan något om dig."] },
        { id: "ratt", rubrik: "Dina rättigheter", stycken: ["Du får se, rätta, hämta ut och radera dina uppgifter. Det mesta gör du själv på sidan [Konto](/konto). För resten skriver du till [kundservice](/kundservice).", "Är du inte nöjd kan du klaga hos Integritetsskyddsmyndigheten, imy.se."] },
      ],
    },
    kakor: {
      titel: "Kakor", beskrivning: "Vi använder bara kakor som behövs för att sidan ska fungera.", rubrik: "Bara de som behövs.", ingress: "Vi har ingen reklam och ingen spårning på sidan. Därför möts du inte av någon ruta om kakor.",
      delar: [
        { id: "kakor", rubrik: "Kakor", stycken: [["NEXT_LOCALE minns om du läser på svenska eller engelska. Försvinner när du stänger webbläsaren.", "kardua_korg minns din varukorg i 14 dagar. Den heter kardua_exempelkorg tills butiken har öppnat.", "kardua_korgkund minns att varukorgen hör till ditt konto, så att kassan känner igen dig. Finns lika länge som varukorgen.", "kardua_gast räknar hur många bilder och frågor du gjort utan konto. Sätts först när du använder Studion eller Fråga, och finns kvar i ett år.", "kardua_inloggning finns i högst 15 minuter medan du loggar in.", "kardua_konto håller dig inloggad i 30 dagar. Den är krypterad."]] },
        { id: "webblasaren", rubrik: "Sparat i webbläsaren", stycken: ["Fotpass, hylla, smak, stad och varukorg sparas i webbläsarens eget minne, under namn som börjar med kardua. Skorna du nyss tittade på minns fliken tills du stänger den. De skickas inte till oss om du inte loggar in. Radera dem på sidan [Konto](/konto) eller i webbläsarens inställningar."] },
        { id: "framover", rubrik: "Om vi vill mäta mer", stycken: ["Börjar vi mäta besök på ett sätt som kräver ditt ja frågar vi först. Nej blir lika lätt att trycka på som ja."] },
      ],
    },
    tillganglighet: {
      titel: "Tillgänglighet", beskrivning: "Så är Kardua byggt för att fungera för alla, och vad som ännu inte gör det.", rubrik: "Alla ska kunna handla skor.", ingress: "Målet är WCAG 2.2, nivå AA, på varje sida.",
      delar: [
        { id: "sa", rubrik: "Så har vi byggt", stycken: [["Allt går att göra med tangentbord. Lampan har en vanlig knapp, och Svep har två.", "Skoröntgen säger alltid svaret i ord, till exempel att storlek 42 sitter med 13 millimeter framför tån.", "Färg är aldrig det enda som skiljer två besked åt.", "Texten går att förstora till 200 procent.", "Har du stängt av rörelse i din enhet visas stillbilder i stället för film. Alla filmer går att pausa.", "Ljud startar aldrig av sig självt."]] },
        { id: "brister", rubrik: "Det vi vet inte är bra än", stycken: [["Skon i 3D går att vrida med piltangenterna men kan inte beskrivas helt i ord. Måtten och materialen står i text bredvid.", "Kassan och inloggningen är Shopifys. Vi kan inte ändra allt i dem."]] },
        { id: "hor", rubrik: "Säg till", stycken: ["Fastnar du någonstans vill vi veta det. Skriv till [kundservice](/kundservice), så hjälper vi dig att handla under tiden. Är du inte nöjd med svaret kan du vända dig till Post- och telestyrelsen, pts.se."] },
      ],
    },
    om: {
      titel: "Om oss", beskrivning: "Varför Kardua finns, hur vi räknar ut passformen och vad som är gjort med AI.", rubrik: "Vi började nerifrån.", ingress: "Mellan 22 och 37 procent av skorna som köps på nätet skickas tillbaka, beroende på undersökning. Oftast för att de inte satt. Det ville vi göra något åt.",
      delar: [
        { id: "ide", rubrik: "Idén", stycken: ["Du mäter fötterna en gång. Sedan visar varje sko hur mycket plats som är kvar framför tån, i millimeter, innan den ligger i varukorgen.", "Vi har inget eget lager. Skorna skickas direkt från skomakare och leverantörer i Europa. Men du köper av oss, och det är vi som svarar om något blir fel."] },
        { id: "utbud", rubrik: "Utbudet", stycken: ["Ingen går i sneakers jämt. Därför har vi tio sorter, från gummistövlar till pumps, och räknar på samma sätt vem som än har gjort skon.", "Varje sort får den luft framför tån som den behöver. Finns inte det du letar efter säger [Fråga](/fraga) det rakt ut."] },
        { id: "rakning", rubrik: "Så räknar vi", stycken: ["En skostorlek är två tredjedels centimeter. Storlek 42 är därför 280 millimeter inuti, på pappret. I verkligheten skiljer det mellan skor, så vi vill ha innermåttet från den som gör skon, eller mäta ett par själva.", "Sedan drar vi av din längsta fot. En sneaker vill ha 10 till 15 millimeter över, en ballerina 4 till 9. Saknas måttet skriver vi det, i stället för att gissa."] },
        { id: "aldrig", rubrik: "Det vi aldrig gör", stycken: [["Räknar ner till ett pris som ändå finns kvar i morgon.", "Skriver ”bara två kvar” när det inte stämmer.", "Visar omdömen från någon som inte har köpt skon.", "Säljer dina mått."]] },
        { id: "bilder", rubrik: "Bilderna", stycken: ["Platserna och filmerna på sidan är gjorda med AI, och skorna i dem säljs inte. Varje sko du kan köpa är fotograferad på riktigt, och bilderna visar skon du får hem.", "Skoröntgen är en uträkning och ingen röntgenbild. Det går inte att se något medicinskt i den."] },
      ],
    },
  },
  fragor: [
    { fraga: "Var är mitt paket?", svar: "Följ det från [ditt konto](/konto) eller från länken i mejlet. Har leveransdagen passerat hör du av dig till oss, så letar vi." },
    { fraga: "Skorna är för små. Vad gör jag?", svar: "Behåll dem oanvända och starta en retur från [ditt konto](/konto). Välj ”För liten”, så ser du vilken storlek som hade suttit. Beställ den på en gång om den finns i lager." },
    { fraga: "Hur mäter jag fötterna?", svar: "Hälen mot väggen, ett streck vid längsta tån och en linjal. Det tar två minuter. [Fotpasset](/fotpasset) visar varje steg." },
    { fraga: "Vad betyder ”Innermått saknas”?", svar: "Leverantören har inte berättat hur lång skon är inuti. Då kan vi inte säga om den sitter, och det gör vi inte heller." },
    { fraga: "Något är fel på skorna.", svar: "Ta ett foto på felet och skriv till oss med ditt ordernummer. Du kan reklamera i tre år, och vi betalar frakten. [Så går det till](/reklamation)." },
    { fraga: "Jag vill ångra köpet.", svar: "Det gör du på [Ångra avtalet här](/angra). Du behöver inte logga in och inte säga varför." },
    { fraga: "Hur kan jag betala?", svar: "Betalsätten visas i kassan. Det är Shopifys kassa, så vi ser aldrig ditt kortnummer." },
  ],
  guider: {
    "mata-foten": {
      titel: "Så mäter du foten med linjal", beskrivning: "Papper, penna, linjal och två minuter. Så får du ett mått som går att lita på.", rubrik: "Hälen mot väggen.", ingress: "Papper, penna och linjal. Två minuter, och sedan behöver du inte gissa storlek mer.", bild: "/bilder/fotpass.webp", miljo: "fotpass", alt: "En bar fot på ett papper mot en golvlist, med penna och linjal bredvid", minuter: 2, vidare: { text: "Gör ditt fotpass", href: "/fotpasset" },
      delar: [
        { id: "innan", rubrik: "Innan du börjar", stycken: ["Mät på kvällen. Fötterna sväller under dagen och är som störst då. Ha på dig den strumpa du tänker ha i skon.", "Lägg pappret på ett hårt golv, tätt mot en vägg."] },
        { id: "mat", rubrik: "Tre steg", stycken: [{ steg: ["Ställ dig på pappret med hälen mot väggen och hela tyngden på foten.", "Dra ett streck rakt framför den längsta tån. Det är inte alltid stortån. Håll pennan rakt upp.", "Mät från väggkanten till strecket, i millimeter."] }, "Gör likadant med den andra foten. Den längsta bestämmer storleken."] },
        { id: "olika", rubrik: "Om fötterna är olika långa", stycken: ["Det är de flesta människors fötter. Skiljer det mer än fem millimeter hjälper en innersula i skon till den kortare foten."] },
      ],
    },
    "ratt-storlek": {
      titel: "Varför 42 inte alltid är 42", beskrivning: "Vad siffran i skon betyder, och hur mycket plats foten behöver.", rubrik: "Varför 42 inte alltid är 42.", ingress: "Siffran säger hur lång skon är inuti, på pappret. Foten behöver mer plats i en känga än i en ballerina.", bild: "/bilder/hero-rontgen.webp", alt: "En genomlyst sko där fotens ben syns inuti", minuter: 3, vidare: { text: "Prova i Skoröntgen", href: "/skorontgen" },
      delar: [
        { id: "siffran", rubrik: "Vad siffran betyder", stycken: ["En europeisk storlek är två tredjedels centimeter. Storlek 42 är alltså 280 millimeter inuti, och 43 är knappt sju millimeter längre.", "Men varje skomakare har sin egen läst, trämodellen som skon byggs runt. Därför kan två skor märkta 42 skilja en halv storlek."] },
        { id: "plats", rubrik: "Hur mycket plats foten behöver", stycken: ["Foten glider framåt och blir längre när du går. Så mycket ska vara tomt framför tån:", ["Sneaker: 10 till 15 millimeter", "Känga: 12 till 18 millimeter, så att en tjock strumpa får plats", "Loafer: 5 till 10 millimeter, annars glappar den", "Ballerina: 4 till 9 millimeter", "Pump: 2 till 6 millimeter"]] },
        { id: "bredd", rubrik: "Bredden", stycken: ["En för smal sko blir inte bättre av att vara längre. Då glappar hälen i stället. Leta efter en bred läst i samma storlek."] },
      ],
    },
    "regn-och-slask": {
      titel: "Skor för regn och slask", beskrivning: "Vad som håller vattnet ute, och hur du torkar skorna utan att förstöra dem.", rubrik: "Torr om fötterna till april.", ingress: "Vatten kommer in på två ställen: genom lädret och genom sömmen mot sulan.", bild: "/bilder/regn.webp", miljo: "regn", alt: "Bruna kängor på en våt stentrappa framför en blå dörr", minuter: 3, vidare: { text: "Impregnera nu", href: "/skovard" },
      delar: [
        { id: "valj", rubrik: "Välj rätt sko", stycken: [["Slätt läder står emot bättre än mocka och tyg.", "En grov gummisula ger fäste och håller foten en bit ovanför pölen.", "En tunga som sitter fast i sidorna stänger ute vattnet vid snörningen.", "Räkna med plats för en tjock strumpa."]] },
        { id: "impregnera", rubrik: "Impregnera i tid", stycken: ["Gör det dagen innan du behöver det, för medlet ska torka över natten. Gör om det var fjärde vecka när det är blött ute."] },
        { id: "torka", rubrik: "Torka dem långsamt", stycken: ["Fyll skorna med tidningspapper och byt det efter en timme. Ställ dem i rumsvärme, aldrig vid ett element. Då torkar lädret ut och spricker.", "Vit rand av vägsalt? Torka med en trasa, ljummet vatten och en skvätt ättika. Kräma när skon är torr."] },
      ],
    },
    "skota-lader": {
      titel: "Så sköter du läder", beskrivning: "Borsta, kräma, vila. Så håller ett par läderskor i många år.", rubrik: "Läder är hud.", ingress: "Det torkar, spricker och behöver fett, precis som din. Fem minuter var fjärde vecka räcker långt.", bild: "/bilder/skovard.webp", miljo: "skovard", alt: "Händer som borstar en konjaksfärgad lädersko på en gammal träbänk", minuter: 4, vidare: { text: "Se vad dina skor behöver", href: "/skovard" },
      delar: [
        { id: "vila", rubrik: "Låt dem vila", stycken: ["Lädret suger upp fukt från foten. Ge skorna en dag emellan, så hinner de torka. Skoblock i trä håller formen och drar åt sig fukten."] },
        { id: "krama", rubrik: "Kräma när det känns torrt", stycken: [{ steg: ["Ta ur snörena och borsta bort dammet.", "Gnid in lite kräm i små cirklar med en trasa.", "Vänta tio minuter och borsta tills lädret blänker."] }, "Prova krämen på ett ställe som inte syns. Konjak och andra ljusa färger kan mörkna."] },
        { id: "mocka", rubrik: "Mocka är något annat", stycken: ["Ingen kräm på mocka. Borsta den torr, åt ett håll, och impregnera innan första turen."] },
      ],
    },
    "brollop-pa-gras": {
      titel: "Skor till bröllop på gräs", beskrivning: "En smal klack sjunker. Så väljer du skor som klarar både gräsmattan och dansgolvet.", rubrik: "Gräs på dagen. Dansgolv på kvällen.", ingress: "En smal klack sjunker ner i gräsmattan. Tre saker att titta på innan du väljer.", bild: "/bilder/dans.webp", alt: "Konjaksfärgade sneakers på ett dansgolv av trä under ljusslingor", minuter: 2, vidare: { text: "Beskriv din fest", href: "/fraga" },
      delar: [
        { id: "sulan", rubrik: "Bred under foten", stycken: ["Ju större yta mot marken, desto mindre sjunker du. En platt ballerina, en ren sneaker eller en bred klack fungerar. En pump med smal klack gör det inte."] },
        { id: "farg", rubrik: "Räkna med gröna fläckar", stycken: ["Ljust läder går att torka av. Mocka och tyg suger åt sig. Impregnera dagen innan."] },
        { id: "ga-in", rubrik: "Gå in dem", stycken: ["Ha skorna på dig inne en timme om dagen veckan före, med strumporna du ska ha. En ny sko på en tolv timmar lång fest är ett säkert skoskav."] },
      ],
    },
  },
};
