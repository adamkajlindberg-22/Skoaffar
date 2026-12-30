import type { Innehall } from "./typer";

export const en: Innehall = {
  sidor: {
    frakt: {
      titel: "Shipping and returns", beskrivning: "How the shoes get to you, and how to send them back if they were not right.", rubrik: "Home to you. And back, if need be.", ingress: "Every shoe has its own delivery day, because the shoes come from different warehouses in Europe.",
      delar: [
        { id: "leverans", rubrik: "When do they arrive?", stycken: ["The day is shown on every shoe, in the cart and in the e-mail after the purchase. We give the latest day and count working days only.", "If you order after 2 pm the shoes leave the next working day.", "If you buy two pairs from different warehouses they may come in two parcels. Then you see a delivery day for each pair."] },
        { id: "frakt", rubrik: "What does shipping cost?", stycken: ["The price is worked out at checkout, before you pay. There you also see which pick-up points and parcel lockers are near you.", "Which countries we ship to will be written here before the shop opens."] },
        { id: "retur", rubrik: "Send them back", stycken: ["You can return the shoes within 30 days of the day you got them. Try them indoors on a clean floor, so they can be sold again. Not sure? The [home fitting](/provrundan) tells you whether to keep them, lace them again or exchange them.", { steg: ["Sign in to [your account](/konto) and choose the order, or write to [customer service](/kundservice).", "Choose why the shoes were not right. If they were too small we show you at once which size would have fitted.", "Put the shoes in their box and hand in the parcel at the pick-up point."] }, "You get the money back the same way you paid, no later than 14 days after you withdrew. We may wait to pay until the shoes have arrived or you have shown that they are sent."] },
        { id: "byta", rubrik: "Change size", stycken: ["Return the pair and order the new size right away, if it is in stock. Then you don't have to wait for the first parcel to arrive. The [home fitting](/provrundan) tells you which size to change to."] },
        { id: "returfrakt", rubrik: "Who pays for the return?", stycken: ["If something is wrong with the shoes, we pay. What an ordinary return costs will be written here before the shop opens."] },
        { id: "angra", rubrik: "Withdraw from the purchase", stycken: ["The law always gives you 14 days to withdraw from an online purchase, without saying why. You do that on the page [Withdraw from the contract here](/angra). Order number and e-mail are enough."] },
        { id: "fel", rubrik: "Something is wrong with the shoes", stycken: ["If the sole comes loose or a seam splits it is a complaint, and nothing you should pay for. You can complain for three years. [How to make a complaint](/reklamation)."] },
      ],
    },
    villkor: {
      titel: "Terms of purchase", beskrivning: "The terms when you shop at Kardua, in plain words.", rubrik: "Terms of purchase", ingress: "You buy from us, even when the shoes are sent from another warehouse. If something goes wrong, we are the ones to turn to.",
      delar: [
        { id: "avtal", rubrik: "Order and contract", stycken: ["The contract applies when you get an order confirmation by e-mail. If you are under 18 you need permission from your guardian.", "If a shoe sells out before we can send it you are told at once and get your money back."] },
        { id: "pris", rubrik: "Price and payment", stycken: ["All prices are in Swedish kronor including VAT. Shipping is shown at checkout before you pay.", "If a shoe is reduced, the lowest price of the last 30 days is shown next to it.", "You pay in Shopify's checkout. We never see your card number."] },
        { id: "matt", rubrik: "Measurements and fit", stycken: ["The Foot passport and Shoe X-ray calculate from your measurement and the inside length of the shoe. It is a calculation, not a promise of how the shoe feels, and not medical advice. Where the measurement comes from is always shown next to the answer."] },
        { id: "angerratt", rubrik: "Right of withdrawal, 14 days", stycken: ["You may withdraw within 14 days of the day you got the shoes. If you bought several pairs in one order, the days count from the last parcel.", "Use [Withdraw from the contract here](/angra), write to us or use the Swedish Consumer Agency's form. You get a receipt by e-mail.", "Send the shoes back within 14 days of withdrawing. You get the full price and the standard shipping to you back within 14 days, but we may wait until the shoes have arrived or you have shown that they are sent.", "If you have used the shoes more than needed to try them on, we may deduct for the loss in value."] },
        { id: "oppet", rubrik: "Returns within 30 days", stycken: ["On top of the 14 days in law we accept returns for 30 days. The shoes should be unused and in their box."] },
        { id: "reklamation", rubrik: "Complaints", stycken: ["We are responsible for faults that were there when you got the shoes and that show within three years. If the fault shows within two years it counts as having been there from the start, unless we can show otherwise.", "Get in touch as soon as you see the fault. Within two months is always in time.", "We repair the shoes, replace them or give you the money back. We pay the shipping."] },
        { id: "tvist", rubrik: "If we do not agree", stycken: ["You can turn to the Swedish National Board for Consumer Disputes, arn.se. We follow their decisions. The Swedish Consumer Agency gives free advice at hallåkonsument.se."] },
      ],
    },
    reklamation: {
      titel: "Complaints", beskrivning: "Something wrong with the shoes? What to do, what counts as a fault and what you are entitled to.", rubrik: "Something wrong? We fix it.", ingress: "Every pair comes with three years to make a complaint. It is the law, and it costs you nothing.",
      delar: [
        { id: "sa", rubrik: "What to do", stycken: [{ steg: ["Take a photo of the fault and one of the whole shoe.", "Write to [customer service](/kundservice) with your order number. Tell us when you saw the fault.", "If we need to see the shoes you send them to us. We pay the shipping."] }] },
        { id: "vad", rubrik: "What counts as a fault?", stycken: [["The sole comes loose or a seam opens, even though you have worn the shoes as normal.", "The shoe is not as shown: wrong colour, wrong material or wrong size.", "The shoe cannot handle what we have written that it handles."], "Normal wear is not a fault. Nor is leather that has dried out because it never got any cream. [Shoe care](/skovard) shows how to avoid that."] },
        { id: "sedan", rubrik: "What happens next?", stycken: ["We repair the shoes or replace them. If that does not work you get your money back. If you would rather keep them you can get part of the price back."] },
        { id: "lagen", rubrik: "What does the law say?", stycken: ["We are responsible for faults that were there when you got the shoes and that show within three years. If the fault shows within two years it counts as having been there from the start, unless we can show otherwise.", "Get in touch as soon as you see the fault. Within two months is always in time."] },
        { id: "tvist", rubrik: "If we cannot agree", stycken: ["Turn to the Swedish National Board for Consumer Disputes, arn.se. We follow their decisions."] },
      ],
    },
    integritet: {
      titel: "Privacy", beskrivning: "What we know about you, why, for how long and how you remove it.", rubrik: "Your feet are yours.", ingress: "We keep what is needed for the shoes to fit and arrive. Nothing is sold on.",
      delar: [
        { id: "utan-konto", rubrik: "When you are not signed in", stycken: ["Foot passport, shelf, taste and city stay in your browser only. They are never sent to us. You see and delete all of it on the [Account](/konto) page.", "If you send your measurements as a link, or move your shelf to another device with the code on the Account page, the details are in the link itself. They never pass through our server, but anyone who has the link can read them."] },
        { id: "bevaka", rubrik: "When you ask us to tell you", stycken: ["If your size is sold out you can leave your e-mail address on the shoe's page. We then store the address, the shoe and the size. The basis is your consent. When the size is back we send one single e-mail and delete the data. If nothing has happened in 90 days we delete it anyway."] },
        { id: "konto", rubrik: "When you have an account", stycken: ["Then foot measurements, the shoes on your shelf, the days you wore them, answers on how they fitted, taste and city are saved in our database, so they are there on all your devices. The legal basis is the agreement about your account. We keep them until you delete them or the account.", "Name, e-mail and orders are kept by Shopify. Purchase records are kept for seven years, because Swedish bookkeeping law requires it."] },
        { id: "foton", rubrik: "Photos", stycken: [["If you place a shoe in your own photo in the Studio, it all happens in your browser. The photo is never sent.", "If you see the shoe on your floor through the camera, it is your phone's own feature that shows the image. Kardua never gets to see it.", "If you want to see the shoe on your own legs, with AI, the photo is sent when you press the button. First we remove place, time and camera model. We keep neither the photo nor the picture you get.", "If you photograph a shoe in Ask, an AI reads the photo and answers. We do not keep it."], "AI pictures in the Studio are for adults only, and only for your own picture or someone who has said yes."] },
        { id: "ai", rubrik: "When you use AI", stycken: ["Ask and the Studio use services that process text and photos for us: Anthropic for the answers, and FASHN and fal for the pictures. They may not use your material for anything of their own. How long each of them keeps it will be stated here before the tools open."] },
        { id: "sparrar", rubrik: "Limits against misuse", stycken: ["So that nobody empties the AI tools, we count pictures and questions. Your IP address is turned into a code that changes every day, so it cannot be read back. The legal basis is our legitimate interest in keeping the service open."] },
        { id: "vilka", rubrik: "Who helps us", stycken: ["Shopify handles checkout, orders and sign-in. Supabase stores what belongs to the account. The warehouse gets your name and address to send the parcel. The weather comes from MET Norway for the city you chose, with nothing about you."] },
        { id: "ratt", rubrik: "Your rights", stycken: ["You may see, correct, download and delete your data. Most of it you do yourself on the [Account](/konto) page. For the rest, write to [customer service](/kundservice).", "If you are not satisfied you can complain to the Swedish Authority for Privacy Protection, imy.se."] },
      ],
    },
    kakor: {
      titel: "Cookies", beskrivning: "We only use cookies that are needed for the site to work.", rubrik: "Only the ones we need.", ingress: "There is no advertising and no tracking on the site. That is why you do not meet a cookie box.",
      delar: [
        { id: "kakor", rubrik: "Cookies", stycken: [["NEXT_LOCALE remembers whether you read in Swedish or English. Gone when you close the browser.", "kardua_korg remembers your cart for 14 days. It is called kardua_exempelkorg until the shop has opened.", "kardua_korgkund remembers that the cart belongs to your account, so that the checkout knows you. Stays as long as the cart.", "kardua_gast counts how many pictures and questions you have made without an account. Set only when you use the Studio or Ask, and stays for a year.", "kardua_inloggning exists for at most 15 minutes while you sign in.", "kardua_konto keeps you signed in for 30 days. It is encrypted."]] },
        { id: "webblasaren", rubrik: "Saved in the browser", stycken: ["Foot passport, shelf, taste, city and cart are saved in the browser's own storage, under names that start with kardua. The tab remembers the shoes you just looked at until you close it. They are not sent to us unless you sign in. Delete them on the [Account](/konto) page or in the browser settings."] },
        { id: "framover", rubrik: "If we want to measure more", stycken: ["If we start measuring visits in a way that needs your yes, we ask first. No will be as easy to press as yes."] },
      ],
    },
    tillganglighet: {
      titel: "Accessibility", beskrivning: "How Kardua is built to work for everyone, and what does not yet.", rubrik: "Everyone should be able to buy shoes.", ingress: "The goal is WCAG 2.2, level AA, on every page.",
      delar: [
        { id: "sa", rubrik: "How we have built it", stycken: [["Everything can be done with a keyboard. The lamp has an ordinary button, and Swipe has two.", "Shoe X-ray always gives the answer in words, for example that size 42 fits with 13 millimetres in front of the toe.", "Colour is never the only thing that tells two messages apart.", "Text can be enlarged to 200 percent.", "If you have turned off motion on your device you get stills instead of film. Every film can be paused.", "Sound never starts by itself."]] },
        { id: "brister", rubrik: "What we know is not good yet", stycken: [["The shoe in 3D can be turned with the arrow keys but cannot be fully described in words. Measurements and materials are in text next to it.", "Checkout and sign-in belong to Shopify. We cannot change everything in them."]] },
        { id: "hor", rubrik: "Tell us", stycken: ["If you get stuck somewhere we want to know. Write to [customer service](/kundservice) and we help you shop in the meantime. If you are not satisfied with the answer you can turn to the Swedish Post and Telecom Authority, pts.se."] },
      ],
    },
    om: {
      titel: "About us", beskrivning: "Why Kardua exists, how we work out the fit and what is made with AI.", rubrik: "We started from the ground up.", ingress: "Between 22 and 37 per cent of shoes bought online are sent back, depending on the study. Mostly because they did not fit. We wanted to do something about that.",
      delar: [
        { id: "ide", rubrik: "The idea", stycken: ["You measure your feet once. Then every shoe shows how much room is left in front of the toe, in millimetres, before it is in your cart.", "We have no warehouse of our own. The shoes are sent straight from shoemakers and suppliers in Europe. But you buy from us, and we are the ones who answer if something goes wrong."] },
        { id: "utbud", rubrik: "The range", stycken: ["Nobody wears sneakers every day. So we carry ten kinds, from wellies to pumps, and work out the fit the same way whoever made the shoe.", "Each kind gets the room in front of the toes it needs. If we do not have what you are looking for, [Ask](/fraga) says so."] },
        { id: "rakning", rubrik: "How we calculate", stycken: ["A European shoe size is two thirds of a centimetre. So size 42 is 280 millimetres inside, on paper. In reality it differs between shoes, so we want the inside length from whoever makes the shoe, or measure a pair ourselves.", "Then we subtract your longest foot. A sneaker wants 10 to 15 millimetres to spare, a ballet flat 4 to 9. If the measurement is missing we say so, instead of guessing."] },
        { id: "aldrig", rubrik: "What we never do", stycken: [["Count down to a price that is still there tomorrow.", "Write \"only two left\" when it is not true.", "Show reviews from someone who has not bought the shoe.", "Sell your measurements."]] },
        { id: "bilder", rubrik: "The pictures", stycken: ["The places and films on this site are made with AI, and the shoes in them are not for sale. Every shoe you can buy has been photographed for real, and the pictures show the shoe you get.", "Shoe X-ray is a calculation and not an X-ray image. Nothing medical can be seen in it."] },
      ],
    },
  },
  fragor: [
    { fraga: "Where is my parcel?", svar: "Track it from [your account](/konto) or from the link in the e-mail. If the delivery day has passed, get in touch and we will look for it." },
    { fraga: "The shoes are too small. What do I do?", svar: "Keep them unused and start a return from [your account](/konto). Choose \"Too small\" and you see which size would have fitted. Order it right away if it is in stock." },
    { fraga: "How do I measure my feet?", svar: "Heel against the wall, a line at the longest toe and a ruler. It takes two minutes. The [Foot passport](/fotpasset) shows each step." },
    { fraga: "What does \"Inside length missing\" mean?", svar: "The supplier has not told us how long the shoe is inside. Then we cannot say whether it fits, so we do not." },
    { fraga: "Something is wrong with the shoes.", svar: "Take a photo of the fault and write to us with your order number. You can complain for three years, and we pay the shipping. [How it works](/reklamation)." },
    { fraga: "I want to withdraw from the purchase.", svar: "You do that on [Withdraw from the contract here](/angra). You do not need to sign in or say why." },
    { fraga: "How can I pay?", svar: "The payment methods are shown at checkout. It is Shopify's checkout, so we never see your card number." },
  ],
  guider: {
    "mata-foten": {
      titel: "How to measure your foot with a ruler", beskrivning: "Paper, pencil, ruler and two minutes. That gives you a measurement you can trust.", rubrik: "Heel against the wall.", ingress: "Paper, pencil and ruler. Two minutes, and then no more guessing at sizes.", bild: "/bilder/fotpass.webp", miljo: "fotpass", alt: "A bare foot on a sheet of paper against a skirting board, with a pencil and a ruler", minuter: 2, vidare: { text: "Make your foot passport", href: "/fotpasset" },
      delar: [
        { id: "innan", rubrik: "Before you start", stycken: ["Measure in the evening. Feet swell during the day and are at their largest then. Wear the sock you plan to have in the shoe.", "Put the paper on a hard floor, right up against a wall."] },
        { id: "mat", rubrik: "Three steps", stycken: [{ steg: ["Stand on the paper with your heel against the wall and all your weight on the foot.", "Draw a line right in front of the longest toe. It is not always the big toe. Hold the pencil straight up.", "Measure from the wall edge to the line, in millimetres."] }, "Do the same with the other foot. The longest one decides the size."] },
        { id: "olika", rubrik: "If your feet differ in length", stycken: ["Most people's do. If the difference is more than five millimetres, an insole in the shoe for the shorter foot helps."] },
      ],
    },
    "ratt-storlek": {
      titel: "Why 42 is not always 42", beskrivning: "What the number in the shoe means, and how much room the foot needs.", rubrik: "Why 42 is not always 42.", ingress: "The number says how long the shoe is inside, on paper. The foot needs more room in a boot than in a ballet flat.", bild: "/bilder/hero-rontgen.webp", alt: "A shoe seen through, with the bones of the foot inside", minuter: 3, vidare: { text: "Try it in Shoe X-ray", href: "/skorontgen" },
      delar: [
        { id: "siffran", rubrik: "What the number means", stycken: ["A European size is two thirds of a centimetre. So size 42 is 280 millimetres inside, and 43 is just under seven millimetres longer.", "But every shoemaker has their own last, the wooden form the shoe is built around. That is why two shoes marked 42 can differ by half a size."] },
        { id: "plats", rubrik: "How much room the foot needs", stycken: ["The foot slides forward and gets longer when you walk. This much should be empty in front of the toe:", ["Sneaker: 10 to 15 millimetres", "Boot: 12 to 18 millimetres, to fit a thick sock", "Loafer: 5 to 10 millimetres, or it slips", "Ballet flat: 4 to 9 millimetres", "Pump: 2 to 6 millimetres"]] },
        { id: "bredd", rubrik: "Width", stycken: ["A shoe that is too narrow does not get better by being longer. Then the heel slips instead. Look for a wide last in the same size."] },
      ],
    },
    "regn-och-slask": {
      titel: "Shoes for rain and slush", beskrivning: "What keeps the water out, and how to dry the shoes without ruining them.", rubrik: "Dry feet until April.", ingress: "Water gets in at two places: through the leather and through the seam at the sole.", bild: "/bilder/regn.webp", miljo: "regn", alt: "Brown boots on a wet stone step in front of a blue door", minuter: 3, vidare: { text: "Waterproof them now", href: "/skovard" },
      delar: [
        { id: "valj", rubrik: "Choose the right shoe", stycken: [["Smooth leather resists water better than suede and fabric.", "A chunky rubber sole grips and keeps the foot a little above the puddle.", "A tongue that is sewn to the sides keeps water out at the laces.", "Allow room for a thick sock."]] },
        { id: "impregnera", rubrik: "Waterproof in time", stycken: ["Do it the day before you need it, because it has to dry overnight. Repeat every four weeks when it is wet outside."] },
        { id: "torka", rubrik: "Dry them slowly", stycken: ["Fill the shoes with newspaper and change it after an hour. Leave them at room temperature, never by a radiator. The leather dries out and cracks.", "White line from road salt? Wipe with a cloth, lukewarm water and a splash of vinegar. Use cream once the shoe is dry."] },
      ],
    },
    "skota-lader": {
      titel: "How to look after leather", beskrivning: "Brush, cream, rest. That makes a pair of leather shoes last for many years.", rubrik: "Leather is skin.", ingress: "It dries, cracks and needs fat, just like yours. Five minutes every four weeks goes a long way.", bild: "/bilder/skovard.webp", miljo: "skovard", alt: "Hands brushing a cognac leather shoe on an old wooden bench", minuter: 4, vidare: { text: "See what your shoes need", href: "/skovard" },
      delar: [
        { id: "vila", rubrik: "Let them rest", stycken: ["Leather absorbs moisture from the foot. Give the shoes a day in between so they have time to dry. Wooden shoe trees keep the shape and draw out the damp."] },
        { id: "krama", rubrik: "Cream when it feels dry", stycken: [{ steg: ["Take out the laces and brush off the dust.", "Rub in a little cream in small circles with a cloth.", "Wait ten minutes and brush until the leather shines."] }, "Try the cream on a spot that does not show. Cognac and other light colours can darken."] },
        { id: "mocka", rubrik: "Suede is different", stycken: ["No cream on suede. Brush it dry, in one direction, and waterproof it before the first walk."] },
      ],
    },
    "brollop-pa-gras": {
      titel: "Shoes for a wedding on grass", beskrivning: "A thin heel sinks. How to choose shoes for both the lawn and the dance floor.", rubrik: "Grass by day. Dance floor by night.", ingress: "A thin heel sinks into the lawn. Three things to look at before you choose.", bild: "/bilder/dans.webp", alt: "Cognac sneakers on a wooden dance floor under string lights", minuter: 2, vidare: { text: "Describe your party", href: "/fraga" },
      delar: [
        { id: "sulan", rubrik: "Wide under the foot", stycken: ["The larger the area on the ground, the less you sink. A flat ballerina, a clean sneaker or a block heel works. A pump with a thin heel does not."] },
        { id: "farg", rubrik: "Expect green stains", stycken: ["Light leather can be wiped clean. Suede and fabric soak it up. Waterproof them the day before."] },
        { id: "ga-in", rubrik: "Break them in", stycken: ["Wear the shoes indoors for an hour a day the week before, with the socks you will wear. A new shoe at a twelve-hour party is a sure blister."] },
      ],
    },
  },
};
