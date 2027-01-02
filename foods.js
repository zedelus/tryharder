// Übliche Durchschnittswerte pro 100 g/ml: Name|kcal|Protein|Kohlenhydrate|Fett|Portion|ml|Open-Food-Facts-Kategorien|ges. Fettsäuren|Zucker|Ballaststoffe|Salz
const FOODS=`Apfel|54|0.3|12|0.2|150||apples|0|10|2|0
Banane|93|1.1|21|0.3|120||bananas|0.1|17|2|0
Orange|47|0.9|9|0.2|150||oranges|0|8.5|2.2|0
Weintrauben|70|0.7|16|0.3|150||grapes|0.1|15.5|1.5|0.01
Erdbeeren|33|0.8|5.5|0.4|150||strawberries|0|5.5|2|0
Heidelbeeren|45|0.7|8|0.6|100||blueberries|0|7.5|4.5|0
Birne|56|0.5|12.5|0.3|150||pears|0|10|3.1|0
Mango|62|0.6|13|0.4|150||mangoes|0.1|12.5|1.7|0.01
Ananas|57|0.5|12.5|0.2|150||pineapples|0|12|1.4|0
Kiwi|58|1|10.5|0.6|75||kiwis|0|9|2.5|0.01
Trockenobst|280|2.5|63|0.6|30||dried-fruits|0.1|41|7.5|0.03
Avocado|165|2|2|16|100||avocados|2.5|0.5|6.5|0.01
Tomate|18|1|2.6|0.2|100||tomatoes|0|2.6|1|0.01
Gurke|13|0.6|1.8|0.2|150||cucumbers|0|1.7|0.7|0.01
Paprika|32|1.1|5.5|0.3|150||bell-peppers|0.1|5|2.2|0.01
Karotte|38|0.9|7|0.2|100||carrots|0|6|3|0.15
Brokkoli, gekocht|32|3|3|0.3|200||broccoli|0.1|1.7|3|0.05
Zwiebel|32|1.2|5.5|0.2|80||onions|0|5|1.7|0.01
Champignons|21|2.9|0.6|0.3|100||mushrooms|0.1|0.3|1.5|0.02
Blattsalat|14|1.2|1.3|0.2|80||salads|0|1.1|1.5|0.03
Spinat, gekocht|24|2.8|1|0.5|150||spinachs|0.1|0.5|2.5|0.2
Gemüse gemischt|40|2|6|0.4|200||vegetables,frozen-vegetables|0.1|3|3|0.1
Mais aus der Dose|85|2.8|15|1.3|80||canned-corn|0.4|5.5|3.1|0.4
Kartoffeln, gekocht|73|1.9|15.5|0.1|250||potatoes|0|0.8|1.6|0.01
Süßkartoffel, gekocht|84|1.5|18.5|0.1|250||sweet-potatoes|0|6|3|0.1
Pommes|280|3.6|36|13|150||french-fries|1.5|0.5|3.5|0.5
Kartoffelpüree|95|2|14|3.3|200||mashed-potatoes|1.8|1.3|1.5|0.6
Reis, roh|350|7.5|78|0.9|80||rices|0.2|0.2|1.4|0.01
Reis, gekocht|130|2.7|28|0.3|200|||0.1|0.1|0.5|0
Nudeln, roh|355|12.5|71|1.6|100||pastas|0.3|3|3.2|0.01
Nudeln, gekocht|150|5.5|30|0.9|250|||0.2|0.6|1.6|0.01
Couscous, gekocht|125|4.2|25|0.4|200|||0.1|0.3|1.7|0.01
Haferflocken|370|13.5|59|7|60||oat-flakes,rolled-oats|1.3|0.8|10|0.02
Müsli|370|10|60|8|60||mueslis|2.1|13|9|0.12
Knuspermüsli|440|9|62|16|60||crunchy-mueslis,granolas|4.5|17|7.5|0.24
Cornflakes|378|7|84|0.9|40||corn-flakes,breakfast-cereals|0.2|3.3|4.5|0.78
Mischbrot|225|6.5|44|1.1|50||breads|0.2|2|5|1.2
Vollkornbrot|210|7|38|1.5|50||wholemeal-breads,rye-breads|0.3|2.6|9|1.1
Toastbrot|260|8|47|3.5|25||toasts,sliced-breads|0.8|3.5|4.7|1.11
Brötchen|270|8.5|54|1.5|60||bread-rolls,buns|0.5|3|3.4|1.1
Croissant|410|8|44|22|60||croissants|11|9|2|0.94
Wrap, Tortilla|310|8|51|7.5|60||wraps,tortillas|1.1|1.9|3.9|1.08
Mehl|345|10|72|1|100||flours|0.2|0.7|3.5|0.01
Milch 3,5 %|65|3.4|4.8|3.5|200|1|whole-milks,milks|2.3|4.8|0|0.13
Milch 1,5 %|47|3.4|4.9|1.5|200|1|semi-skimmed-milks|1|4.9|0|0.13
Haferdrink|45|0.8|7|1.5|200|1|oat-based-drinks,plant-based-milk-alternatives|0.2|4.9|0.5|0.1
Naturjoghurt 3,5 %|65|3.8|4.5|3.5|150||plain-yogurts,yogurts|2.3|4.5|0|0.13
Naturjoghurt 1,5 %|48|4|5|1.5|150|||1|5|0|0.15
Fruchtjoghurt|95|3.3|14|2.7|150||fruit-yogurts|1.8|13|0.2|0.1
Griechischer Joghurt 10 %|125|4|4|10|150||greek-style-yogurts|6|4|0|0.1
Skyr natur|63|11|4|0.2|150||skyrs|0.1|4|0|0.1
Magerquark|67|12|4|0.2|250||quarks,fromages-blancs|0.1|4|0|0.1
Speisequark 20 %|100|11|3.5|4.5|250|||3|3.5|0|0.1
Hüttenkäse|98|12.5|2.8|4.3|200||cottage-cheeses|2.3|2.6|0|0.83
Frischkäse|250|5.5|4|24|30||cream-cheeses|16|3|0|0.8
Gouda|360|25|0.1|29|30||cheeses,hard-cheeses,goudas|20|0.1|0|1.8
Mozzarella|250|18.5|1|19|125||mozzarella|12|1|0|0.5
Feta|270|16.5|1|22.5|50||feta|16|0.5|0|2.25
Parmesan|395|33|0.1|29|20||parmigiano-reggiano|20|0|0|1.6
Sahne 30 %|290|2.4|3.3|30|30|1|creams|20|3.2|0|0.08
Butter|740|0.7|0.7|82|10||butters|54|0.7|0|0.02
Margarine|630|0.2|0.5|70|10||margarines|23|0|0|0.2
Pflanzenöl, Olivenöl|884|0|0|100|10||vegetable-oils,olive-oils|13|0|0|0
Pudding|115|3|17|3.5|150||desserts,dairy-desserts|2.1|12|0.3|0.13
Ei|140|12.5|0.7|10|60||eggs|3|0.5|0|0.35
Hähnchenbrust, roh|106|23.5|0|1.2|180||chicken-breasts,chickens|0.4|0|0|0.15
Hähnchenbrust, gebraten|155|30|0|3.6|150|||1|0|0|0.2
Putenbrust, roh|105|24|0|1|180||turkeys|0.3|0|0|0.13
Rinderhack, roh|215|19|0|15.5|150||ground-beef|6.5|0|0|0.18
Gemischtes Hack, roh|250|18|0|20|150||ground-meats|8|0|0|0.18
Rindersteak, roh|130|22|0|4.5|200||beef,steaks|1.9|0|0|0.14
Schweineschnitzel, roh|106|22|0|2|150||pork|0.7|0|0|0.14
Paniertes Schnitzel, gebraten|230|18|14|11.5|200||breaded-products|1.5|1.1|1|1.18
Kochschinken|110|20|1|3|30||cooked-hams,hams|1.1|0.9|0|2.1
Putenbrust-Aufschnitt|105|21|1.5|1.5|30|||0.5|0.9|0|2.18
Salami|370|21|1|31|25||salamis,sausages|11|0.5|0|3.74
Leberwurst|310|15|2|27|25||liver-sausages|11|0.8|0.5|1.9
Bratwurst|290|13|1|26|120|||9.6|0.7|0|1.8
Wiener Würstchen|280|13|1|25|100||frankfurter-sausages|10|0.5|0|2
Lachs, roh|200|20|0|13.5|150||salmons,smoked-salmons|2.5|0|0|0.12
Thunfisch im eigenen Saft|110|25|0|1|130||tunas,canned-tunas|0.3|0|0|0.9
Fischstäbchen|200|13|18|8|150||fish-fingers|1|1|0.9|0.83
Seelachs, Kabeljau|80|18|0|0.8|150||white-fishes,fishes|0.1|0|0|0.2
Garnelen|90|19|0.5|1.3|120||shrimps|0.3|0|0|1.2
Tofu|130|14|2|7.5|125||tofu|1.3|0.5|1.1|0.04
Linsen, gekocht|115|9|17|0.5|200||lentils|0.1|0.8|5|0.01
Kidneybohnen|105|7.5|15|0.6|120||red-beans,beans|0.1|0.9|6.4|0.5
Kichererbsen|130|7.5|18|2.5|120||chickpeas|0.3|0.5|6|0.4
Hummus|270|7|12|21|50||hummus|2.3|1|4.8|1.2
Mandeln|610|24|6|53|25||almonds|4.1|4.5|12|0.01
Nüsse gemischt|620|20|13|54|25||nuts,mixed-nuts|7|4.5|7|0.02
Erdnüsse|600|26|12|49|25||peanuts|7.5|4.5|8|0.7
Erdnussbutter|620|26|13|51|20||peanut-butters|9.3|8.4|6.8|0.77
Nuss-Nougat-Creme|540|6|57|31|20||hazelnut-spreads,chocolate-spreads,sweet-spreads|7|49|3.7|0.1
Marmelade|250|0.4|60|0.1|20||jams|0.1|55|1.3|0.02
Honig|325|0.4|81|0|15||honeys|0|80|0|0.01
Zucker|400|0|100|0|5||sugars|0|100|0|0
Vollmilchschokolade|540|7|57|31|25||milk-chocolates,chocolates|20|49|2.1|0.23
Zartbitterschokolade|560|8|42|37|25||dark-chocolates|18|40|7|0.02
Schokoriegel|480|5|62|23|50||candy-chocolate-bars,bars|10|50|1.5|0.45
Proteinriegel|370|33|32|12|50||protein-bars|7.3|3.4|4.9|0.53
Proteinpulver (Whey)|385|76|8|5.5|30||protein-powders,whey-proteins|2.8|5.1|0.1|0.59
Müsliriegel|420|7|64|14|25||cereal-bars|6.3|25|5.3|0.31
Gummibärchen|340|6.5|77|0.2|30||gummi-candies,candies|0.1|54|0.2|0.08
Kekse|480|6.5|65|21|30||biscuits|9.5|25|3.3|0.42
Kuchen|370|5|48|17|100||cakes|4.5|30|1.5|0.63
Chips|535|6|51|33|40||potato-crisps,crisps|2.7|2.1|4.1|1.4
Salzstangen|385|10|75|4|30||pretzels,salty-snacks|1|1.9|4|4.4
Reiswaffeln|385|8|81|2.8|10||puffed-rice-cakes|0.6|0.6|3.4|0.1
Popcorn|430|9|60|15|40||popcorn|1.6|30|8.5|0.1
Eis|205|3.5|24|10.5|75||ice-creams|6.5|22|0.5|0.1
Ketchup|105|1.2|24|0.1|20||ketchup|0.1|18|1.2|1.9
Mayonnaise|720|1|2|79|15||mayonnaises|6.1|1.9|0.1|0.9
Senf|90|6|5|4|10||mustards|0.5|2|3|3
Tomatensoße|50|1.5|7.5|1.4|150||tomato-sauces,pasta-sauces|0.2|5.5|1.5|0.9
Pesto|450|5|7|44|30||pestos|5.9|2.5|2|2.63
Salatdressing|250|1|9|23|30||salad-dressings|2|7|0.5|1.7
Tiefkühlpizza Salami|250|10.5|27|11|350||pizzas,frozen-pizzas|3.8|3|2|1.3
Lasagne|140|7.5|12|6.8|400||lasagne|2.6|2.5|1|0.77
Fertiggericht|130|6|14|5.3|400||prepared-meals,meals|2|2|1.5|0.9
Suppe|45|1.8|6|1.5|300||soups|0.5|1.8|0.8|0.8
Döner im Brot|215|12|21|9|400|||3|2.5|1.5|1.2
Burger|250|13|24|11.5|220||hamburgers|4.8|5|1.5|1.1
Currywurst|240|10|8|19|200|||7|6|0.5|1.9
Falafel|290|9|25|16|120||falafels|1.7|3|6|1.2
Sushi|150|5.5|26|2.3|250||sushi|0.4|4|1|0.9
Belegtes Brötchen|250|11|32|8.5|150||sandwiches|3.5|2.5|2|1.4
Cola|42|0|10.6|0|330|1|colas,sodas|0|10.6|0|0
Cola Zero|1|0|0|0|330|1|diet-sodas|0|0|0|0.02
Apfelsaft|46|0.1|11|0.1|200|1|apple-juices,fruit-juices|0|10.5|0.1|0
Orangensaft|44|0.7|9|0.2|200|1|orange-juices|0|8.8|0.3|0
Apfelschorle|25|0|6|0|300|1||0|5.8|0|0.01
Eistee|30|0|7.3|0|300|1|iced-teas|0|6|0|0.03
Energydrink|46|0|11|0|250|1|energy-drinks|0|11|0|0.1
Bier|43|0.5|3.1|0|500|1|beers|0|0|0|0
Alkoholfreies Bier|25|0.4|5.3|0|500|1|non-alcoholic-beers|0|2.5|0|0.01
Wein|80|0.1|2.5|0|200|1|wines|0|0.8|0|0
Kaffee, Tee, Wasser|1|0|0|0|250|1|coffees,teas,waters|0|0|0|0
Milchkaffee, Cappuccino|35|2|3|1.7|250|1||1.1|3|0|0.08
Kakao|85|3.5|11|3.3|250|1|chocolate-milks|2.1|10.5|0.5|0.13`.split('\n').map((l,i)=>{const[name,k,p,c,f,portion,ml,t,sat,sug,fib,salt]=l.split('|');return{name,k:+k,p:+p,c:+c,f:+f,sat:+sat,sug:+sug,fib:+fib,salt:+salt,portion:+portion,ml:!!ml,tags:t?t.split(','):[],from:'est',est:true}});

// Übliche Portionen in g oder ml (Richtwerte, essbarer Anteil). Name|Bezeichnung=Menge;...
const PORTIONS=Object.fromEntries(`Apfel|mittelgroß=150;klein=110;groß=200
Banane|mittelgroß=120;klein=90;groß=150
Orange|mittelgroß=150;groß=200
Weintrauben|Handvoll=80;Schale=150
Erdbeeren|Stück=15;Handvoll=80;Schale=200
Heidelbeeren|Handvoll=60;Schale=125
Birne|mittelgroß=150;groß=200
Mango|ganze Frucht=250;halbe Frucht=125
Ananas|Scheibe=80;Schale=150
Kiwi|Stück=75
Trockenobst|Handvoll=30
Avocado|halbe=75;ganze=150
Tomate|Stück=100;Cocktailtomate=15
Gurke|halbe=200;ganze=400;Scheibe=8
Paprika|Stück=150;halbe=75
Karotte|mittelgroß=80;groß=120
Brokkoli, gekocht|Portion=150
Zwiebel|Stück=80;klein=50
Champignons|Stück=20;Portion=120
Blattsalat|Beilagensalat=50;großer Salat=100
Spinat, gekocht|Portion=150
Gemüse gemischt|Portion=150;großer Teller=250
Mais aus der Dose|Esslöffel=20;kleine Dose=140
Kartoffeln, gekocht|mittelgroß=80;Portion=200
Süßkartoffel, gekocht|mittelgroß=200
Pommes|kleine Portion=100;Portion=150;große Portion=200
Kartoffelpüree|Portion=200;Esslöffel=40
Reis, roh|Portion=70;Tasse=180
Reis, gekocht|Portion=180;großer Teller=250;Esslöffel=20
Nudeln, roh|Portion=100;große Portion=125
Nudeln, gekocht|Portion=220;großer Teller=300
Couscous, gekocht|Portion=180;Esslöffel=20
Haferflocken|Esslöffel=10;Portion=50;große Portion=80
Müsli|Esslöffel=12;Portion=50
Knuspermüsli|Esslöffel=12;Portion=50
Cornflakes|Portion=30;Schale=50
Mischbrot|Scheibe=50
Vollkornbrot|Scheibe=50
Toastbrot|Scheibe=25
Brötchen|Stück=50;halbes=25
Croissant|Stück=60
Wrap, Tortilla|Stück=60
Mehl|Esslöffel=10
Milch 3,5 %|Glas=200;Tasse=150;Schuss=20
Milch 1,5 %|Glas=200;Tasse=150;Schuss=20
Haferdrink|Glas=200;Tasse=150;Schuss=20
Naturjoghurt 3,5 %|Becher=150;Esslöffel=20
Naturjoghurt 1,5 %|Becher=150;Esslöffel=20
Fruchtjoghurt|Becher=150
Griechischer Joghurt 10 %|Becher=150;Esslöffel=25
Skyr natur|Portion=150;Becher=450;Esslöffel=25
Magerquark|Portion=250;Becher=500;Esslöffel=30
Speisequark 20 %|Portion=250;Becher=500;Esslöffel=30
Hüttenkäse|Becher=200;Esslöffel=25
Frischkäse|Portion fürs Brot=20;Esslöffel=25
Gouda|Scheibe=25
Mozzarella|Kugel=125;halbe Kugel=63
Feta|halbe Packung=100;Packung=200
Parmesan|Esslöffel=8
Sahne 30 %|Esslöffel=15;Becher=200
Butter|Portion fürs Brot=10;Teelöffel=5;Esslöffel=12
Margarine|Portion fürs Brot=10;Teelöffel=5;Esslöffel=12
Pflanzenöl, Olivenöl|Esslöffel=10;Teelöffel=4
Pudding|Becher=150
Ei|Stück=55
Hähnchenbrust, roh|Filet=180
Hähnchenbrust, gebraten|Filet=140
Putenbrust, roh|Schnitzel=150
Rinderhack, roh|Portion=125;halbe Packung=250
Gemischtes Hack, roh|Portion=125;halbe Packung=250
Rindersteak, roh|Stück=200
Schweineschnitzel, roh|Stück=150
Paniertes Schnitzel, gebraten|Stück=180
Kochschinken|Scheibe=25
Putenbrust-Aufschnitt|Scheibe=15
Salami|Scheibe=8
Leberwurst|Portion fürs Brot=25
Bratwurst|Stück=120
Wiener Würstchen|Stück=50
Lachs, roh|Filet=125
Thunfisch im eigenen Saft|Dose=130;halbe Dose=65
Fischstäbchen|Stück=30
Seelachs, Kabeljau|Filet=150
Garnelen|Portion=100
Tofu|halber Block=100;Block=200
Linsen, gekocht|Portion=200;Esslöffel=25
Kidneybohnen|Esslöffel=25;Dose=250
Kichererbsen|Esslöffel=25;Dose=250
Hummus|Esslöffel=25
Mandeln|Handvoll=30;Stück=1.2
Nüsse gemischt|Handvoll=30
Erdnüsse|Handvoll=30
Erdnussbutter|Esslöffel=18;Teelöffel=8
Nuss-Nougat-Creme|Esslöffel=20;Teelöffel=10
Marmelade|Esslöffel=20;Teelöffel=10
Honig|Esslöffel=20;Teelöffel=8
Zucker|Teelöffel=5;Esslöffel=13;Würfel=3
Vollmilchschokolade|Stück=5;Riegel=17;Tafel=100
Zartbitterschokolade|Stück=5;Riegel=17;Tafel=100
Schokoriegel|Riegel=50
Proteinriegel|Riegel=50
Proteinpulver (Whey)|Messlöffel=30
Müsliriegel|Riegel=25
Gummibärchen|Stück=2;Handvoll=30
Kekse|Stück=12
Kuchen|Stück=100
Chips|Handvoll=20;Schale=50
Salzstangen|Handvoll=20
Reiswaffeln|Stück=8
Popcorn|Schale=30
Eis|Kugel=60
Ketchup|Esslöffel=17;Teelöffel=6
Mayonnaise|Esslöffel=15;Teelöffel=5
Senf|Teelöffel=5;Esslöffel=15
Tomatensoße|Portion=150;Esslöffel=20
Pesto|Esslöffel=20;Teelöffel=7
Salatdressing|Esslöffel=15;Portion=30
Tiefkühlpizza Salami|ganze Pizza=330;halbe Pizza=165
Lasagne|Portion=400
Fertiggericht|Packung=400
Suppe|Teller=300
Döner im Brot|Stück=350
Burger|Stück=220
Currywurst|Portion=200
Falafel|Stück=25
Sushi|Stück=30
Belegtes Brötchen|Stück=120;halbes=60
Cola|Glas=200;Dose=330;Flasche=500
Cola Zero|Glas=200;Dose=330;Flasche=500
Apfelsaft|Glas=200
Orangensaft|Glas=200
Apfelschorle|Glas=300;Flasche=500
Eistee|Glas=300;Flasche=500
Energydrink|Dose=250;große Dose=500
Bier|kleines Glas=330;großes Glas=500
Alkoholfreies Bier|kleines Glas=330;großes Glas=500
Wein|Glas=200;kleines Glas=100
Kaffee, Tee, Wasser|Tasse=150;Becher=250;Glas=200
Milchkaffee, Cappuccino|Tasse=180;Becher=300
Kakao|Tasse=200;Becher=250`.split('\n').map(l=>{const[n,p]=l.split('|');return[n,p.split(';').map(x=>{const[t,g]=x.split('=');return{t,g:+g}})]}));
