/* Obst- und Gemüsesorten: Name|weitere Schreibweisen. Zählen soll jede Sorte nur einmal pro Woche.
   Wörter dürfen auch hinten in einem anderen stehen (Rispentomaten), mit "=" nur genau so.
   Nicht dabei: Kartoffeln, Hülsenfrüchte wie Linsen, Nüsse, Getreide und Kräuter. */
const PLANTS=`Ananas
Apfel|äpfel|apfelmus|apfelmark
Aprikose|aprikosen
Artischocke|artischocken|artischockenherzen
Aubergine|auberginen
Avocado|avocados
Banane|bananen
Birne|birnen
Blattsalat|=salat|kopfsalat|eisbergsalat|=eisberg|römersalat|salatherzen|lollo|pflücksalat|blattsalate
Blumenkohl|karfiol
Brokkoli|broccoli
Brombeere|brombeeren
Champignon|champignons
Chicorée|chicoree
Chinakohl
Clementine|clementinen|mandarine|mandarinen
Cranberry|cranberries
Dattel|datteln
Erbse|=erbsen|gartenerbsen|markerbsen|zuckererbsen|zuckerschoten|=zuckerschote
Erdbeere|erdbeeren
Feige|feigen
Feldsalat|ackersalat
Fenchel|fenchelknolle
Frühlingszwiebel|frühlingszwiebeln|lauchzwiebel|lauchzwiebeln
Granatapfel|granatäpfel|granatapfelkerne
Grapefruit|grapefruits|pampelmuse
Grüne Bohnen|prinzessbohnen|buschbohnen|brechbohnen|schnittbohnen|stangenbohnen
Grünkohl
Gurke|gurken
Heidelbeere|heidelbeeren|blaubeere|blaubeeren
Himbeere|himbeeren
Honigmelone|honigmelonen|=melone|=melonen|cantaloupe|galiamelone
Ingwer
Johannisbeere|johannisbeeren
Karotte|karotten|möhre|möhren|=mohrrübe|=mohrrüben
Kirsche|kirschen
Kiwi|kiwis
Knoblauch
Kohlrabi
Kürbis|hokkaido|butternut
Lauch|=lauch|porree
Mais|zuckermais
Mango|mangos
Mangold
Nektarine|nektarinen
Olive|oliven
Orange|orangen|apfelsine|apfelsinen
Pak Choi|=pakchoi|=pak-choi
Papaya|papayas
Paprika|paprikas|spitzpaprika|paprikaschote|paprikaschoten
Passionsfrucht|maracuja|maracujas
Pastinake|pastinaken
Peperoni|chilischote|chilischoten
Pfifferling|pfifferlinge
Pfirsich|pfirsiche
Pflaume|pflaumen|zwetschge|zwetschgen|zwetschke|zwetschken
Radieschen
Rettich
Rhabarber
Rosenkohl
Rote Bete|=rote beete|=rote rübe|=rote rüben|=randen
Rotkohl|=blaukraut|rotkraut
Rucola|rauke
Sellerie|staudensellerie|knollensellerie|stangensellerie
Spargel
Spinat|blattspinat|babyspinat
Stachelbeere|stachelbeeren
Steckrübe|steckrüben
Süßkartoffel|süßkartoffeln
Tomate|tomaten
Wassermelone|wassermelonen
Weintraube|weintrauben|trauben|traube
Weißkohl|=weißkraut|sauerkraut|spitzkohl
Wirsing
Zitrone|zitronen
Zucchini|zucchinis
Zwiebel|zwiebeln|schalotte|schalotten`.split('\n').map(l=>{const[name,...w]=l.split('|');return{name,w:[name.toLowerCase(),...w].map(x=>{const only=x[0]==='='||x.length<5||x.includes(' ');return{t:x.replace('=',''),only}})}});

const PLANT=(()=>{
  const low=s=>String(s??'').normalize('NFC').toLowerCase(),split=s=>low(s).split(/[^a-zäöüßéè-]+/).filter(Boolean);
  const phrases=PLANTS.flatMap(p=>p.w.filter(x=>x.t.includes(' ')).map(x=>({n:p.name,t:x.t}))),single=PLANTS.flatMap(p=>p.w.filter(x=>!x.t.includes(' ')).map(x=>({n:p.name,...x})));
  /* Das längste passende Wort gewinnt: Granatapfel ist kein Apfel */
  const one=w=>{let b=null;for(const x of single)if((w===x.t||!x.only&&w.endsWith(x.t)&&!NOT.test(w))&&(!b||x.t.length>b.t.length))b=x;return b?.n};
  const NOT=/^schnittlauch$|kicher|kaffee|soja|kidney/;
  const scan=s=>{const r=[];let t=' '+split(s).join(' ')+' ';for(const p of phrases)if(t.includes(' '+p.t+' ')){r.push(p.n);t=t.replaceAll(' '+p.t+' ',' ')}for(const w of t.split(' '))for(const x of w?[w,...(w.includes('-')?w.split('-'):[])]:[]){const n=one(x);if(n){r.push(n);break}}return[...new Set(r)]};
  /* Verarbeitetes, in dem Obst oder Gemüse meist nur Geschmack ist. Von Hand lässt es sich trotzdem anhaken */
  const BLOCK=/saft|schorle|nektar|limonade|eistee|sirup|joghurt|jogurt|quark|skyr|pudding|kuchen|torte|strudel|muffin|riegel|müsli|marmelade|konfitüre|gelee|fruchtaufstrich|chips|pulver|aroma|geschmack|bonbon|gummi|so[ßs]+e\b|sauce|ketchup|pizza|lasagne|öl\b|essig|brot|brötchen|keks|schoko|drink|shake|smoothie|protein|whey|dressing|likör|wein\b|bier|pesto|creme|käse|hummus|burger|eiscreme|sorbet|\b(eis|tee|cola|fanta)\b|früchtetee/;
  /* Mischungen: Hier darf die Zutatenliste direkt übernommen werden */
  const MIX=/gemüse|gemuse|beerenm|beeren-?mi|obstsalat|obstm|früchtem|suppengrün|salatm/;
  const auto=s=>BLOCK.test(low(s).replace(/weintraube/g,'traube'))?[]:scan(s);
  const canon=s=>{s=String(s).normalize('NFC').trim().replace(/\s+/g,' ').slice(0,40);const r=scan(s);return r.length===1?r[0]:s.charAt(0).toUpperCase()+s.slice(1)};
  const list=s=>{const m=new Map();for(const x of String(s).split(/[,;\n]/)){const c=canon(x);if(c&&!m.has(c.toLowerCase()))m.set(c.toLowerCase(),c)}return[...m.values()]};
  return{scan,auto,canon,list,mix:s=>MIX.test(low(s))&&!BLOCK.test(low(s))}})();
