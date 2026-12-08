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

/* Arabic explanation of every step (same order as steps). Short, clear, one idea each. */
T.FA = {
 pectin:['نغسل القشور من السكر والوصاخة ونقطعها صغار عشان الحمض يوصل لداخلها.',
         'حمض حار (حوالي ٨٠° و pH 2) يحوّل البروتوبكتين اللي ما يذوب إلى بكتين يذوب بالماي.',
         'نعصر ونفصل بقايا القشور. يطلع سائل صافي فيه البكتين.',
         'نضيف كحول: البكتين ما يذوب بالكحول، فيترسب ويطلع جل أبيض.',
         'ننشّف الجل ونطحنه لين يصير بودرة ناعمة.',
         'نعبيه بأكياس ٢٥ كيلو ويروح لمصانع الأكل.'],
 coffee:['نغسل النوى من بقايا التمر وننشفه بالشمس.',
         'نحمّصه على ٢٠٠°: تفاعل ميلارد يطلع الريحة والطعم مثل حبوب القهوة.',
         'نطحنه بودرة ناعمة.',
         'نعبيه ونبيعه "قهوة" بدون كافيين.'],
 mush:  ['نسخّن التفل عشان نقتل الفطريات المنافسة، فيفوز الفطر حقنا.',
         'نخلط بذور الفطر المحاري (Pleurotus) مع التفل.',
         'بالظلام، خيوط بيضاء (مايسيليوم) تنتشر بالبلوك كله.',
         'مع ضوء وهوا ورطوبة يطلع الفطر ونحصده.',
         'نعبيه طازج. والبلوك المستعمل يصير سماد.'],
 bsf:   ['نفرم بقايا الأكل ونخلطها عشان اليرقات تقدر تاكلها.',
         'يرقات ذبابة الجندي الأسود تاكل أسبوعين وتكبر ٥٠٠٠ مرة!',
         'ننخل اليرقات ونفصلها. اللي يتبقى (فراس) سماد.',
         'ننشفها ونعصرها: الزيت يطلع والبروتين يتبقى.',
         'نبيعه علف للسمك والدواجن بدل مسحوق السمك المستورد.'],
 whey:  ['جهاز طرد مركزي يشيل الدهون وبقايا الجبن.',
         'نسخنه شوي عشان نقتل الميكروبات (بسترة).',
         'غشاء يمسك جزيئات البروتين الكبيرة، واللاكتوز والماي يعدّون.',
         'نرشه بهوا حار: القطرات تنشف وتصير بودرة بثواني.',
         'نعبيه WPC80 يعني ٨٠٪ بروتين.'],
 chito: ['نغسل القشور ونطحنها.',
         'حمض HCl مخفف يذوّب كربونات الكالسيوم (إزالة المعادن).',
         'قاعدة NaOH مخففة تشيل البروتين. اللي يتبقى اسمه كيتين.',
         'NaOH مركّز وحار يشيل مجموعات الأسيتيل: الكيتين يصير كيتوزان.',
         'نغسله لين يصير متعادل وننشفه رقايق.',
         'يروح للأدوية والتجميل ومعالجة المياه.'],
 ethanol:['نطحن الخبز ونخلطه بالماي لين يصير عجينة سائلة.',
         'إنزيم ألفا أميليز على ٩٠° يقطّع النشا لسلاسل قصيرة.',
         'إنزيم جلوكوأميليز يحول السلاسل إلى جلوكوز.',
         'الخميرة Saccharomyces تحول الجلوكوز إلى إيثانول و CO₂.',
         'الإيثانول يغلي على ٧٨° فنبخره ونكثفه (تقطير).',
         'نعبيه براميل: معقمات ومختبرات ووقود.'],
 biogas:['نشيل البلاستيك ونفرم الأكل لين يصير سائل ثقيل.',
         'البكتيريا تكسّر الجزيئات الكبيرة لسكريات وأحماض أمينية وأحماض دهنية.',
         'بدون أكسجين، الأركيا تطلع غاز حيوي: ٦٠٪ تقريباً ميثان.',
         'ننظف الغاز من H₂S والماي عشان المكينة ما تخترب.',
         'الميثان يحترق بمحرك: كهرباء وحرارة. والباقي سماد.']
};

/* Buyers. pic = emoji fallback; buys = {lineId: price multiplier}; need = how many batches they want before they are "full" */
T.BUYERS = [
 {id:'kdd',   n:'KDD', ar:'كي دي دي', pic:'🥛', bg:'#3b8fe0', where:'Dairy & juice', whereAr:'ألبان وعصائر', need:6, buys:{pectin:1.05, whey:0.95},
  line:'We need pectin for the yogurt. And the jam. And the other jam.', lineAr:'نبي بكتين للروب والمربى… والمربى الثاني… والثالث.'},
 {id:'mills', n:'Kuwait Flour Mills', ar:'المطاحن', pic:'🌾', bg:'#d9a441', where:'Bakeries', whereAr:'مخابز', need:5, buys:{pectin:1.1, coffee:0.9, ethanol:0.95},
  line:'You take our stale bread and pay us back? Better deal than a hot samoon.', lineAr:'تاخذون خبزنا البايت وتردون لنا فلوس؟ صفقة أحلى من صمونة حارة.'},
 {id:'coop',  n:'Co-op', ar:'الجمعية', pic:'🛒', bg:'#7ccf4a', where:'Supermarket', whereAr:'سوبرماركت', need:8, buys:{coffee:1.15, mush:1.1, whey:1.05},
  line:'If it fits on the shelf next to the dates, we buy it. The shareholders want their dividends.', lineAr:'إذا يتحط على الرف جنب التمر نشتريه. المساهمين يبون أرباحهم آخر السنة.'},
 {id:'fish',  n:'Fish farm', ar:'مزرعة أسماك', pic:'🐟', bg:'#2a9ab0', where:'Kabd', whereAr:'كبد', need:6, buys:{bsf:1.2},
  line:'Our hamour is tired of imported fishmeal.', lineAr:'الهامور ملّ من العلف المستورد. يبي شي محلي.'},
 {id:'gym',   n:'Supplement shop', ar:'محل مكملات', pic:'💪', bg:'#e8413b', where:'Salmiya', whereAr:'السالمية', need:4, buys:{whey:1.25},
  line:'Protein? Bro. How many kilos? All of them.', lineAr:'بروتين؟ برو. كم كيلو؟ كلهم.'},
 {id:'cafe',  n:'Specialty café', ar:'كوفي مختص', pic:'☕', bg:'#6a3a1a', where:'Shuwaikh', whereAr:'الشويخ', need:4, buys:{coffee:1.3, mush:0.9},
  line:'We’ll call it “Date Pit Cold Brew” and charge 3 KD. Don’t ask.', lineAr:'بنسميه "كولد برو نوى" ونبيعه بثلاث دنانير. لا تسأل.'},
 {id:'rest',  n:'Machboos restaurant', ar:'مطعم مجبوس', pic:'🍛', bg:'#c0601a', where:'Mubarakiya', whereAr:'المباركية', need:4, buys:{mush:1.25},
  line:'Mushrooms in machboos? Don’t tell my mom.', lineAr:'فطر بالمجبوس؟ لا تقول لأمي.'},
 {id:'pharma',n:'Pharma lab', ar:'مختبر أدوية', pic:'🧪', bg:'#a07ad0', where:'Shuwaikh industrial', whereAr:'الشويخ الصناعية', need:4, buys:{chito:1.2, ethanol:1.1},
  line:'Chitosan for wound dressings. Clean. Very clean. Lab-report clean.', lineAr:'كيتوزان للضمادات. لازم نظيف… نظيف مثل تقرير اللاب قبل التسليم بدقيقة.'},
 {id:'water', n:'Water treatment', ar:'محطة معالجة مياه', pic:'💧', bg:'#5fd0c0', where:'Sulaibiya', whereAr:'الصليبية', need:6, buys:{chito:1.0},
  line:'Chitosan makes the dirt clump and sink. Science.', lineAr:'الكيتوزان يخلي الوصاخة تتكتل وتنزل تحت. علم.'},
 {id:'clinic',n:'Hospital supplies', ar:'مستلزمات طبية', pic:'🧴', bg:'#e85a8a', where:'Jabriya', whereAr:'الجابرية', need:5, buys:{ethanol:1.25},
  line:'Sanitizer. Lots. Don’t remind us of 2020.', lineAr:'معقم؟ وايد. لا تذكرنا بـ ٢٠٢٠.'},
 {id:'farm',  n:'Wafra farms', ar:'مزارع الوفرة', pic:'🚜', bg:'#5a8a3a', where:'Wafra', whereAr:'الوفرة', need:6, buys:{biogas:1.0, bsf:0.9},
  line:'Fertilizer for the tomatoes, power for the cold room.', lineAr:'سماد للطماط وكهرباء لغرفة التبريد. الوفرة تشكرك.'},
 {id:'grid',  n:'Industrial grid', ar:'شبكة صناعية', pic:'🔌', bg:'#e8a020', where:'Shuaiba', whereAr:'الشعيبة', need:9, buys:{biogas:1.15},
  line:'We take every watt. Summer is coming and the ACs show no mercy.', lineAr:'كل كهرباء تطلعها ناخذها. الصيف جاي والمكيفات ما ترحم.'}
];

/* Mascot: IKHLAS the date. [english, arabic]. Kuwaiti student humour, never mean. */
T.TALK = {
 hi: ['Ahlan! I’m IKHLAS, the most expensive date in Kuwait.\nYou have <b>20,000 KD</b>. Let’s turn trash into factories before it all goes on karak.',
      'هلا والله! أنا <b>اخلاص</b>، أغلى تمرة بالكويت.\nمعاك <b>٢٠ ألف دينار</b>. خلنا نحولها مصانع قبل لا تروح على الكرك.'],
 plot: ['Tap the empty plot. Easier than finding parking at Shadadiya at 8 AM.',
        'دوس على الأرض الفاضية. أسهل من إنك تلقى باركن بالشدادية الساعة ٨ الصبح.'],
 pick: ['Pick <b>PECTIN</b>. Those orange peels you throw away? Money.',
        'اختار <b>البكتين</b>. قشر البرتقال اللي ترميه كل يوم؟ طلع فلوس.'],
 line: ['This is your production line. Waste rides the belt through machine <b>1 → 2 → 3…</b> in order.\nThe bar on top shows the steps. Like graduating: you go in fresh, get squeezed, dried, and come out as powder.',
        'هذا خط الإنتاج. المادة تمشي على السير وتمر على المكاين بالترتيب <b>١ ← ٢ ← ٣…</b>\nالشريط فوق يوريك الخطوات. مثل التخرج بالضبط: تدش فريش، تنعصر، تنشف، وتطلع بودرة.'],
 tap:  ['<b>Tap a working machine</b> to speed it up. Like emailing the doctor… except this one replies.',
        '<b>دوس على أي مكينة شغالة</b> عشان تسرعها. مثل الإيميل حق الدكتور… بس هني فعلاً يرد.'],
 neck: ['See the queue before that machine? That’s a <b>bottleneck</b>. Like the Shadadiya gate at 7:50: everyone stuck behind one slow car. Upgrade it.',
        'شايف الطابور قبل هالمكينة؟ اسمه <b>bottleneck</b>. مثل مدخل الشدادية ٧:٥٠ الصبح: الكل واقف عشان سيارة وحدة بطيئة. طوّرها.'],
 sell: ['Warehouse is filling up. Stock in a warehouse is like the summary you never studied: it exists, it doesn’t help. <b>SELL!</b>',
        'المخزن قاعد يتروس. البضاعة بالمخزن مثل الملخص اللي ما ذاكرته: موجود بس ما يفيد. <b>روح بيع!</b>'],
 haggle:['Try <b>HAGGLE</b>. High demand? Ask more. They’re full? Don’t get greedy. Not every “doctor, just one mark please” works.',
         'جرّب <b>تفاوض</b>. الطلب عالي؟ ارفع السعر. شبعانين؟ لا تطمع. مو كل "دكتور الله يخليك درجة وحدة" تزبط.'],
 second:['You can afford a second factory! Two weeks ago you didn’t know what pectin was. Now look at you: business.',
         'تقدر تفتح <b>مصنع ثاني</b>! قبل أسبوعين ما كنت تعرف شنو بكتين، والحين صرت بزنس. ماشاء الله.'],
 idle: ['Hello? The peels won’t walk by themselves. Well they will. Slowly. Like the portal on registration day.',
        'هلو؟ القشور ما راح تمشي بروحها… أقصد بتمشي، بس بطيئة مثل بوابة التسجيل يوم تنفتح الشعب.'],
 ten:  ['10 seconds! Sell everything! This is not a quiz, this is the final.',
        '١٠ ثواني! بيع كل شي! هذا مو كويز، هذا <b>فاينل</b>.'],
 rich: ['Not bad at all. Still, I’m more expensive.', 'مو شين أبد. بس لا تشوف روحك، للحين أنا أغلى.'],
 poor: ['Bold strategy: going broke. Even summer semester is kinder.', 'استراتيجية جريئة: إنك تفلّس. حتى الترم الصيفي أرحم.'],
 hagOk:['They said yes! Who taught you to negotiate? Oh right. Me.', 'وافقوا! منو علّمك تفاوض؟ آه صح… أنا.'],
 hagNo:['They said no. First rejection? Don’t lie.', 'رفضوا. أول مرة تنرفض؟ لا تكذب.'],
 upg:  ['Upgraded. Faster now. Unlike the library Wi‑Fi.', 'تطورت وصارت أسرع… مو مثل واي فاي المكتبة.'],
 broke:['Not enough KD. Wait for the student allowance at the end of the month.', 'ما يكفي فلوس. انطر <b>المكافأة</b> آخر الشهر.'],
 full: ['Warehouse full! The line is stopping. Sell! Don’t end up like a closed section.', 'المخزن فل! الخط بيوقف. بيع لا يصير فيك مثل <b>الشعبة المسكّرة</b>.'],
 trace:['See the batch with 👀? I’ll explain each step as it passes. Watch it like your GPA.', 'شايف الشحنة اللي عليها 👀؟ بشرح لك كل خطوة وهي تمر. طالعها مثل ما تطالع معدلك.'],
 traceDone:['First batch done! Waste in, product out. That’s the whole subject, basically.', 'أول شحنة خلصت! زبالة دخلت، منتج طلع. هذا المقرر كله تقريباً.'],
 order:['New <b>order</b> on top! Deliver before the timer ends for a bonus. Deadlines: your favourite.', 'في <b>طلبية</b> جديدة فوق! سلّمها قبل لا يخلص الوقت وخذ بونص. ديدلاين… حبيبك.'],
 orderOk:['Order delivered on time. First deadline you ever met?', 'سلّمت الطلبية على الوقت. أول ديدلاين تلحق عليه بحياتك؟'],
 orderLate:['Order expired. They went to another supplier. Like your group partner went to another group.', 'الطلبية راحت. راحوا لمورد ثاني… مثل ما زميلك راح قروب ثاني.'],
 full2:['Those buyers are full. Try another one. Like trying another section when yours closes.', 'هذولا شبعانين. جرب مشتري ثاني… مثل لما الشعبة تتسكر وتدور غيرها.']
};

/* Funny haggle answers [en, ar] */
T.HAG_YES = [['Deal. But the karak is on you.', 'تم. بس الكرك عليك.'], ['Fine, fine. Yalla.', 'خلاص خلاص، يلا.'], ['You bargain like my mom at the Friday market.', 'تفاوض مثل أمي بسوق الجمعة.'], ['Okay. Don’t tell the other buyers.', 'أوكي، بس لا تقول لأحد.']];
T.HAG_NO = [['Habibi, this is not the Friday market.', 'حبيبي هذا مو سوق الجمعة.'], ['No. Say hi to your manager.', 'لا. وسلّم على مديرك.'], ['We’ll call you. (They will not call you.)', 'بنتصل فيك. (ما راح يتصلون)'], ['That price? Even Ikhlas isn’t that expensive.', 'هالسعر؟ حتى اخلاص مو بهالغلا.']];
T.HAG_MID = [['Too much. But we can do half. Final offer.', 'وايد. بس نقدر نعطيك النص. آخر كلام.'], ['Let’s meet in the middle, like the Gulf Road.', 'نتلاقى بالنص، مثل شارع الخليج.'], ['Half. Take it or leave it. Mostly take it.', 'النص. تبي ولا لا؟ أنصحك تبي.']];

/* Infinite-mode random events. fx.price = price multiplier, fx.need = buyers that get extra demand */
T.EVENTS = [
 {t:'Ghabga season', ar:'موسم الغبقات', d:'Hotels send double leftovers: biogas and insect lines get double gate fees.', dar:'الفنادق ترسل بقايا دبل: البايوقاز والحشرات ياخذون رسوم استلام دبل.', fx:{gate:{biogas:2, bsf:2}}},
 {t:'Date harvest', ar:'موسم الصرام', d:'Date pits everywhere. Coffee buyers pay +20%.', dar:'النوى بكل مكان. القهوة +٢٠٪.', fx:{price:{coffee:1.2}}},
 {t:'Zubaidi season', ar:'موسم الزبيدي', d:'Fish farms are hungry: larvae meal +30%.', dar:'مزارع السمك جوعانة: علف اليرقات +٣٠٪.', fx:{price:{bsf:1.3}}},
 {t:'New year gym rush', ar:'يناير الجيم', d:'Everyone joined a gym (for two weeks). Whey +30%.', dar:'الكل سجل جيم (لمدة أسبوعين). الواي +٣٠٪.', fx:{price:{whey:1.3}}},
 {t:'Flu season', ar:'موسم الإنفلونزا', d:'Sanitizer demand up: ethanol +25%.', dar:'الطلب على المعقمات زاد: الإيثانول +٢٥٪.', fx:{price:{ethanol:1.25}}},
 {t:'Ramadan', ar:'رمضان', d:'Jams and desserts everywhere: pectin +20%.', dar:'الحلويات بكل بيت: البكتين +٢٠٪.', fx:{price:{pectin:1.2}}},
 {t:'Finals week', ar:'أسبوع الفاينل', d:'Students live on coffee: date-seed coffee +25%.', dar:'الطلبة عايشين على القهوة: قهوة النوى +٢٥٪.', fx:{price:{coffee:1.25}}},
 {t:'Summer peak', ar:'ذروة الصيف', d:'50 °C and every AC is on. Electricity +30%.', dar:'٥٠ درجة وكل المكيفات شغالة. الكهرباء +٣٠٪.', fx:{price:{biogas:1.3}}}
];

T.TIPS = [
 ['About a third of all food produced is lost or wasted. (FAO)', 'تقريباً ثلث الأكل اللي ينتج بالعالم ينهدر. (FAO)'],
 ['Citrus peel is 20–30% pectin on a dry basis.', 'قشر الحمضيات فيه ٢٠–٣٠٪ بكتين (وزن جاف).'],
 ['Black soldier fly larvae can cut food waste mass by about 50–80%.', 'يرقات ذبابة الجندي الأسود تقلل وزن بقايا الأكل ٥٠–٨٠٪.'],
 ['Whey is about 85–90% of the milk used to make cheese.', 'الشرش ٨٥–٩٠٪ من الحليب اللي يدخل صناعة الجبن.'],
 ['Shrimp shells are roughly 20–30% chitin.', 'قشر الربيان فيه تقريباً ٢٠–٣٠٪ كيتين.'],
 ['Biogas is mostly methane (about 50–70%) and CO₂.', 'الغاز الحيوي أغلبه ميثان (٥٠–٧٠٪) و CO₂.'],
 ['Bread is one of the most wasted foods in households.', 'الخبز من أكثر الأكل اللي ينرمى بالبيوت.']
];

/* What the material IS after each step: index 0 = raw waste, k = output of step k. [en, ar] */
T.MAT = {
 pectin:[['Orange peels','قشور برتقال'],['Chopped clean peels','قشور نظيفة مقطعة'],['Hot pectin extract','مستخلص بكتين حار'],['Clear pectin liquid','سائل بكتين صافي'],['Pectin gel','جل البكتين'],['Pectin powder','بودرة بكتين'],['25 kg bag','كيس ٢٥ كيلو']],
 coffee:[['Date pits','نوى التمر'],['Clean dry pits','نوى نظيف ناشف'],['Roasted pits','نوى محمص'],['Ground coffee','قهوة مطحونة'],['Coffee pack','كيس قهوة']],
 mush:[['Spent coffee grounds','تفل القهوة'],['Pasteurized grounds','تفل مبستر'],['Grounds + spawn','تفل + بذور الفطر'],['Mycelium block','بلوك مايسيليوم'],['Mushrooms growing','فطر طالع'],['Mushroom tray','علبة فطر']],
 bsf:[['Food scraps','بقايا أكل'],['Shredded mash','أكل مفروم'],['Fat larvae','يرقات سمينة'],['Separated larvae','يرقات مفصولة'],['Larvae meal','مسحوق اليرقات'],['Feed sack','كيس علف']],
 whey:[['Cheese whey','شرش الجبن'],['Clarified whey','شرش مصفى'],['Pasteurized whey','شرش مبستر'],['Protein concentrate','بروتين مركّز'],['Whey powder','بودرة واي'],['Protein tub','علبة بروتين']],
 chito:[['Shrimp shells','قشر ربيان'],['Ground shells','قشر مطحون'],['Shells without minerals','قشر بدون معادن'],['Chitin','كيتين'],['Wet chitosan','كيتوزان رطب'],['Chitosan flakes','رقائق كيتوزان'],['Chitosan jar','علبة كيتوزان']],
 ethanol:[['Stale bread','خبز بايت'],['Bread mash','عجينة خبز'],['Liquid starch','نشا سائل'],['Glucose syrup','شراب جلوكوز'],['Fermented beer','سائل مخمّر'],['Ethanol 96%','إيثانول ٩٦٪'],['Ethanol drum','برميل إيثانول']],
 biogas:[['Leftovers','بقايا أكل'],['Food slurry','سائل أكل ثقيل'],['Broken-down soup','مواد متكسرة'],['Raw biogas','غاز حيوي خام'],['Clean methane','ميثان نظيف'],['Electricity','كهرباء']]
};

/* Real-world use examples: what a buyer LIKE this could actually make with the product. [emoji, english, arabic]. Plausible industry uses, not claims about the named company. */
T.USE = {
 kdd:{pectin:[['🥤','Keeps drinking yogurt / laban smooth so the protein doesn’t settle at the bottom','يخلي الروب الشرب واللبن ناعم وما يترسب البروتين تحت'],['🍓','Thickens the fruit layer in fruit yogurt and jam','يثخّن طبقة الفواكه في الروب بالفواكه والمربى']],
      whey:[['🥛','Protein milk drinks and high-protein yogurt','حليب بروتين وروب عالي البروتين'],['🧀','Boosts protein in labneh and cheese spreads','يرفع البروتين في اللبنة والجبن القابل للدهن']]},
 mills:{pectin:[['🥐','Fruit fillings that don’t melt in the oven (croissant, pastries)','حشوة فواكه ما تسيح بالفرن (كرواسون ومعجنات)'],['✨','Shiny glaze on top of fruit tarts and pastries','اللمعة اللي فوق تارت الفواكه والمعجنات']],
       coffee:[['🍪','Ground date seeds as a fibre-rich powder in biscuits and bread','بودرة النوى تنضاف للبسكويت والخبز كألياف'],['☕','Packed as a caffeine-free “coffee” drink','تنباع كمشروب "قهوة" بدون كافيين']],
       ethanol:[['🧼','Sanitising the production lines and surfaces','تعقيم خطوط الإنتاج والأسطح'],['🍞','A light ethanol spray keeps packed bread from going mouldy','رشة إيثانول خفيفة تأخر العفن في الخبز المغلّف']]},
 coop:{coffee:[['🛒','Date-seed coffee bags on the shelf next to the dates','أكياس قهوة النوى على الرف جنب التمر'],['🎁','Ramadan gift boxes with dates and date-seed coffee','بوكسات رمضان: تمر وقهوة نوى']],
      mush:[['🍄','Fresh mushroom packs in the vegetable section','علب فطر طازج بقسم الخضار'],['🥗','Ready salads and pizza toppings','سلطات جاهزة وإضافات بيتزا']],
      whey:[['🥤','Protein drinks and bars in the fridge','مشروبات بروتين وبارات بالثلاجة'],['🥣','Protein powder tubs','علب بودرة بروتين']]},
 fish:{bsf:[['🐟','Replaces part of the imported fishmeal in fish feed pellets','يبدّل جزء من مسحوق السمك المستورد في حبوب علف السمك'],['🦐','Feed for shrimp ponds','علف لأحواض الربيان']]},
 gym:{whey:[['🥤','Post-workout protein shakes','شيك بروتين بعد التمرين'],['🍫','Protein bars and protein pancakes','بارات بروتين وبانكيك بروتين']]},
 cafe:{coffee:[['☕','Caffeine-free evening “coffee”','"قهوة" بالليل بدون كافيين'],['🍰','Flavour in cakes and desserts','نكهة في الكيك والحلويات']],
       mush:[['🥪','Mushroom toast and sandwiches','توست وسندويشات فطر'],['🍝','Creamy mushroom pasta','باستا فطر بالكريمة']]},
 rest:{mush:[['🍛','A veggie mushroom machboos','مجبوس فطر نباتي'],['🍲','Soups and sauces','شوربات وصوصات']]},
 pharma:{chito:[['🩹','Wound dressings that help stop bleeding','ضمادات جروح تساعد توقف النزيف'],['💊','Coating and carrier in tablets and capsules','تغليف وحامل للدوا في الحبوب والكبسولات']],
         ethanol:[['🧪','Solvent to extract active compounds from plants','مذيب يستخلص المواد الفعالة من النباتات'],['🧴','Disinfecting the lab','تعقيم المختبر']]},
 water:{chito:[['💧','Makes tiny dirt particles clump and sink, so the water clears','يخلي حبيبات الوصاخة تتكتل وتنزل، فالمي يصفى'],['⚙️','Grabs heavy metals out of waste water','يلقط المعادن الثقيلة من مي الصرف']]},
 clinic:{ethanol:[['🧴','70% hand sanitiser','معقم يدين ٧٠٪'],['🩺','Wiping skin before injections and cleaning tools','مسح الجلد قبل الإبرة وتنظيف الأدوات']]},
 farm:{biogas:[['🌱','The leftover sludge (digestate) goes back to the soil as fertiliser','المخلفات اللي تبقى بعد الهضم ترجع للتربة كسماد'],['❄️','Electricity for the cold room and water pumps','كهرباء لغرفة التبريد ومضخات المي']],
       bsf:[['🐔','Protein in chicken feed','بروتين في علف الدجاج'],['🪱','Larvae droppings (frass) as plant fertiliser','فضلات اليرقات سماد للنباتات']]},
 grid:{biogas:[['⚡','Electricity fed into the grid','كهرباء تنضخ للشبكة'],['🔥','Waste heat used to warm factory processes','الحرارة الزايدة تستخدمها المصانع']]}
};
