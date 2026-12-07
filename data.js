// BIO-REFINERY RUSH — content: palette, sprites, items, merchants, events, upgrades, missions.
// Sprites are hand-placed pixel grids; one character per pixel, '.' = transparent.
window.BR = window.BR || {};
BR.PAL = {
  k:'#1a1020', w:'#f4f2ee', l:'#fff3d6', o:'#ff8c1a', O:'#c25508', y:'#ffd23f', Y:'#b88a12',
  g:'#7ccf4a', G:'#2f7a2a', b:'#a0612f', B:'#5a3418', r:'#e8413b', R:'#8f1f2a', p:'#ff9eb0',
  P:'#d4607a', c:'#7fe0ff', C:'#2f6fd0', s:'#b4b4c4', S:'#5d5d72', t:'#f0c896', T:'#c08a5a',
  m:'#a05ad8', M:'#5e2a8a', n:'#2b2b3a', h:'#3a2618', e:'#e9e2d0', u:'#3b8fe0', d:'#1f1f2a',
  q:'#ffe9a8', z:'#4a4a5a', x:'#ffffff', j:'#2a9a8a'
};

// ---------- Player & merchant bodies (16 x 22) ----------
const BODY = [
 "....kwwccwwk....",
 "...kwwwccwwwk...",
 "..kwwwwccwwwwk..",
 "..kwkwwccwwkwk..",
 "..ktkwwccwwktk..",
 "...kkwwwwwwkk..."
];
const LEGS_PANTS = ["....kCCkkCCk....","....kCCkkCCk....","....kkk..kkk....","...knnk..knnk...","...kkkk..kkkk..."];
const LEGS_SKIRT = ["....kCCCCCCk....","...kCCCCCCCCk...","...kkkkkkkkkk...","...knnk..knnk...","...kkkk..kkkk..."];
const LEGS_ROBE  = ["....kwwwwwwk....","....kwwwwwwk....","....kwwwwwwk....","...knnkkkknnk...","...kkkk..kkkk..."];
BR.CHARS = {
  boy:{name:'Player 1',ar:'لاعب ١',rows:[
   "................",
   ".....kkkkkk.....",
   "...kkhhhhhhkk...",
   "..khhhhhhhhhhk..",
   "..khhhhhhhhhhk..",
   ".khtttttttttthk.",
   ".ktttkttttktttk.",
   ".ktttkttttktttk.",
   ".kttttttttttttk.",
   "..kttttTTttttk..",
   "...kkttttttkk...",
   ...BODY.slice(0,0),
   "....kwwccwwk....", ...BODY.slice(1), ...LEGS_PANTS]},
  ghutra:{name:'Player 2',ar:'لاعب ٢',rows:[
   "................",
   ".....kkkkkk.....",
   "...kkwwwwwwkk...",
   "..kwwwwwwwwwwk..",
   "..knnnnnnnnnnk..",
   ".kwttttttttttwk.",
   ".kwttkttttkttwk.",
   ".kwttkttttkttwk.",
   ".kwttttttttttwk.",
   ".kwkttTTttttkwk.",
   ".kwwkttttttkwwk.",
   ".kwwkwwccwwkwwk.", ...BODY.slice(1), ...LEGS_ROBE]},
  hijab:{name:'Player 3',ar:'لاعب ٣',rows:[
   "................",
   ".....kkkkkk.....",
   "...kkmmmmmmkk...",
   "..kmmmmmmmmmmk..",
   ".kmmmmmmmmmmmmk.",
   ".kmmttttttttmmk.",
   ".kmtkttttttktmk.",
   ".kmtkttttttktmk.",
   ".kmttttttttttmk.",
   ".kmmttTTttttmmk.",
   ".kmmmttttttmmmk.",
   "..kmmmwccwmmmk..", ...BODY.slice(1), ...LEGS_SKIRT]},
  girl:{name:'Player 4',ar:'لاعب ٤',rows:[
   "................",
   ".....kkkkkk.....",
   "...kkhhhhhhkk...",
   "..khhhhhhhhhhk..",
   ".khhhhhhhhhhhhk.",
   ".khhtttttttthhk.",
   ".khtkttttttkthk.",
   ".khtkttttttkthk.",
   ".khtttttttttthk.",
   ".khhttTTtttthhk.",
   ".khhhtttttthhhk.",
   ".khhkwwccwwkhhk.",
   ".khkwwwccwwwkhk.", ...BODY.slice(2), ...LEGS_SKIRT]}
};
// lab-coat recolours unlocked by rank
BR.COATS = [
  {id:'white', name:'Lab coat', rank:0, map:{}},
  {id:'teal',  name:'Biotech teal', rank:2, map:{w:'j'}},
  {id:'black', name:'"Say my name" black', rank:4, map:{w:'d',c:'s'}},
  {id:'gold',  name:'PhD gold', rank:6, map:{w:'y',c:'O'}}
];
// accessories stamped over a body for merchants
BR.ACC = {
  glasses:["","","","","","","..kkkkk..kkkkk..","..kcckkkkkcck..."],
  shades:["","","","","","","..kkkkkkkkkkkk..","...kkkk..kkkk..."],
  hat:["..kkkkkkkkkkkk..","..knnnnnnnnnnk..",".kkkkkkkkkkkkkk.","" ],
  chef:["....kkkkkkk.....","..kkwwwwwwwkk...","..kwwwwwwwwwk...","..kkkkkkkkkkk..."],
  cap:["","....kkkkkkk.....","...kCCCCCCCk....","..kCCCCCCCCkkkk."],
  beard:["","","","","","","","","","..kkhhhhhhkk....","...khhhhhhk....."],
  goatee:["","","","","","","","","","......khhk......","......kkkk......"],
  bald:["","....kkkkkkk.....","...ktttttttk....","..ktttttttttk..."]
};

// ---------- Waste items (12 x 12) ----------
// m: machine  E extract · F ferment · G grow · D digest · X contaminant
const S = {
 orange:["....kkkk....","..kkooooOk..",".kooOkkoook.",".koOk..kook.","koOk....kok.","kook....kOk.","kook...kOOk.",".kook.kOOk..",".kooooooOk..","..kkkkkkk...","............"],
 lemon:["....kkkk....","..kkyyyyYk..",".kyyYkkyyyk.",".kyYk..kyyk.","kyYk....kyk.","kyyk....kYk.","kyyk...kYYk.",".kyyk.kYYk..",".kyyyyyyYk..","..kkkkkkk...","............"],
 shrimp:[".....kkkk...","...kkppppk..","..kpppPppk..",".kppPppkk...",".kpPpk......","kppPk...kk..","kpppk..kpk..",".kpppkkppk..","..kpppppk.k.","...kkkkk.kpk","..........k."],
 fish:["............","..........k.","k........kwk",".k.k.k.k.kwk","kwwwwwwwwwwk",".k.k.k.k.kwk","k........kwk","..........k.","............"],
 datepit:["............","..kkk...kkk.",".kbbbk.kbbbk","kbBbbbkbBbbk","kbBbbbkbBbbk","kbBbbbkbBbbk",".kbbbk.kbbbk","..kkk...kkk.","....kkk.....","...kbbbk....","...kbBbk....","....kkk....."],
 egg:["............","...k...k....","..kwk.kwk...",".kwwkkwwwk..",".kwwwwwwwk..","kwwlwwwwwwk.","kwlwwwwwwlk.","kwwwwwwwwwk.",".kwwwwwwwk..","..kkkkkkk...","............"],
 pomegranate:["....k.k.k...","....kRkRk...","...kkrrrkk..","..krrrrrrrk.",".krrprrrrrRk",".krrrrrrrrRk",".krrrrrrrRRk",".kRrrrrrRRRk","..kRRRRRRRk.","...kkkkkkk..","............"],
 tomato:["............",".kkk....kkk.","krrrk..krrRk","krrRk..kRrrk",".krrrkkrrrk.","..krRrrRrk..","...krrrrk...","..krk..krk..",".krrk..krRk.",".kkk....kkk.","............"],
 grape:["............","....kGk.....","...kmkmk....","..kmmkMmk...",".kmMmkmMmk..",".kmmkMmkmk..","..kMmkmmk...","...kmkMk....","....kmk.....",".....k......"],
 onion:["............",".....kk.....","....kTbk....","...kTbbTk...","..kTbTbTbk..",".kbTbTbTbTk.",".kTbTbTbTbk.",".kbTbTbTbTk.","..kkbTbTkk..","....kkkk....","............"],
 bread:["............","...kkkkkk...","..kbbbbbbk..",".kbtttttttk.","kbtgttttGtbk","kbtttGttttbk","kbtttttgttbk","kbbbbbbbbbbk",".kkkkkkkkkk.","............"],
 whey:["....kkkk....","....kssk....","...kkkkkk...","..kwwwwwwk..","..kwqqqqwk..","..kqqqqqqk..","..kqWHEYqk..".replace('WHEY','qqqq'),"..kqqqqqqk..","..kqqqqqqk..","..kkkkkkkk..","............"],
 potato:["............","..kkk..kkk..",".kbTbk.kTbbk","kbTk.kkbkTbk","kTk..kTbk.kk","kbk.kTbk....",".kkkbTk..kk.","...kbk..kbTk","...kk..kbTbk",".......kkkk.","............"],
 rice:["............","...kkkkkk...","..kwwwwwwk..",".kwwlwwlwwk.",".kwlwwwwlwk.","kkkkkkkkkkkk","kCCCCCCCCCCk",".kCuCCCCuCk.","..kCCCCCCk..","...kkkkkk...","............"],
 dates:["............","...kkk.kkk..","..kBbbkkbBbk",".kBbbBkkBbbk",".kBbbBkkBbBk",".kBbBBkkBbBk",".kBBBBkkBBBk","..kBBk..kBk.","...kk....k..","............"],
 juice:["............","....kkkkkk..","...kssssssk.","...koooooOk.","...koyooOOk.","...kooooOOk.","...kooooOOk.","...koooOOOk.","...kkkkkkkk.","............"],
 coffee:["............","...kkkkkkk..","..kwwwwwwwk.","..kBBhBBhBk.","..kwBhBBhwk.","...kwwwwwk..","...kwbbbwk..","...kwwwwwk..","....kkkkk...","............"],
 grain:["............","....kkkk....","...kbYYbk...","..kYYyYYYk..",".kYyYYYyYYk.",".kYYYyYYYYk.",".kbYYYYyYbk.",".kbbYYYYbbk.","..kkbbbbkk..","....kkkk....","............"],
 veg:["...k.k.k....","..kgkgkgk...","...kGgGk....","....kGk.....","....kok.....","...kooOk....","...koOOk....","....kOk.....","....kok.....",".....k......"],
 apple:["......k.....",".....kGk....","....kkkk....","...krrrrk...","...kRlllk...","....kllk....","....kllk....","...kRlllk...","...krrrrk...","....kkkk....","............"],
 machboos:["............","....kkkk....","..kkyyyykk..",".kyyyybbyyk.","kyyybBBbyyyk","kyyyyBbyyyyk","kkkkkkkkkkkk","kwwwwwwwwwwk",".kwsswwsswk.","..kkkkkkkk..","............"],
 burger:["............","...kkkkkk...","..kbybbybbk.",".kbbbbbbbbk.",".kgggggggGk.",".kBBBBBBBBk.",".kyyyyyyyyk.",".kbbbbbbbbk.","..kkkkkkkk..","............"],
 grease:["............","..kkkkkkkk..",".kssssssssk.",".kSyyyyyySk.",".ksyyYyyysk.",".ksyyyyYysk.",".ksssssssk..",".kSSSSSSSk..","..kkkkkkk...","............"],
 shawarma:["............",".......kkk..","......ktwtk.","....kktwwk..","...ktbtwk...","..ktgbrk....",".ktbtgk.....",".kttbk......","..kkk.......","............"],
 bag:["............","...k....k...","..k.k..k.k..","..k.k..k.k..",".kssssssssk.",".kswwwwwwsk.",".kswwwwwwsk.",".kswwwwwwsk.",".ksssssssk..","..kkkkkkk...","............"],
 battery:["....kkk.....","...kkkkk....","..kSSSSSk...","..kggxggk...","..kgxxxgk...","..kggxggk...","..knnnnnk...","..knnnnnk...","..knnnnnk...","..kkkkkkk...","............"],
 can:["............","...kkkkk....","..kssssSk...","..krrrrRk...","..krwwrRk...","..krrrrRk...","..krwrrRk...","..krrrrRk...","..kssssSk...","...kkkkk....","............"],
 fork:["............","....k.k.k...","....kskskk..","....kssssk..",".....kssk...","......ksk...","......ksk...","......ksk...","......ksk...","......kk....","............"]
};
BR.SPR = S;

// value = base points; p = product name shown when sorted
BR.ITEMS = [
 {id:'orange',  n:'Orange peel',      ar:'قشر برتقال',   m:'E', v:12, p:'PECTIN',        f:'Citrus peel is about half the fruit. Hot acid pulls out pectin, the gel in jam.'},
 {id:'lemon',   n:'Lemon peel',       ar:'قشر ليمون',    m:'E', v:12, p:'LIMONENE',      f:'Steam distillation gives limonene, a citrus oil used in cleaners and perfumes.'},
 {id:'shrimp',  n:'Shrimp shells',    ar:'قشر ربيان',    m:'E', v:16, p:'CHITOSAN',      f:'Shells hold chitin; remove acetyl groups and you get chitosan, an edible coating.'},
 {id:'fish',    n:'Fish skin & bones',ar:'جلد وعظم سمك', m:'E', v:16, p:'COLLAGEN',      f:'Fish collagen and gelatin are a halal alternative to pork gelatin.'},
 {id:'datepit', n:'Date pits',        ar:'نوى تمر',      m:'E', v:14, p:'FIBRE + OIL',   f:'Date pits are about a tenth of the fruit: fibre, oil, even caffeine-free "coffee".'},
 {id:'egg',     n:'Eggshells',        ar:'قشر بيض',      m:'E', v:10, p:'CALCIUM',       f:'Eggshells are about 95% calcium carbonate, used in supplements and fortified food.'},
 {id:'pomegranate',n:'Pomegranate peel',ar:'قشر رمان',   m:'E', v:14, p:'POLYPHENOLS',   f:'Pomegranate peel is packed with antioxidant polyphenols such as ellagic acid.'},
 {id:'tomato',  n:'Tomato skins',     ar:'قشر طماط',     m:'E', v:12, p:'LYCOPENE',      f:'Tomato skins from paste factories are a rich source of the red antioxidant lycopene.'},
 {id:'grape',   n:'Grape pomace',     ar:'تفل عنب',      m:'E', v:14, p:'RESVERATROL',   f:'Leftover skins and seeds from juicing hold resveratrol and other polyphenols.'},
 {id:'onion',   n:'Onion skins',      ar:'قشر بصل',      m:'E', v:10, p:'QUERCETIN',     f:'Dry onion skins are one of the richest sources of the flavonoid quercetin.'},
 {id:'bread',   n:'Stale bread',      ar:'خبز بايت',     m:'F', v:12, p:'BIOETHANOL',    f:'Bread is starch: enzymes make sugar, yeast makes ethanol. Some brewers make beer from it.'},
 {id:'whey',    n:'Cheese whey',      ar:'شرش جبن',      m:'F', v:14, p:'LACTIC ACID',   f:'Lactobacillus turns whey lactose into lactic acid, the building block of PLA plastic.'},
 {id:'potato',  n:'Potato peels',     ar:'قشر بطاط',     m:'F', v:10, p:'BIOETHANOL',    f:'Potato peel starch can be hydrolysed and fermented into bioethanol.'},
 {id:'rice',    n:'Leftover rice',    ar:'عيش باقي',     m:'F', v:12, p:'PHA PLASTIC',   f:'Bacteria fed on starchy waste store PHA, a plastic that biodegrades even in the sea.'},
 {id:'dates',   n:'Overripe dates',   ar:'تمر خربان',    m:'F', v:14, p:'CITRIC ACID',   f:'Aspergillus niger ferments date sugars into citric acid, the sour in soft drinks.'},
 {id:'juice',   n:'Juice pulp',       ar:'تفل عصير',     m:'F', v:10, p:'ENZYMES',       f:'Fungi grown on fruit pulp by solid-state fermentation make pectinases and cellulases.'},
 {id:'coffee',  n:'Coffee grounds',   ar:'بقايا قهوة',   m:'G', v:12, p:'MUSHROOMS',     f:'Used coffee grounds are a great bed for growing oyster mushrooms.'},
 {id:'grain',   n:'Brewers’ grain',ar:'حبوب مستهلكة',m:'G', v:12, p:'PROTEIN FLOUR', f:'Spent grain is high in protein and fibre: it is dried and milled into flour.'},
 {id:'veg',     n:'Veg scraps',       ar:'بقايا خضار',   m:'G', v:10, p:'INSECT PROTEIN',f:'Black soldier fly larvae eat veg scraps and become protein for fish and poultry feed.'},
 {id:'apple',   n:'Apple cores',      ar:'قلب تفاح',     m:'G', v:10, p:'INSECT PROTEIN',f:'Fruit scraps feed insect larvae; their droppings (frass) become fertiliser.'},
 {id:'machboos',n:'Machboos leftovers',ar:'بقايا مجبوس', m:'D', v:12, p:'BIOGAS',        f:'Mixed cooked leftovers go to anaerobic digestion: methane for energy plus fertiliser.'},
 {id:'burger',  n:'Half a burger',    ar:'نص برقر',      m:'D', v:10, p:'BIOGAS',        f:'Meat and mixed meals are risky as feed, so the digester takes them.'},
 {id:'grease',  n:'Fat & grease',     ar:'دهون وزيوت',   m:'D', v:14, p:'BIOGAS',        f:'Fats are very energy-dense, so they boost biogas output in a digester.'},
 {id:'shawarma',n:'Shawarma scraps',  ar:'بقايا شاورما', m:'D', v:12, p:'BIOGAS',        f:'Late-night shawarma leftovers? Microbes without oxygen turn them into methane.'},
 {id:'bag',     n:'Plastic bag',      ar:'كيس بلاستيك',  m:'X', v:10, p:'', f:'Plastic in food waste ruins the batch. Separation at source matters.'},
 {id:'battery', n:'Battery',          ar:'بطارية',       m:'X', v:15, p:'', f:'Batteries leak heavy metals: never in food or compost bins.'},
 {id:'can',     n:'Soda can',         ar:'علبة ماي غازي', m:'X', v:10, p:'', f:'Aluminium is recyclable, just not in a bioreactor.'},
 {id:'fork',    n:'Plastic fork',     ar:'شوكة بلاستيك', m:'X', v:10, p:'', f:'Single-use cutlery is the classic contaminant in canteen food waste.'}
];
BR.MACH = {
  E:{n:'EXTRACT', ar:'استخلاص', col:'#7ccf4a', dark:'#2f7a2a', prod:'BIOACTIVES', tip:'peels, shells, skins, pits'},
  F:{n:'FERMENT', ar:'تخمير',   col:'#ffd23f', dark:'#b88a12', prod:'BIOCHEM',    tip:'starch & sugar'},
  G:{n:'GROW',    ar:'زراعة',   col:'#ff9eb0', dark:'#d4607a', prod:'PROTEIN',    tip:'coffee, grain, raw scraps'},
  D:{n:'DIGEST',  ar:'هضم',     col:'#7fe0ff', dark:'#2f6fd0', prod:'BIOGAS',     tip:'cooked & greasy leftovers'}
};
BR.MORDER = ['E','F','G','D'];

// ---------- Merchants (negotiation) ----------
// price = KD per unit, tol = hidden max multiplier, pat = patience hearts
BR.MERCHANTS = [
 {id:'coop', name:'Bu Fahad', title:'Co-op manager · جمعية كيفان', base:'ghutra', acc:['glasses'], want:'E', price:0.9, tol:1.45, pat:4,
  intro:'* هلا والله. سمعت عندك بكتين؟ نبيه للمربى. أعطيك {p} للكيلو.',
  ok:'* ...زين زين. بس لا تقول لأحد.', fail:'* يا ريّال هذا بكتين مو ذهب!', leave:'* بو فهد طلع. شكله بيشتري من جمعية الروضة.',
  deal:'* تم. وتعال الأسبوع الياي، عندنا عروض.',
  acts:[{l:'Ask about the co-op dividends',ar:'تسأله عن أرباح الجمعية',fx:'pat',line:'* (عيونه لمعت) هالسنة الأرباح ممتازة! ...زين، خذ راحتك.'},
        {l:'Mention the queue at the cashier',ar:'تذكّره بزحمة الكاشير',fx:'tol',line:'* لا تذكّرني... زين بزيدك شوي، بس خلّصنا.'}]},
 {id:'heisen', name:'Mr. Bu Salem', title:'Chemistry teacher (retired)', base:'boy', acc:['bald','hat','glasses','goatee'], want:'F', price:1.2, tol:1.6, pat:3,
  intro:'* Purity: 99.1%? ...I need your lactic acid. {p} a kilo.',
  ok:'* Fine. You are not in the lab business. You are in the empire business.', fail:'* I am the one who sets the price.', leave:'* He left. "Say my name," he whispered. You did not.',
  deal:'* Pleasure doing chemistry with you.',
  acts:[{l:'Say his name',ar:'قل اسمه',fx:'price',line:'* "...Bu Salem." — "You’re right." (price up)'},
        {l:'Talk about yeast purity',ar:'تتكلم عن نقاوة الخميرة',fx:'tol',line:'* Finally, someone who respects the science.'}]},
 {id:'chef', name:'Chef Ramzi', title:'Steakhouse, Kuwait City', base:'boy', acc:['chef','beard'], want:'G', price:1.0, tol:1.5, pat:3,
  intro:'* Mushrooms grown on COFFEE?! ...Bring them here. {p} a kilo.',
  ok:'* Finally, some good produce.', fail:'* This price is RAW! Get out of my kitchen!', leave:'* The chef stormed off shouting about risotto.',
  deal:'* Beautiful. Stunning. Sustainable.',
  acts:[{l:'Let him taste one',ar:'خلّه يذوق وحدة',fx:'price',line:'* ...that’s actually beautiful. Okay, okay.'},
        {l:'Call it "upcycled gourmet"',ar:'تسمّيها "أبسايكلد قورميه"',fx:'tol',line:'* Upcycled... gourmet. I can put that on the menu.'}]},
 {id:'fish', name:'Bu Zbaidi', title:'Fish farm, Kabd', base:'boy', acc:['cap','beard'], want:'G', price:0.8, tol:1.5, pat:5,
  intro:'* يرقات للعلف؟ الزبيدي غالي هالسنة، أبي علف رخيص. {p} للكيلو.',
  ok:'* ...أوكي، بس عشانك.', fail:'* هالسعر ولا سعر الزبيدي بالسوق؟!', leave:'* بو زبيدي راح يصيد بروحه.',
  deal:'* يلا مشينا. السمك بيدعيلك.',
  acts:[{l:'Promise fat, happy fish',ar:'توعده بسمك سمين',fx:'tol',line:'* سمك سمين يعني بيع أكثر... حلو.'},
        {l:'Compare to imported feed',ar:'تقارن بالعلف المستورد',fx:'price',line:'* صج المستورد غالي... زين.'}]},
 {id:'fashion', name:'Noona', title:'Influencer · 1.2M followers', base:'hijab', acc:['shades'], want:'E', price:1.4, tol:1.7, pat:3,
  intro:'* هاي حبايبي! أبي كولاجين لمنتجاتي الجديدة. {p} وأسوي لك منشن.',
  ok:'* أوكي بس صوّرني وأنا أشتري.', fail:'* أنا أعطيك شهرة وأنت تبي فلوس؟', leave:'* نونا سوت لك بلوك. 1.2M ناقص واحد.',
  deal:'* تم! كود الخصم مالك: BIO480 💅',
  acts:[{l:'Ask for a discount code',ar:'تطلب كود خصم',fx:'pat',line:'* هههه كود BIO480 ... أوكي عجبني أسلوبك.'},
        {l:'Say "it’s organic"',ar:'تقول "أورقانك"',fx:'price',line:'* أورقانك؟؟ خلاص أبيه كله!'}]},
 {id:'diwan', name:'Bu Hamad', title:'Diwaniya owner, Khaitan', base:'ghutra', acc:['beard'], want:'D', price:0.7, tol:1.5, pat:4,
  intro:'* الدوانية تبي غاز للشاي ٢٤ ساعة. أعطيك {p} للمتر.',
  ok:'* زين، بس الشاي يكون جاهز قبل المباراة.', fail:'* هذا غاز ولا عطر؟!', leave:'* بو حمد رجع يسولف بالدوانية عنك.',
  deal:'* حياك بالدوانية أي وقت.',
  acts:[{l:'Praise the diwaniya tea',ar:'تمدح شاي الدوانية',fx:'pat',line:'* (يبتسم) والله شاينا ما له مثيل.'},
        {l:'Mention the electricity bill',ar:'تذكر فاتورة الكهربا',fx:'tol',line:'* لا تذكرني بالفاتورة... أوكي أزيدك.'}]},
 {id:'prof', name:'Dr. Khaled', title:'KU, Faculty of Science', base:'boy', acc:['glasses','beard'], want:'F', price:0.9, tol:1.4, pat:4,
  intro:'* For my research grant I need bio-chemicals. {p} a kilo. Attendance counts.',
  ok:'* Fine. You get a bonus mark.', fail:'* This is not on the syllabus.', leave:'* Dr. Khaled left. Your attendance was marked absent.',
  deal:'* Excellent. See you at 8 AM.',
  acts:[{l:'Offer co-authorship',ar:'تعرض اسمه على البحث',fx:'price',line:'* First author? ...I am listening.'},
        {l:'Ask about the midterm',ar:'تسأل عن الميدترم',fx:'pat',line:'* (sighs) It’s on Moodle. Fine, take your time.'}]}
];

// ---------- Infinite-mode events ----------
BR.EVENTS = [
 {id:'ghabga', n:'GHABGA NIGHT', ar:'غبقة رمضان', sub:'Feast leftovers everywhere. Digest = x2 points', bias:{D:3}, bonus:{D:2}},
 {id:'dates',  n:'DATE SEASON', ar:'موسم التمر', sub:'Date pits & dates incoming', items:['datepit','dates'], bonus:{all:1.3}},
 {id:'shrimp', n:'SHRIMP SEASON', ar:'موسم الربيان', sub:'Shells! Extract = x2 points', items:['shrimp','fish'], bonus:{E:2}},
 {id:'lecture',n:'8 AM LECTURE', ar:'محاضرة ٨ الصبح', sub:'You can barely keep your eyes open...', drowsy:true},
 {id:'moodle', n:'MOODLE IS DOWN', ar:'المودل طاح', sub:'Machine labels are gone. Trust your memory.', hide:true},
 {id:'finals', n:'FINALS ARE COMING', ar:'الفاينل قرّب', sub:'Speed +30%, points x1.5', speed:1.3, bonus:{all:1.5}},
 {id:'canteen',n:'CANTEEN RUSH', ar:'زحمة الكافتيريا', sub:'Plastic forks everywhere. Eject them!', items:['fork','bag','burger','shawarma']}
];

// ---------- Upgrades (bought with KD) ----------
BR.UPGRADES = [
 {id:'E', n:'Pectinase', d:'EXTRACT points +50%', c:4},
 {id:'F', n:'Super Yeast', d:'FERMENT points +50%', c:4},
 {id:'G', n:'Mycelium Net', d:'GROW points +50%', c:4},
 {id:'D', n:'Methanogens', d:'DIGEST points +50%', c:4},
 {id:'slow', n:'Slow Drip', d:'Waste falls 12% slower', c:5},
 {id:'shield', n:'Compost Shield', d:'Forgives your next mistake', c:3},
 {id:'clean', n:'Landfill Cleanup', d:'Empty 2 landfill slots', c:3},
 {id:'cap', n:'Bigger Landfill', d:'+1 landfill slot', c:6},
 {id:'keep', n:'Combo Keeper', d:'First mistake each wave keeps your combo', c:5},
 {id:'gold', n:'Gold Rush', d:'Golden waste appears 2x more', c:5},
 {id:'fever', n:'Fever Catalyst', d:'FEVER lasts 4s longer', c:4},
 {id:'sales', n:'Sales Course', d:'Merchants: +1 patience, +10% price', c:5},
 {id:'bot', n:'Sorting Bot', d:'Every 12th item sorts itself', c:7}
];

// ---------- Student ranks (meta progression) ----------
BR.RANKS = ['Freshman','Sophomore','Junior','Senior','Graduate','Master’s','PhD','Professor','Dean'];
BR.RANK_XP = [0,100,250,450,700,1000,1400,1900,2500];

// ---------- Mission templates ----------
BR.MISSIONS = [
 {t:'sortM', m:'E', n:[15,30,50], d:'Sort {n} EXTRACT items in one run'},
 {t:'sortM', m:'F', n:[15,30,50], d:'Sort {n} FERMENT items in one run'},
 {t:'sortM', m:'G', n:[12,25,40], d:'Sort {n} GROW items in one run'},
 {t:'sortM', m:'D', n:[12,25,40], d:'Sort {n} DIGEST items in one run'},
 {t:'combo', n:[10,20,35], d:'Reach a {n} combo'},
 {t:'eject', n:[5,10,20], d:'Eject {n} contaminants in one run'},
 {t:'wave',  n:[3,6,10], d:'Reach wave {n} in Infinite'},
 {t:'deal',  n:[10,25,50], d:'Earn {n} KD in a single deal'},
 {t:'fever', n:[2,4,6], d:'Trigger FEVER {n} times in one run'}
];

// Loading-screen tips
BR.TIPS = [
 'The cake is a lie. The compost is not.',
 'Prevention beats valorization. Valorization beats landfill.',
 'Gotta sort ’em all — open the BioDex.',
 'Contaminants? Tap them to eject.',
 'Golden waste is worth 5x. Don’t miss it.',
 'Merchants have patience. Don’t test it too much.',
 '8 AM lecture energy: tap faster.'
];

BR.GAMES = [
 {n:'BSC Ducks', ar:'بطات BSC', d:'Deduction game: use each duck’s power and find the impostor duck.', img:'covers/bsc-ducks.jpg', url:'https://q8hitman.github.io/duck-bluff/', tag:'Play'},
 {n:'BSC World', ar:'عالم BSC', d:'Roblox: 100-stage science parkour, cell train and a real lab.', img:'covers/bsc-world.jpg', url:'https://www.roblox.com/games/123090674328198/BSC-World', tag:'Roblox'},
 {n:'Bio', ar:'بايو', d:'Two-team science quiz: biology, science and Kuwait. By Ahmed Al-Kubaih, categories by Abdulla.', img:'covers/bio-quiz.jpg', url:'https://ahmed921x-art.github.io/jam3a-game/', tag:'Play'},
 {n:'Duck Party', ar:'حفلة البط', d:'Club party games, everyone on their own phone.', img:'covers/duck-party.jpg', url:'', tag:'Coming soon · in progress'},
 {n:'What The Beast?!', ar:'شنو هالوحش؟!', d:'BioLab: a short visual novel. Build a hybrid creature, live the story.', img:'covers/biolab.jpg', url:'', tag:'Coming soon'}
];

// ---------- single player character (original, minimal Undertale-like style) ----------
BR.PAL.i = '#6b3418'; BR.PAL.I = '#94502a'; BR.PAL.a = '#f2b43a'; BR.PAL.v = '#c9a8ff'; BR.PAL.V = '#3a1a5a';
BR.HERO = [
 "................",
 "....kkkkkkkk....",
 "...kiiIIiiiik...",
 "..kiiIiiiiiiik..",
 ".kiiiiiiiiiiiik.",
 ".kiiaaiiiiaaiik.",
 ".kiaaaaaaaaaaik.",
 ".kiakkaaaakkaik.",
 ".kiaaaaaaaaaaik.",
 ".kiaaaakkaaaaik.",
 ".kiiaaaaaaaaiik.",
 "..kiikaaaakiik..",
 "...kmmmmmmmmk...",
 "..kmmmmmmmmmmk..",
 "..kmvvvvvvvvmk..",
 "..kmmmmmmmmmmk..",
 "..kmvvvvvvvvmk..",
 "..aMmmmmmmmmMa..",
 "...kVVVVVVVVk...",
 "...kVVVk.kVVVk..",
 "...kVVk...kVVk..",
 "..kkkkk...kkkkk."
];
for (const k in BR.CHARS) BR.CHARS[k].rows = BR.HERO;
