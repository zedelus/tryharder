// Übliche Durchschnittswerte pro 100 g/ml: Name|kcal|Protein|Kohlenhydrate|Fett|Portion|ml|Open-Food-Facts-Kategorien
const FOODS=`Apfel|54|0.3|12|0.2|150||apples
Banane|93|1.1|21|0.3|120||bananas
Orange|47|0.9|9|0.2|150||oranges
Weintrauben|70|0.7|16|0.3|150||grapes
Erdbeeren|33|0.8|5.5|0.4|150||strawberries
Heidelbeeren|45|0.7|8|0.6|100||blueberries
Birne|56|0.5|12.5|0.3|150||pears
Mango|62|0.6|13|0.4|150||mangoes
Ananas|57|0.5|12.5|0.2|150||pineapples
Kiwi|58|1|10.5|0.6|75||kiwis
Trockenobst|280|2.5|63|0.6|30||dried-fruits
Avocado|165|2|2|16|100||avocados
Tomate|18|1|2.6|0.2|100||tomatoes
Gurke|13|0.6|1.8|0.2|150||cucumbers
Paprika|32|1.1|5.5|0.3|150||bell-peppers
Karotte|38|0.9|7|0.2|100||carrots
Brokkoli, gekocht|32|3|3|0.3|200||broccoli
Zwiebel|32|1.2|5.5|0.2|80||onions
Champignons|21|2.9|0.6|0.3|100||mushrooms
Blattsalat|14|1.2|1.3|0.2|80||salads
Spinat, gekocht|24|2.8|1|0.5|150||spinachs
Gemüse gemischt|40|2|6|0.4|200||vegetables,frozen-vegetables
Mais aus der Dose|85|2.8|15|1.3|80||canned-corn
Kartoffeln, gekocht|73|1.9|15.5|0.1|250||potatoes
Süßkartoffel, gekocht|84|1.5|18.5|0.1|250||sweet-potatoes
Pommes|280|3.6|36|13|150||french-fries
Kartoffelpüree|95|2|14|3.3|200||mashed-potatoes
Reis, roh|350|7.5|78|0.9|80||rices
Reis, gekocht|130|2.7|28|0.3|200||
Nudeln, roh|355|12.5|71|1.6|100||pastas
Nudeln, gekocht|150|5.5|30|0.9|250||
Couscous, gekocht|125|4.2|25|0.4|200||
Haferflocken|370|13.5|59|7|60||oat-flakes,rolled-oats
Müsli|370|10|60|8|60||mueslis
Knuspermüsli|440|9|62|16|60||crunchy-mueslis,granolas
Cornflakes|378|7|84|0.9|40||corn-flakes,breakfast-cereals
Mischbrot|225|6.5|44|1.1|50||breads
Vollkornbrot|210|7|38|1.5|50||wholemeal-breads,rye-breads
Toastbrot|260|8|47|3.5|25||toasts,sliced-breads
Brötchen|270|8.5|54|1.5|60||bread-rolls,buns
Croissant|410|8|44|22|60||croissants
Wrap, Tortilla|310|8|51|7.5|60||wraps,tortillas
Mehl|345|10|72|1|100||flours
Milch 3,5 %|65|3.4|4.8|3.5|200|1|whole-milks,milks
Milch 1,5 %|47|3.4|4.9|1.5|200|1|semi-skimmed-milks
Haferdrink|45|0.8|7|1.5|200|1|oat-based-drinks,plant-based-milk-alternatives
Naturjoghurt 3,5 %|65|3.8|4.5|3.5|150||plain-yogurts,yogurts
Naturjoghurt 1,5 %|48|4|5|1.5|150||
Fruchtjoghurt|95|3.3|14|2.7|150||fruit-yogurts
Griechischer Joghurt 10 %|125|4|4|10|150||greek-style-yogurts
Skyr natur|63|11|4|0.2|150||skyrs
Magerquark|67|12|4|0.2|250||quarks,fromages-blancs
Speisequark 20 %|100|11|3.5|4.5|250||
Hüttenkäse|98|12.5|2.8|4.3|200||cottage-cheeses
Frischkäse|250|5.5|4|24|30||cream-cheeses
Gouda|360|25|0.1|29|30||cheeses,hard-cheeses,goudas
Mozzarella|250|18.5|1|19|125||mozzarella
Feta|270|16.5|1|22.5|50||feta
Parmesan|395|33|0.1|29|20||parmigiano-reggiano
Sahne 30 %|290|2.4|3.3|30|30|1|creams
Butter|740|0.7|0.7|82|10||butters
Margarine|630|0.2|0.5|70|10||margarines
Pflanzenöl, Olivenöl|884|0|0|100|10||vegetable-oils,olive-oils
Pudding|115|3|17|3.5|150||desserts,dairy-desserts
Ei|140|12.5|0.7|10|60||eggs
Hähnchenbrust, roh|106|23.5|0|1.2|180||chicken-breasts,chickens
Hähnchenbrust, gebraten|155|30|0|3.6|150||
Putenbrust, roh|105|24|0|1|180||turkeys
Rinderhack, roh|215|19|0|15.5|150||ground-beef
Gemischtes Hack, roh|250|18|0|20|150||ground-meats
Rindersteak, roh|130|22|0|4.5|200||beef,steaks
Schweineschnitzel, roh|106|22|0|2|150||pork
Paniertes Schnitzel, gebraten|230|18|14|11.5|200||breaded-products
Kochschinken|110|20|1|3|30||cooked-hams,hams
Putenbrust-Aufschnitt|105|21|1.5|1.5|30||
Salami|370|21|1|31|25||salamis,sausages
Leberwurst|310|15|2|27|25||liver-sausages
Bratwurst|290|13|1|26|120||
Wiener Würstchen|280|13|1|25|100||frankfurter-sausages
Lachs, roh|200|20|0|13.5|150||salmons,smoked-salmons
Thunfisch im eigenen Saft|110|25|0|1|130||tunas,canned-tunas
Fischstäbchen|200|13|18|8|150||fish-fingers
Seelachs, Kabeljau|80|18|0|0.8|150||white-fishes,fishes
Garnelen|90|19|0.5|1.3|120||shrimps
Tofu|130|14|2|7.5|125||tofu
Linsen, gekocht|115|9|17|0.5|200||lentils
Kidneybohnen|105|7.5|15|0.6|120||red-beans,beans
Kichererbsen|130|7.5|18|2.5|120||chickpeas
Hummus|270|7|12|21|50||hummus
Mandeln|610|24|6|53|25||almonds
Nüsse gemischt|620|20|13|54|25||nuts,mixed-nuts
Erdnüsse|600|26|12|49|25||peanuts
Erdnussbutter|620|26|13|51|20||peanut-butters
Nuss-Nougat-Creme|540|6|57|31|20||hazelnut-spreads,chocolate-spreads,sweet-spreads
Marmelade|250|0.4|60|0.1|20||jams
Honig|325|0.4|81|0|15||honeys
Zucker|400|0|100|0|5||sugars
Vollmilchschokolade|540|7|57|31|25||milk-chocolates,chocolates
Zartbitterschokolade|560|8|42|37|25||dark-chocolates
Schokoriegel|480|5|62|23|50||candy-chocolate-bars,bars
Proteinriegel|370|33|32|12|50||protein-bars
Proteinpulver (Whey)|385|76|8|5.5|30||protein-powders,whey-proteins
Müsliriegel|420|7|64|14|25||cereal-bars
Gummibärchen|340|6.5|77|0.2|30||gummi-candies,candies
Kekse|480|6.5|65|21|30||biscuits
Kuchen|370|5|48|17|100||cakes
Chips|535|6|51|33|40||potato-crisps,crisps
Salzstangen|385|10|75|4|30||pretzels,salty-snacks
Reiswaffeln|385|8|81|2.8|10||puffed-rice-cakes
Popcorn|430|9|60|15|40||popcorn
Eis|205|3.5|24|10.5|75||ice-creams
Ketchup|105|1.2|24|0.1|20||ketchup
Mayonnaise|720|1|2|79|15||mayonnaises
Senf|90|6|5|4|10||mustards
Tomatensoße|50|1.5|7.5|1.4|150||tomato-sauces,pasta-sauces
Pesto|450|5|7|44|30||pestos
Salatdressing|250|1|9|23|30||salad-dressings
Tiefkühlpizza Salami|250|10.5|27|11|350||pizzas,frozen-pizzas
Lasagne|140|7.5|12|6.8|400||lasagne
Fertiggericht|130|6|14|5.3|400||prepared-meals,meals
Suppe|45|1.8|6|1.5|300||soups
Döner im Brot|215|12|21|9|400||
Burger|250|13|24|11.5|220||hamburgers
Currywurst|240|10|8|19|200||
Falafel|290|9|25|16|120||falafels
Sushi|150|5.5|26|2.3|250||sushi
Belegtes Brötchen|250|11|32|8.5|150||sandwiches
Cola|42|0|10.6|0|330|1|colas,sodas
Cola Zero|1|0|0|0|330|1|diet-sodas
Apfelsaft|46|0.1|11|0.1|200|1|apple-juices,fruit-juices
Orangensaft|44|0.7|9|0.2|200|1|orange-juices
Apfelschorle|25|0|6|0|300|1|
Eistee|30|0|7.3|0|300|1|iced-teas
Energydrink|46|0|11|0|250|1|energy-drinks
Bier|43|0.5|3.1|0|500|1|beers
Alkoholfreies Bier|25|0.4|5.3|0|500|1|non-alcoholic-beers
Wein|80|0.1|2.5|0|200|1|wines
Kaffee, Tee, Wasser|1|0|0|0|250|1|coffees,teas,waters
Milchkaffee, Cappuccino|35|2|3|1.7|250|1|
Kakao|85|3.5|11|3.3|250|1|chocolate-milks`.split('\n').map((l,i)=>{const[name,k,p,c,f,portion,ml,t]=l.split('|');return{name,k:+k,p:+p,c:+c,f:+f,portion:+portion,ml:!!ml,tags:t?t.split(','):[],from:'est',est:true}});
