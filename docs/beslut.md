# Beslut i bygget

| Beslut | Varför |
|---|---|
| Sajten i Next.js, appen i Expo, delad kod i `paket/` | Samma uträkning och samma texter överallt. Appen ligger utanför arbetsytan eftersom den har en annan version av React. |
| Startsidan visar bredden före verktygen | Kunden ska förstå på fem sekunder att här finns alla sorters skor. Verktygen är skälet att köpa dem här. |
| Tio sorter i stället för märken | Kunden letar efter en sort eller ett tillfälle. Inga märken nämns förrän avtal finns. |
| Finns färgen inte i sorten visas sorten i andra färger | En tom lista hjälper ingen, men sidan säger att färgen saknas. `sokLista` i `paket/shopify`. |
| Exempelbutik när Shopify saknas | Allt går att visa och prova. Skorna är märkta som exempel och går aldrig att betala. |
| Exempelskor i Shopify har fältet `exempel` | Annars skulle sajten visa dem som riktiga skor. De går bara att betala i ett provköp (`KARDUA_PROVKOP=1`) och försvinner när sajten öppnar. |
| En uppgift som saknas blir tom, aldrig gissad | Regeln i planen. `paket/shopify/test/storefront.test.ts` vaktar den. |
| Fotpass, hylla och svep ligger i webbläsaren tills man loggar in | Allt går att använda utan konto. Vid inloggning slås enheterna ihop, se `lib/slaihop.ts`. |
| Ingen kakruta | Sajten sparar bara det som behövs för att fungera. Läggs statistik eller annonser till måste man få säga nej lika lätt som ja. |
| Studion sparar varken fotot eller resultatet | Strängare än planens 24 timmar, och enklare att lova. Platsdata tas bort innan fotot skickas vidare. |
| Fotomätningen är inte byggd | Planen kräver ett test på 30 personer först. Linjalen är huvudvägen. |
| Studion ställer skon i kundens foto i 3D, i webbläsaren | Det kostar inget, fungerar innan AI-tjänsterna är igång och fotot lämnar aldrig enheten. AI behövs bara för att byta skor på någons fötter. |
| Verktygen frågar `/api/lage` vad som är igång | Ingen ska möta en stängd dörr. Är AI, konto eller väder avstängt visar sidan det som fungerar och lovar inget mer. |
| Utan konton finns inga gränser för personer och hylla | Gränsen är till för att det ska löna sig att logga in. Kan man inte logga in är den bara i vägen. |
| Mått skickas i länken, efter # | Den delen av en adress skickas aldrig till någon server. Den som får länken väljer själv om måtten ska sparas. |
| Fråga minns samtalet även utan AI | `tolkaSamtal` i `paket/shopify`: en ny färg eller ett nytt pris ersätter det gamla, väder läggs till. Snabbvalen visas bara när de ger träff. |
| Väder är ett krav, inte ett önskemål | Den som skriver ”regn och slask” ska inte få en sko som bara tål torrt väder. |
| Bredden får lämnas tom, och döms på den bredaste foten | Den ändrar bara rådet om lästen, aldrig storleken. Skon måste rymma båda fötterna. |
| Vädret väljs för hand tills vädertjänsten är igång | MET Norway kräver att en ansvarig person läser och godkänner villkoren först. |
| Filmerna går runt i 4K som AV1 och HEVC, annars HD | Telefonen eller datorn väljer den skarpaste fil den spelar utan att hacka. |
| Miljöfotona visas i upp till 5120 punkter | Mastrarna räcker till det, och en 5K-skärm visar skillnaden. Telefonen får ett eget utsnitt på 2160. |
| Filmerna får fotots skärpa där inget rör sig | Uppskalad film blir vaxig. `bildverkstad/skarp.py` hämtar läderytan och stygnen ur fotot. |
| Skrollfilmerna är stillbilder i 4K plus små bildrutor | Kameran står still, så detaljerna läggs tillbaka på grafikkortet. Se `bildverkstad/LÄSMIG.md`. |
| Telefoner får egna utsnitt av miljöerna | Lika skarpt men en tredjedel så tungt. |
| Startsidans film visar exempelskon Omväg | Byts när den första riktiga skon är fotad. |
| Visningen på GitHub Pages byggs ur samma kod, utan server | Sajten går att öppna med en länk. `apps/webb/visning` byter bara ut det som kräver Next eller en server. Samma bygge utan `KARDUA_PAGES=1` ryms på claude.ai. |
| Skor utan foto står i en fotograferad kartong | En tom plats eller en tecknad ruta ser ofärdig ut. Kartongen kommer ur `paket.webp`, se `bildverkstad/kartong.py`. |
| Appens hylla är samma fotograferade vägg som sajtens | Tre plan i en bild. Fler skor än sex upprepar de två nedersta planen, se `apps/app/src/lib/vagg.ts`. |
| Skokorten säger vad det är för sko tills kunden har mätt, och sedan hur den sitter | Ett omdöme om någon annans fot hjälper ingen. "Löpsko i ljusgrå stickad väv" gör det. |
| 3D-skorna värms upp del för del i en osynlig bild | Allt på en gång frös sidan när skon dök upp. Nu tar varje del ett litet steg, se `apps/webb/src/lib/varm.ts`. |
| Tryck innan sidan har vaknat sparas och utförs sedan | På en långsam telefon försvann de annars, också när sidan byggdes om efter en länk med en vald sko. Se `apps/webb/src/lib/tidigatryck.ts`. Knappar som öppnar en ruta på ett annat ställe ropar genom `ropa.ts`, som väntar tills rutan hör. |
| Skon på kundens golv visas med telefonens egen kameravisare | iPhone får en USDZ-fil som görs i telefonen, Android använder WebXR. Datorn visar en kod att fotografera. Inget kostar något och inga kamerabilder lämnar enheten. Se `apps/webb/src/lib/golvet.ts`. |
| Skalan på golvet går inte att ändra med fingrarna | Poängen är den riktiga storleken. Man byter skostorlek i stället. |
| Snöret ritas i webbläsaren ovanpå ett foto | Sex snörningar steg för steg skulle annars kräva över 50 bilder, och de skulle inte stämma med varandra. Väven kommer ur fotot av skovården. |
| Packa tar högst tre par | Fler än så bär ingen. Från tre dagar läggs ett par till så att läder hinner torka. |
| Laga räknar på kundens egna siffror | Vi gissar aldrig vad en skomakare tar. Kunden skriver priset, och sidan räknar ut hur många gånger till skorna måste användas. |
| Sexton verktyg i tre grupper | Nio i rad gick att överblicka, inte sexton. Sökningen hittar dem också på det man känner, som "hälen glider". |
| Hjälp mig välja är vägen in för den som inte vet var man börjar | Fyra frågor, en i taget, och sedan ett par med skälen. Den bygger på samma sökning som Fråga och butiken, så att de aldrig säger emot varandra. Regeln finns i `paket/shopify/src/valj.ts`. |
| En sko som inte sitter väger tyngst, sedan priset, sedan färgen | Färgen är smak, priset är en gräns, och en sko som inte sitter är inget förslag. Stämmer inget par på allt sägs det, och skillnaden står på skon. |
| Svaren i Hjälp mig välja står i adressen | Bakåt i webbläsaren går till förra frågan, och svaret går att skicka till någon. Appen håller svaren i minnet. |
| Den som inte har mätt får säga sin vanliga storlek | Det räcker för att sålla, men sidan skriver "borde sitta" och säger vad det är räknat på. Fotpasset går alltid före. |
| Varje verktyg slutar med ett nästa steg | Sidorna tog förut slut i sidfoten. Steget är det kunden oftast behöver sedan, och samma på sajten och i appen. Se `Sedan.tsx`. |
| Startsidans andra knapp är Hjälp mig välja, inte Mät dina fötter | Den som är ny vill ha skor, inte mäta. Mätningen erbjuds i tredje frågan, i röntgenscenen och i butiken. |
| "Fortsätt där du var" visas bara för den som har något sparat | En ny kund ser ingenting. Raden byggs i webbläsaren av det som redan finns där och skickas ingenstans. |
| Matcha följer en tabell, inte en AI | Sexton plaggfärger mot nio skofärger, från "går bäst" till "hade vi hoppat över", med ett skäl i en mening. Det är vår smak och det står på sidan. Tabellen finns i `paket/shopify/src/matcha.ts`. |
| Byxorna i Matcha är ett foto som färgas | Fotot har vita byxor. Plaggets färg läggs på med multiply, så att veck och skuggor är de riktiga. Appen gör samma sak med två genomskinliga lager, se `apps/app/src/komponenter/Byxor.tsx`. |
| Färgen ur kundens foto läses på enheten | Mitten av en liten ruta där kunden trycker, så att en knapp eller ett veck inte ändrar färgen. Fotot skickas aldrig. Skorna väljs efter den närmaste av de sexton färgerna. |
| Egna paret kommer före nya skor i Matcha | Den som redan har ett par som går till ska få veta det först. Skor med eget foto är inte med, för vi vet inte vilken färg de har. |
| Ditt skoår säger bara det som går att räkna | Dagar, gånger och pris per gång kommer ur hyllan. Är det för få dagar för en vana visas inget om den. Bilden lämnar enheten först när kunden sparar den. |
| "Du tittade nyss på" glöms när fliken stängs | Skorna sparas i webbläsarens minne för besöket, inte på någon server. Se `apps/webb/src/lib/senast.ts`. |
| Snöret i loggan är lika tjockt som bokstäverna | Förut var det tunnare, och k:et såg svagare ut än resten. Alla mellanrum i k:et är 13 enheter, och samma mått skiljer k:et från a:et. Loggan ritas av `bildverkstad/logga.py`. |
| Ikonen är blå, inte ljus | En ljus ikon försvann i en ljus flik och på en ljus hemskärm. På blått syns den på båda. Snöret är ljusast, för det ligger framför stapeln. |
| iPhone får tre platta ikoner | En ljus, en mörk och en grå som telefonen färgar själv. Apples nya ikoner i lager får glas och skuggor, och det passar inte Karduas raka yta. |
| Flikens k är grövre än appens | Sexton punkter räcker inte till tunna mellanrum. Den minsta ikonen är ritad på hela punkter. |
| Loggan står till vänster i telefonen | Mitt i menyn hängde snöret i startsidans foto rakt över den. Över mörka foton är loggans eget snöre ljust, annars försvinner k:et. |
| Startsidans foto sänks på låga telefoner | I Safari på en liten iPhone låg texten över skon. Fotot och filmen sänks lika mycket: `--sank` i `Vaggen.module.css` och `sankt()` i `Film.tsx`. |
| Ett foto hämtas efter fotots bredd, inte rutans | Ett brett foto i en hög ruta beskärs. Räknar `sizes` på rutan blir fotot mjukt, och det syns först på en riktig skärm. `e2e/skarpa.spec.ts` säger till. |
| Fotots egen färg syns tills det har laddat | En grå ruta ser trasig ut. Tonerna räknas ut med `npm run toner` i `apps/webb` när en bild byts, och ett test säger till om någon saknas. |
| Provrundan frågar i stället för att gissa | När skorna har kommit vet foten mer än måttet. Fyra frågor ger ett råd: behåll, snöra om eller byt. Säger måttet emot foten ber sidan kunden mäta om innan bytet. |
| Nya skor jämförs med ett par kunden redan har | "7 mm längre inuti än dina Omväg i 42" säger mer än en siffra. Det visas bara när kunden själv har sagt hur det gamla paret sitter, och sidan säger till om innermåttet är räknat. |
| En slutsåld storlek leder vidare | Sitter en annan storlek också säger sidan det. Annars visas andra skor i samma storlek. Vi lovar inget om när den kommer tillbaka. |
| Hyllan flyttas med en kod, utan konto | Allt ligger packat i länkens del efter `#`, som aldrig skickas till någon server. Foton följer inte med. Formatet ligger i `paket/passform/src/flytt.ts` och delas av sajten och appen. |
| Sidfoten är låg överallt utom på startsidan | Den stora loggan upprepad på varje sida tog en hel skärm i telefonen. |
| "Sitter" gäller både längd och bredd | Förut fick en bred fot veta att skon satt, och först längre ner att den var för smal. Samma dom visas överallt. |
| Skor utan innermått döms aldrig | Jämför räknade ut längden och sa att skon satt. Nu står det att måttet saknas. |
| Kunden säger själv vad de egna skorna klarar | Sajten gissade efter skotyp och föreslog tygkängor i snö. |
| Två som sveper får en länk med de gemensamma skorna | `?urval=` i butiken. Länken går att dela. |
| Svep och Packa minns var man var under besöket | Man ska kunna titta på en sko och komma tillbaka. Studions foto ligger bara i minnet och är borta när sidan laddas om. |
| Finns inte lästen man söker säger sidan det | Annars ser det ut som att sökningen inte förstod. |
| 3D-skorna följer fotona | Snören, öljetter och sulor hade andra färger än på bilderna. Se `SKOR` i `3d/sko.py`. |
| Ett test följer varje sidas importer | En sida som glömt en textgrupp visar nyckeln för kunden. Se `apps/webb/test/sidtexter.test.ts`. |
| Hyllan säger sista dagen för öppet köp | Räknas från dagen skorna kom, som kunden kan rätta. Dagen står rakt ut, utan nedräkning. Den försvinner när skorna har burits eller dagen har passerat. |
| Påminnelsen ligger hos kunden | På sajten en kalenderfil, i appen en avisering som kunden själv slår på. Ingen server och inget konto behövs. |
| Antalet dagar står på ett ställe i koden | `OPPET_KOP_DAGAR` i `paket/passform/src/hylla.ts`. Ändras villkoren ska talet ändras där och i texterna. |
| Fråga svarar själv på praktiska frågor | Paket, retur, betalning och storlek har fasta svar som säger samma sak som infosidorna. De går före AI:n. Orden finns i `paket/shopify/src/arende.ts`, svaren under `fraga.arende`. Ändras villkoren ska de ändras där också. |
| Fråga säger vad vi inte har | Barnskor, en grön sko eller en känga för 1 000 kronor får ett rakt nej och det närmaste vi har. Se `samtala` i `paket/shopify/src/sok.ts`. |
| En ny skosort är en ny fråga | Den som går från vita sneakers till kängor vill inte ha vita kängor. Ord som ”samma” och ”de” syftar på det förra. |
| Säger foten och måttet emot varandra litar vi på foten | Provrundan visar vad fotpasset säger, och att mäta om blir huvudknappen. |
| Storlekstabellen gäller andra märken | Den räknar på standardmåttet. I butiken räknar vi på skons eget innermått, och då kan siffran bli en annan. |
| Piltangenter väljer direkt | I en grupp med ett enda val följer valet med fokus, som i webbläsarens egna. |
| Varje sort har sin egen genomlysning | En pumps ritad som en sneaker visade fel luft framför tån. Bilderna är uträknade ur fotona och samma fot som i den första röntgenbilden. Backe och Trapp är fotade snett framifrån och visas i 3D i stället. |
| Gummi får inga råd om impregnering eller kräm | Det är redan tätt. Rådet är att skölja, torka i rumsvärme och förvara mörkt. Reglerna står i `paket/passform/src/vard.ts` och delas av sajten och appen. |
| Laga frågar först var, sedan vad | Fjorton skador på rad gick inte att överblicka i en telefon, och svaret hamnade utanför skärmen. |
| Packa tar det par som är närmast att klara vädret | Klarar inget på hyllan kylan ska rådet ändå inte bli sandaler. |
| Ingen sko kallas vegansk | Leverantören lämnar material men inte vilket lim som används. Vi visar skor utan läder och mocka och säger vad vi inte vet. |
| Liknande skor följer det man ska göra | Gummistöveln fick sandaler bredvid sig när bara priset avgjorde. Nu väger sorten, släkten, vädret och klacken. Andra färger av samma modell räknas inte. |
| 3D-skorna klarar att bli av med grafikkortet | Telefonen kan ta tillbaka det när man byter app. Ljuset räknas om och skon ritas igen när vi får det. Se `apps/webb/src/lib/rumsljus.ts`. |
| Raden med sorter flyttar sig aldrig under fingret | Den ställde sig vid vald sort när sidan vaknade, även om kunden redan hade dragit den. Då hamnade trycket bredvid. |
| En väns mått tar aldrig över butiken | Den som redan har mätt sig fortsätter att handla till sina egna fötter. ”Vems fötter?” syns i butiken och hos varje sko så snart det finns fler än ett fotpass. |
| Egna mått går före storleken i en delad länk | Länken har `?delad=41`. Avsändarens val står i en rad under storlekarna och gäller bara den som inte har mätt sig. `?storlek=41` är kundens eget val och `&onskad` betyder att storleken är räknad på fötterna i en önskelista. |
| En exempelfot kallas exempel | ”41 är tajt” utan mått lät som en dom över skon. Nu står det först vilken fot det gäller. |
| Sitter ingen storlek visas skor som gör det | Högst två av samma sort. Samma modell på en annan läst kommer först. Se `apps/webb/src/butik/Battre.tsx`. |
| Skor som inte passar foten föreslås aldrig | Har kunden svarat att ett par är för litet eller för stort väljer Dagens skor och Packa ett annat. Par med öppet köp kommer sist, och då står sista dagen bredvid. |
| Önskelistan bär med sig måtten | Skorna man har gillat går att skicka till den som ska köpa. Måtten ligger efter `#`, så de skickas aldrig till någon server. |
| Dam och herr är inget filter | Exempelskorna är inte uppdelade så. Den som söker damskor ser alla och får veta varför. Delar leverantören upp dem får det omprövas. |
| Halkfritt lovas aldrig | Greppet står inte i uppgifterna. Vi visar skor gjorda för snö och säger det. |
| Stämmer inget på allt visas den närmaste skon | Priset släpps först, sedan storleken, sist färgen. Se `sokNara` i `paket/shopify/src/sok.ts`. |
| Valda filter står utanför rutan | Man ser vad som är valt och tar bort ett i taget. |
| Sökfältet i butiken göms på telefonen tills man har sökt | Sök ligger redan i toppen, och skorna behöver platsen. |
| Bilden när en länk delas är beskuren ur våra egna foton | `npm run delning` i `apps/webb` gör om dem. En per sida och sort, 1200 × 630. |
| Knapparna på en order beror på hur gammal den är | Följa och ångra gäller nya köp. Efter 60 dagar är frågan om något är fel på skorna. |
| Säger webbläsaren nej till att spara får kunden veta det | Annars försvinner fotpasset utan ett ord när fliken stängs. |
| Appen har ett fotpass, sajten flera | Telefonen är personlig. Kommer flera personer med i flytten gäller den som var vald på sajten. |
| Det går att radera allt i appen på ett ställe | Skärmen Dina uppgifter visar också vad som finns sparat och flyttar det till och från sajten. |
| Sparade uppgifter kontrolleras fält för fält när de läses | Sajten och appen byter form ibland, och en rad från en äldre version fick Packa att stanna helt. Det som går att läsa behålls. Går måtten inte att läsa får kunden mäta om, hellre än fel storlek. Se `paket/passform/src/stada.ts`. |
| En annan storlek än den vanliga förklaras | Hjälp mig välja säger om skon är kort eller lång inuti, eller om sorten sitter närmare foten än en sneaker. Stämmer ingen förklaring med måttet sägs ingen. Se `storleksskal`. |
| Fråga visar inte samma modell i tre färger | Stämmer en annan sko nästan lika bra, inom ett betygssteg, får den plats. Ber kunden om en sort får den sorten alla platserna. Se `deBasta` i `paket/shopify/src/sok.ts`. |
| Sidfoten börjar aldrig på första skärmen | Varukorgen och svaren hämtas i webbläsaren, och sidfoten hoppade när de kom. På telefonen visar den fem verktyg i stället för åtta, eftersom alla ligger bakom Alla verktyg. |
| Provbutiken har stökiga skor med flit | 255 skor med luckor, långa namn och udda foton, som från en riktig leverantör. Snygga exempel hittar inga fel. Se `apps/webb/prov`. |
| Skoväggen på startsidan visas från fem sorter | Den lovar ett brett utbud. Med färre sorter börjar sidan med skorna i stället, både på sajten och i appen. Se `paVaggen` i `paket/shopify/src/sorter.ts`. |
| Telefonen får en stående skovägg | På den breda syntes bara en del av sorterna, och resten fick ligga i en lista under. Den är klippt ur samma foto, och appen har samma vägg. |
| En sort utan skor behåller sin sida | Tar pumpsen slut en dag ska länken inte leda till ett fel. Sidan säger att de är slut och göms för sökmotorer så länge. |
| Korgen säger vad den väntar på | Svarar butiken långsamt står det att skon läggs i. Förut såg korgen tom ut under tiden. |
| Saknat foto blir en skokartong | Leverantörer byter och tar bort bilder. En kartong ser ut som en skoaffär, en trasig bild gör det inte. |
| Slutsålda skor hittas på namnet men föreslås aldrig | Den som söker på namnet vill veta att skon finns och är slut. Alla andra vill se skor som går att köpa. |
| Ett ovanligt långt skonamn får mindre rubrik | Leverantörens namn ändras inte, och ordet går inte av. |
| Testerna på GitHub får längre tid och ett nytt försök | Datorerna där är långsamma. Faller ett test två gånger är det rött. |
| Bara ett nej från Shopify loggar ut kunden | Svarar Shopify inte vet vi inget. Då säger vi att kontot inte går att nå, och kunden är inloggad när det är över. |
| Köpet går före kontot | Går kontot inte att nå vid kassan handlar kunden vidare som gäst. |
| Felbesked rullas fram på telefonen | Ett besked under skärmkanten ser ut som att knappen inte fungerar. |
| Det man skriver medan sidan vaknar räknas alltid | React märker ett fält en stund innan det lyssnar, och i Safari hinner kunden skriva då. Sajten jämför därför med vad React har noterat, och släpper fram tryck först när det stämmer. Se `apps/webb/src/lib/tidigatryck.ts`. |
| Skorna har en reserv som inte töms | Shopify säger till när något ändras, och då töms den vanliga kopian. Svarar Shopify fel just då visas reserven i stället för en felsida. Se `reserv` i `apps/webb/src/lib/butik.ts`. |
| Två enheter får aldrig skriva över varandra | Kontot har ett versionsnummer. Hann en annan enhet före hämtas det den sparade, och båda ändringarna läggs ihop mot det som fanns sist. Se `slaihop.ts`. |
| Kontot sparas även på ett dåligt nät | Varje anrop har en tidsgräns. Går det fel försöker webbläsaren igen efter 4, 15, 60 och 300 sekunder, och direkt när nätet är tillbaka. Har inget ändrats laddas inget upp. |
| En misslyckad AI-bild kostar inget, men missbruk gör det | Kundens kvot lämnas tillbaka när det var vårt eller leverantörens fel. Spärren per IP-adress lämnas aldrig tillbaka, annars går den att kringgå. |
| Kakorna är bara osäkra på den egna datorn | Safari slänger säkra kakor utan https. Är adressen `localhost` skickas de utan kravet, annars aldrig. |
| Står en 4K-film still byts den till HD | Resten av besöket. En film som hackar ser billigare ut än en i HD. Se `Slinga.tsx`. |
| Appen visar kvittot tills kunden stänger det | Shopifys kassa säger till när köpet är klart. Förut stängdes den direkt, och kunden hann inte se sitt ordernummer. |
| Testerna körs i Safari, Firefox och i låtsade telefoner | `motorer.yml`, `safari.yml` och `telefoner.yml`. Nästan alla fel som bara syntes ibland har visat sig vara riktiga fel för den som har en långsam telefon. |
