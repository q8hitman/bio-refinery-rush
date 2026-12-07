/* Bio-Refinery Tycoon — game data. Prices are realistic wholesale ballparks in KD (1 KD ≈ 3.25 USD). */
window.T = {};

/* Machine look types (drawn in code). col = body colour */
T.MACH = {
  wash:   {n:'Washer',        col:'#3b8fe0'},
  tank:   {n:'Hot tank',      col:'#b8c4d6'},
  filter: {n:'Filter press',  col:'#7ccf4a'},
  column: {n:'Glass column',  col:'#8fd8ff'},
  dryer:  {n:'Spray dryer',   col:'#e8e0c8'},
  mill:   {n:'Mill',          col:'#c08a4a'},
  pack:   {n:'Packer',        col:'#ff8c1a'},
  spin:   {n:'Centrifuge',    col:'#9aa6ff'},
  membrane:{n:'Membrane',     col:'#5fd0c0'},
  roast:  {n:'Roaster',       col:'#d0342f'},
  ferment:{n:'Fermenter',     col:'#ffd23f'},
  still:  {n:'Still',         col:'#d9a441'},
  dome:   {n:'Digester',      col:'#7a8a5a'},
  rack:   {n:'Grow room',     col:'#a07ad0'},
  bin:    {n:'Larvae bins',   col:'#5a4a3a'},
  gen:    {n:'Generator',     col:'#e8413b'},
  sieve:  {n:'Sieve',         col:'#c0c0c0'}
};

/* Looks for an item on the belt: k = shape, c = colour */
/* shapes: peel, pile, liquid, gel, powder, bag, jar, bottle, gas, block, chunk, bugs, shroom, bolt */
T.LINES = [
 {id:'pectin', n:'Pectin', ar:'بكتين', icon:'🍊', cost:15000, gate:20,
  waste:'Orange peels', wasteAr:'قشور برتقال', from:'Juice factories', fromAr:'مصانع العصير',
  out:'Pectin powder', outAr:'بودرة بكتين', unit:'100 kg', price:360,
  blurb:'The gelling agent in jam and yogurt. Citrus peel is 20–30% pectin.',
  steps:[
   {m:'wash',   s:'Wash & chop',       ar:'غسيل وتقطيع', look:{k:'peel',c:'#ff9a1a'}, f:'Peels are washed to remove sugars and dirt, then chopped so acid can reach inside.'},
   {m:'tank',   s:'Acid extraction',   ar:'استخلاص بالحمض', look:{k:'liquid',c:'#ffb347'}, f:'Hot acid, about 80 °C and pH 2: insoluble protopectin turns into soluble pectin.'},
   {m:'filter', s:'Filter',            ar:'ترشيح', look:{k:'liquid',c:'#ffd27a'}, f:'The peel solids are pressed out. A clear pectin liquid passes through.'},
   {m:'column', s:'Alcohol precipitation', ar:'ترسيب بالكحول', look:{k:'gel',c:'#fff2c0'}, f:'Add ethanol: pectin is not soluble in alcohol, so it comes out as a white gel.'},
   {m:'dryer',  s:'Dry & mill',        ar:'تجفيف وطحن', look:{k:'powder',c:'#fff6dc'}, f:'The gel is dried and milled into a fine powder.'},
   {m:'pack',   s:'Pack',              ar:'تعبئة', look:{k:'bag',c:'#ff8c1a'}, f:'Packed in 25 kg bags for food factories.'}
  ]},
 {id:'coffee', n:'Date-seed coffee', ar:'قهوة نوى التمر', icon:'☕', cost:9000, gate:10,
  waste:'Date pits', wasteAr:'نوى التمر', from:'Date packing plants', fromAr:'مصانع تعبئة التمور',
  out:'Date-seed coffee', outAr:'قهوة نوى', unit:'100 kg', price:550,
  blurb:'Caffeine-free “coffee” from roasted date pits. Kuwait throws away tonnes of pits.',
  steps:[
   {m:'wash',  s:'Wash & dry pits', ar:'غسيل وتجفيف', look:{k:'pile',c:'#7a4a2a'}, f:'Pits are washed from leftover flesh and sun-dried.'},
   {m:'roast', s:'Roast 200 °C',    ar:'تحميص', look:{k:'pile',c:'#3a2216'}, f:'Roasting creates the Maillard flavour and aroma, just like coffee beans.'},
   {m:'mill',  s:'Grind',           ar:'طحن', look:{k:'powder',c:'#4a2c1a'}, f:'Ground to a fine powder.'},
   {m:'pack',  s:'Pack',            ar:'تعبئة', look:{k:'bag',c:'#6a3a1a'}, f:'Packed and sold as a caffeine-free coffee alternative.'}
  ]},
 {id:'mush', n:'Oyster mushrooms', ar:'فطر محاري', icon:'🍄', cost:6000, gate:5,
  waste:'Spent coffee grounds', wasteAr:'تفل القهوة', from:'Cafés', fromAr:'الكافيهات',
  out:'Fresh mushrooms', outAr:'فطر طازج', unit:'50 kg', price:150,
  blurb:'Coffee grounds are already pasteurized by brewing: a perfect bed for Pleurotus.',
  steps:[
   {m:'tank',  s:'Pasteurize',          ar:'بسترة', look:{k:'pile',c:'#3a2a1e'}, f:'Heat kills competing moulds so the mushroom wins.'},
   {m:'ferment', s:'Add spawn',         ar:'زراعة البذور', look:{k:'block',c:'#5a4030'}, f:'Mushroom spawn (Pleurotus ostreatus) is mixed into the grounds.'},
   {m:'rack',  s:'Incubate',            ar:'تحضين', look:{k:'block',c:'#e8e0d0'}, f:'White mycelium grows through the block in the dark.'},
   {m:'rack',  s:'Fruit & harvest',     ar:'إثمار وحصاد', look:{k:'shroom',c:'#d8cbb0'}, f:'With light, fresh air and humidity, the mushrooms fruit.'},
   {m:'pack',  s:'Pack',                ar:'تعبئة', look:{k:'shroom',c:'#e8dcc0'}, f:'Packed fresh. The used block becomes compost.'}
  ]},
 {id:'bsf', n:'Insect protein', ar:'بروتين الحشرات', icon:'🐛', cost:8000, gate:25,
  waste:'Food scraps', wasteAr:'بقايا أكل', from:'Restaurants & hotels', fromAr:'المطاعم والفنادق',
  out:'Larvae meal', outAr:'علف يرقات', unit:'200 kg', price:130,
  blurb:'Black soldier fly larvae eat food waste and turn it into 40% protein feed.',
  steps:[
   {m:'mill',  s:'Shred & mix',   ar:'فرم وخلط', look:{k:'pile',c:'#a0703a'}, f:'Scraps are shredded so the larvae can eat them.'},
   {m:'bin',   s:'Larvae feed',   ar:'تغذية اليرقات', look:{k:'bugs',c:'#e8d8a0'}, f:'Hermetia illucens larvae eat for about two weeks and grow 5000×.'},
   {m:'sieve', s:'Separate',      ar:'فصل', look:{k:'bugs',c:'#d8c070'}, f:'Larvae are sieved out. What is left (frass) is a fertilizer.'},
   {m:'dryer', s:'Dry & press',   ar:'تجفيف وعصر', look:{k:'powder',c:'#b89050'}, f:'Dried and pressed: oil out, protein meal stays.'},
   {m:'pack',  s:'Bag',           ar:'تعبئة', look:{k:'bag',c:'#7a8a3a'}, f:'Sold as fish and poultry feed instead of imported fishmeal.'}
  ]},
 {id:'whey', n:'Whey protein', ar:'واي بروتين', icon:'🥛', cost:22000, gate:15,
  waste:'Cheese whey', wasteAr:'شرش الجبن', from:'Dairy plants', fromAr:'مصانع الألبان',
  out:'Whey protein (WPC80)', outAr:'واي بروتين', unit:'100 kg', price:480,
  blurb:'Whey used to be dumped. Now it is the gym’s favourite powder.',
  steps:[
   {m:'spin',     s:'Clarify',          ar:'تصفية', look:{k:'liquid',c:'#f4f0c0'}, f:'A centrifuge removes fat and cheese fines.'},
   {m:'tank',     s:'Pasteurize',       ar:'بسترة', look:{k:'liquid',c:'#f8f4d0'}, f:'Heated briefly to kill microbes.'},
   {m:'membrane', s:'Ultrafiltration',  ar:'ترشيح فائق', look:{k:'liquid',c:'#fffbe0'}, f:'A membrane keeps the big protein molecules; lactose and water pass through.'},
   {m:'dryer',    s:'Spray dry',        ar:'تجفيف رذاذي', look:{k:'powder',c:'#fffdf0'}, f:'Sprayed into hot air: droplets dry into powder in seconds.'},
   {m:'pack',     s:'Pack',             ar:'تعبئة', look:{k:'jar',c:'#3b8fe0'}, f:'Packed as WPC80: 80% protein.'}
  ]},
 {id:'chito', n:'Chitosan', ar:'كيتوزان', icon:'🦐', cost:28000, gate:15,
  waste:'Shrimp shells', wasteAr:'قشر الربيان', from:'Fish market', fromAr:'سوق السمك',
  out:'Chitosan', outAr:'كيتوزان', unit:'20 kg', price:420,
  blurb:'From shells to medical dressings, water treatment and cosmetics.',
  steps:[
   {m:'mill',   s:'Wash & grind',      ar:'غسيل وطحن', look:{k:'peel',c:'#ff8a6a'}, f:'Shells are washed and ground.'},
   {m:'tank',   s:'Demineralize (HCl)', ar:'إزالة المعادن', look:{k:'chunk',c:'#f0b0a0'}, f:'Dilute HCl dissolves the calcium carbonate.'},
   {m:'tank',   s:'Deproteinize (NaOH)', ar:'إزالة البروتين', look:{k:'chunk',c:'#f0e0d0'}, f:'Dilute NaOH removes proteins. What is left is chitin.'},
   {m:'ferment',s:'Deacetylate',       ar:'نزع الأسيتيل', look:{k:'chunk',c:'#fff4e8'}, f:'Hot concentrated NaOH removes acetyl groups: chitin becomes chitosan.'},
   {m:'dryer',  s:'Wash & dry',        ar:'غسيل وتجفيف', look:{k:'powder',c:'#fffaf0'}, f:'Washed to neutral and dried into flakes.'},
   {m:'pack',   s:'Pack',              ar:'تعبئة', look:{k:'jar',c:'#e85a8a'}, f:'Sold to pharma, cosmetics and water treatment.'}
  ]},
 {id:'ethanol', n:'Bioethanol', ar:'إيثانول حيوي', icon:'🍞', cost:18000, gate:10,
  waste:'Stale bread', wasteAr:'خبز بايت', from:'Bakeries', fromAr:'المخابز',
  out:'Ethanol 96%', outAr:'إيثانول', unit:'300 L', price:300,
  blurb:'Bread is 50% starch. Enzymes + yeast turn it into alcohol for sanitizer.',
  steps:[
   {m:'mill',    s:'Mill & mash',             ar:'طحن وهرس', look:{k:'pile',c:'#d8a860'}, f:'Bread is milled and mixed with water into a mash.'},
   {m:'tank',    s:'Liquefy (α-amylase)',     ar:'تسييل بالإنزيم', look:{k:'liquid',c:'#e8c880'}, f:'α-amylase at about 90 °C cuts starch into short chains.'},
   {m:'tank',    s:'Saccharify',              ar:'تحويل لسكر', look:{k:'liquid',c:'#f0d890'}, f:'Glucoamylase turns the chains into glucose.'},
   {m:'ferment', s:'Ferment (yeast)',         ar:'تخمير', look:{k:'liquid',c:'#f0e0a0'}, f:'Saccharomyces cerevisiae turns glucose into ethanol and CO₂.'},
   {m:'still',   s:'Distill',                 ar:'تقطير', look:{k:'bottle',c:'#e0f4ff'}, f:'Ethanol boils at 78 °C, so it is boiled off and condensed.'},
   {m:'pack',    s:'Fill drums',              ar:'تعبئة', look:{k:'bottle',c:'#bfe6ff'}, f:'Sold for sanitizer, labs and fuel blending.'}
  ]},
 {id:'biogas', n:'Biogas power', ar:'كهرباء من الغاز الحيوي', icon:'⚡', cost:12000, gate:30,
  waste:'Leftovers & grease', wasteAr:'بقايا مطبوخة ودهون', from:'Hotels & wedding halls', fromAr:'الفنادق والصالات',
  out:'Power + fertilizer', outAr:'كهرباء وسماد', unit:'1 MWh', price:170,
  blurb:'No oxygen, many microbes: leftovers become methane, then electricity.',
  steps:[
   {m:'mill',  s:'Shred & de-pack',        ar:'فرم وفصل البلاستيك', look:{k:'pile',c:'#b07a3a'}, f:'Plastic is removed and food is shredded to a slurry.'},
   {m:'tank',  s:'Hydrolysis',             ar:'تحلل مائي', look:{k:'liquid',c:'#9a7a4a'}, f:'Bacteria break big molecules into sugars, amino acids and fatty acids.'},
   {m:'dome',  s:'Anaerobic digestion',    ar:'هضم لاهوائي', look:{k:'gas',c:'#c0e8a0'}, f:'Methanogenic archaea make biogas: about 60% methane.'},
   {m:'filter',s:'Clean the gas',          ar:'تنقية الغاز', look:{k:'gas',c:'#a0f0c0'}, f:'H₂S and water are scrubbed out so the engine survives.'},
   {m:'gen',   s:'Generator',              ar:'مولد', look:{k:'bolt',c:'#ffe040'}, f:'Methane burns in an engine: electricity + heat. The digestate is fertilizer.'}
  ]}
];

/* Buyers. pic = emoji fallback; buys = {lineId: price multiplier} */
T.BUYERS = [
 {id:'kdd',   n:'KDD', ar:'كي دي دي', pic:'🥛', bg:'#3b8fe0', where:'Dairy & juice', buys:{pectin:1.05, whey:0.95}, line:'We need pectin for the yogurt. And the jam. And the other jam.'},
 {id:'mills', n:'Kuwait Flour Mills', ar:'المطاحن', pic:'🌾', bg:'#d9a441', where:'Bakeries', buys:{pectin:1.1, coffee:0.9, ethanol:0.95}, line:'Pectin for the cake fillings, please. We send you our stale bread, you send us money. Fair.'},
 {id:'coop',  n:'Co-op', ar:'الجمعية', pic:'🛒', bg:'#7ccf4a', where:'Supermarket', buys:{coffee:1.15, mush:1.1, whey:1.05}, line:'If it fits on a shelf next to the dates, we buy it.'},
 {id:'fish',  n:'Fish farm', ar:'مزرعة أسماك', pic:'🐟', bg:'#2a9ab0', where:'Kabd', buys:{bsf:1.2}, line:'Our hamour is tired of imported fishmeal.'},
 {id:'gym',   n:'Supplement shop', ar:'محل مكملات', pic:'💪', bg:'#e8413b', where:'Salmiya', buys:{whey:1.25}, line:'Protein? Bro. Yes. How many kilos. All of them.'},
 {id:'cafe',  n:'Specialty café', ar:'كوفي مختص', pic:'☕', bg:'#6a3a1a', where:'Shuwaikh', buys:{coffee:1.3, mush:0.9}, line:'We’ll call it “Date Pit Cold Brew” and charge 3 KD a cup.'},
 {id:'rest',  n:'Machboos restaurant', ar:'مطعم مجبوس', pic:'🍛', bg:'#c0601a', where:'Mubarakiya', buys:{mush:1.25}, line:'Mushrooms in machboos? Don’t tell my grandma.'},
 {id:'pharma',n:'Pharma lab', ar:'مختبر أدوية', pic:'🧪', bg:'#a07ad0', where:'Shuwaikh industrial', buys:{chito:1.2, ethanol:1.1}, line:'Chitosan for wound dressings. Must be clean. Very clean.'},
 {id:'water', n:'Water treatment', ar:'محطة معالجة مياه', pic:'💧', bg:'#5fd0c0', where:'Sulaibiya', buys:{chito:1.0}, line:'Chitosan makes the dirt clump and sink. Science.'},
 {id:'clinic',n:'Hospital supplies', ar:'مستلزمات طبية', pic:'🧴', bg:'#e85a8a', where:'Jabriya', buys:{ethanol:1.25}, line:'Sanitizer. Lots. We remember 2020.'},
 {id:'farm',  n:'Wafra farms', ar:'مزارع الوفرة', pic:'🚜', bg:'#5a8a3a', where:'Wafra', buys:{biogas:1.0, bsf:0.9}, line:'Fertilizer for the tomatoes. And power for the cooling room.'},
 {id:'grid',  n:'Industrial grid', ar:'شبكة صناعية', pic:'🔌', bg:'#e8a020', where:'Shuaiba', buys:{biogas:1.15}, line:'We take all the electricity you make. Steady buyer.'}
];

/* Mascot: KHALAS the date. Lines are short and a little rude, never mean. */
T.TALK = {
 hi: ['Ahlan! I’m KHALAS, the most expensive date in this game.\nYou have <b>20,000 KD</b>. Let’s turn trash into money before you spend it on shawarma.',
      'هلا! أنا خلاص، أغلى تمرة باللعبة.\nمعاك ٢٠ ألف. خلنا نحول الزبالة فلوس قبل لا تصرفها شاورما.'],
 plot: ['Tap the empty plot. Yes, that one. The one I’m pointing at with my whole arm.',
        'اضغط على الأرض الفاضية. إي هذي، اللي أأشر عليها بإيدي كلها.'],
 pick: ['Pick <b>PECTIN</b>. Orange peels in, jam powder out. The peels you throw away? Gold.',
        'اختار البكتين. قشر البرتقال اللي ترميه؟ طلع ذهب.'],
 line: ['This is your production line. Peels enter on the left, powder leaves at the end.\nLike university: you go in fresh, you come out dried and milled.',
        'هذا خط الإنتاج. القشور تدش من اليسار وتطلع بودرة.\nمثل الجامعة بالضبط: تدش فريش وتطلع مجفف ومطحون.'],
 tap:  ['<b>Tap machines</b> to make them work faster. Like texting the group-project guy at 3 AM.',
        'دق على المكاين عشان تشتغل أسرع. مثل لما تزن على زميلك بالقروب الساعة ٣ الفجر.'],
 neck: ['See the pile-up before that machine? That’s a <b>bottleneck</b>. Fifth Ring Road, but in your factory. Upgrade it.',
        'شايف الزحمة؟ هذا bottleneck. الدائري الخامس بس داخل مصنعك. طوّرها.'],
 sell: ['Warehouse is filling up. Money in a warehouse is just a fancy pile. <b>SELL!</b>',
        'المخزن تعبى. الفلوس بالمخزن ما تأكّل عيش. بيع!'],
 haggle:['Try <b>HAGGLE</b>. Worst case they say no. Wouldn’t be your first rejection.',
         'جرب تفاوض. أسوأ شي يقولون لا… مو أول مرة تنرفض.'],
 second:['You can afford a second factory. Two weeks ago you didn’t know what pectin was. Look at you now.',
         'قبل أسبوعين ما كنت تعرف شنو بكتين، والحين بتفتح مصنع ثاني.'],
 idle: ['Hello? The peels won’t process themselves. Well, they will. Slowly. Like the registration website.',
        'هلو؟ القشور ما راح تشتغل بروحها… قصدي بتشتغل، بس بطيئة مثل موقع التسجيل.'],
 ten:  ['10 seconds! Sell everything! This is not a drill, this is a final exam.',
        '١٠ ثواني! بيع كل شي! هذا مو تمرين، هذا فاينل.'],
 rich: ['Not bad. Still not richer than me, but not bad.', 'مو شين. بس للحين مو أغلى مني.'],
 poor: ['Interesting strategy: having no money. Bold.', 'استراتيجية حلوة: إنك تفلّس. جريء.'],
 hagOk:['They said yes. Who taught you that? Oh right. Me.', 'وافقوا! منو علمك؟ آه صح، أنا.'],
 hagNo:['They said no. Don’t cry, you’ll wet the product.', 'رفضوا. لا تصيح، بتخرب البضاعة.'],
 upg:  ['Upgraded. It’s faster now. Unlike your Wi-Fi in the library.', 'تطورت. صارت أسرع… مو مثل واي فاي المكتبة.'],
 broke:['Not enough KD. Have you tried being rich?', 'ما يكفي. جربت تصير غني؟'],
 full: ['Warehouse full! The line is stopping. Sell, habibi, sell.', 'المخزن فل! الخط بيوقف. بيع حبيبي بيع.']
};

/* Infinite-mode random events */
T.EVENTS = [
 {t:'Ghabga season', ar:'موسم الغبقات', d:'Hotels send double leftovers. Biogas and insect lines get extra gate fees.', fx:{gate:{biogas:2, bsf:2}}},
 {t:'Date harvest', ar:'موسم التمر', d:'Date pits everywhere. Coffee buyers pay +20%.', fx:{price:{coffee:1.2}}},
 {t:'Zubaidi season', ar:'موسم الزبيدي', d:'Fish farms are hungry: larvae meal +30%.', fx:{price:{bsf:1.3}}},
 {t:'Gym January', ar:'يناير الجيم', d:'Everyone joined a gym. Whey +30%.', fx:{price:{whey:1.3}}},
 {t:'Flu season', ar:'موسم الإنفلونزا', d:'Sanitizer demand up: ethanol +25%.', fx:{price:{ethanol:1.25}}},
 {t:'Ramadan', ar:'رمضان', d:'Jams and desserts everywhere: pectin +20%.', fx:{price:{pectin:1.2}}}
];

T.TIPS = [
 'About a third of all food produced is lost or wasted. (FAO)',
 'Citrus peel is 20–30% pectin on a dry basis.',
 'Black soldier fly larvae can cut food waste mass by about 50–80%.',
 'Whey is about 85–90% of the milk used to make cheese.',
 'Shrimp shells are roughly 20–30% chitin.',
 'Biogas is mostly methane (about 50–70%) and CO₂.',
 'Bread is one of the most wasted foods in households.'
];
