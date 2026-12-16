/* NUMA UK – offline practice (no PDF, no internet, no AI cost).
 * 1) Extra bilingual questions for the Learning Worlds quiz.
 * 2) Practice-paper banks (English) for Class 8 level + a Maths question generator.
 * These are general practice questions written for this app – not copied from SCERT textbooks. */
window.NUMA_EXTRA_QUIZ = [
  { q: 'What is the capital of Kerala?', ml: 'കേരളത്തിന്റെ തലസ്ഥാനം ഏത്?', a: ['Kochi', 'Thiruvananthapuram', 'Kozhikode'], m: ['കൊച്ചി', 'തിരുവനന്തപുരം', 'കോഴിക്കോട്'], c: 1, why: 'Thiruvananthapuram is the capital of Kerala.', wm: 'തിരുവനന്തപുരമാണ് കേരളത്തിന്റെ തലസ്ഥാനം.' },
  { q: 'How many districts does Kerala have?', ml: 'കേരളത്തിൽ എത്ര ജില്ലകൾ?', a: ['12', '14', '16'], m: ['12', '14', '16'], c: 1, why: 'Kerala has 14 districts.', wm: 'കേരളത്തിൽ 14 ജില്ലകളുണ്ട്.' },
  { q: 'Which gas do plants give out in sunlight?', ml: 'സൂര്യപ്രകാശത്തിൽ സസ്യങ്ങൾ പുറത്തുവിടുന്ന വാതകം?', a: ['Oxygen', 'Carbon dioxide', 'Nitrogen'], m: ['ഓക്സിജൻ', 'കാർബൺ ഡയോക്സൈഡ്', 'നൈട്രജൻ'], c: 0, why: 'Photosynthesis releases oxygen.', wm: 'പ്രകാശസംശ്ലേഷണം ഓക്സിജൻ പുറത്തുവിടുന്നു.' },
  { q: 'What is 15% of 200?', ml: '200-ന്റെ 15% എത്ര?', a: ['15', '30', '45'], m: ['15', '30', '45'], c: 1, why: '10% is 20 and 5% is 10, so 15% is 30.', wm: '10% = 20, 5% = 10; ആകെ 30.' },
  { q: 'Which is the largest planet?', ml: 'ഏറ്റവും വലിയ ഗ്രഹം?', a: ['Saturn', 'Jupiter', 'Neptune'], m: ['ശനി', 'വ്യാഴം', 'നെപ്റ്റ്യൂൺ'], c: 1, why: 'Jupiter is the largest planet in our solar system.', wm: 'സൗരയൂഥത്തിലെ ഏറ്റവും വലിയ ഗ്രഹം വ്യാഴമാണ്.' },
  { q: 'Choose the correct word: “___ an honest boy.”', ml: 'ശരിയായ വാക്ക്: “___ an honest boy.”', a: ['He is a', 'He is an', 'He is the a'], m: ['He is a', 'He is an', 'He is the a'], c: 1, why: '“Honest” starts with a vowel sound (the h is silent), so we use “an”.', wm: '“Honest”-ൽ h ഉച്ചരിക്കാത്തതിനാൽ സ്വരശബ്ദം; അതിനാൽ “an”.' },
  { q: 'How many bones does an adult human have?', ml: 'മുതിർന്ന മനുഷ്യന് എത്ര എല്ലുകൾ?', a: ['206', '300', '186'], m: ['206', '300', '186'], c: 0, why: 'Adults have 206 bones.', wm: 'മുതിർന്നവർക്ക് 206 എല്ലുകൾ.' },
  { q: 'Which is Kerala’s longest river?', ml: 'കേരളത്തിലെ ഏറ്റവും നീളമേറിയ നദി?', a: ['Bharathapuzha', 'Periyar', 'Pamba'], m: ['ഭാരതപ്പുഴ', 'പെരിയാർ', 'പമ്പ'], c: 1, why: 'The Periyar is the longest river in Kerala.', wm: 'കേരളത്തിലെ ഏറ്റവും നീളമുള്ള നദി പെരിയാർ.' },
  { q: 'What is the binary number for 5?', ml: '5-ന്റെ ബൈനറി രൂപം?', a: ['101', '110', '111'], m: ['101', '110', '111'], c: 0, why: '4 + 1 = 5, so 101.', wm: '4 + 1 = 5; അതിനാൽ 101.' },
  { q: 'Which part of the cell controls its activities?', ml: 'കോശത്തിന്റെ പ്രവർത്തനങ്ങൾ നിയന്ത്രിക്കുന്ന ഭാഗം?', a: ['Nucleus', 'Cell wall', 'Vacuole'], m: ['മർമ്മം', 'കോശഭിത്തി', 'ഫേനം'], c: 0, why: 'The nucleus is the control centre of the cell.', wm: 'കോശത്തിന്റെ നിയന്ത്രണകേന്ദ്രം മർമ്മമാണ്.' },
  { q: 'When is Kerala Piravi celebrated?', ml: 'കേരളപ്പിറവി ആഘോഷിക്കുന്നത് എന്ന്?', a: ['15 August', '1 November', '26 January'], m: ['ഓഗസ്റ്റ് 15', 'നവംബർ 1', 'ജനുവരി 26'], c: 1, why: 'Kerala state was formed on 1 November 1956.', wm: '1956 നവംബർ 1-ന് കേരളം രൂപീകരിച്ചു.' },
  { q: 'Which is a prime number?', ml: 'അഭാജ്യസംഖ്യ ഏത്?', a: ['21', '27', '29'], m: ['21', '27', '29'], c: 2, why: '29 has only two factors: 1 and 29.', wm: '29-ന് 1, 29 എന്നീ രണ്ട് ഘടകങ്ങൾ മാത്രം.' },
  { q: 'What do bees make?', ml: 'തേനീച്ചകൾ ഉണ്ടാക്കുന്നത്?', a: ['Silk', 'Honey', 'Lac'], m: ['പട്ട്', 'തേൻ', 'അരക്ക്'], c: 1, why: 'Honeybees make honey from flower nectar.', wm: 'പൂന്തേനിൽ നിന്ന് തേനീച്ചകൾ തേൻ ഉണ്ടാക്കുന്നു.' },
  { q: 'The opposite of “ancient” is…', ml: '“ancient”-ന്റെ വിപരീതം…', a: ['old', 'modern', 'historic'], m: ['old', 'modern', 'historic'], c: 1, why: 'Ancient means very old; modern means new.', wm: 'Ancient = വളരെ പഴയത്; modern = ആധുനികം.' },
  { q: 'Who was the first Prime Minister of India?', ml: 'ഇന്ത്യയുടെ ആദ്യ പ്രധാനമന്ത്രി?', a: ['Jawaharlal Nehru', 'Sardar Patel', 'B. R. Ambedkar'], m: ['ജവഹർലാൽ നെഹ്റു', 'സർദാർ പട്ടേൽ', 'ബി. ആർ. അംബേദ്കർ'], c: 0, why: 'Jawaharlal Nehru became Prime Minister in 1947.', wm: '1947-ൽ ജവഹർലാൽ നെഹ്റു പ്രധാനമന്ത്രിയായി.' },
  { q: 'How long does light from the Sun take to reach Earth?', ml: 'സൂര്യപ്രകാശം ഭൂമിയിലെത്താൻ എത്ര സമയം?', a: ['8 seconds', 'About 8 minutes', '8 hours'], m: ['8 സെക്കൻഡ്', 'ഏകദേശം 8 മിനിറ്റ്', '8 മണിക്കൂർ'], c: 1, why: 'Sunlight takes about 8 minutes 20 seconds.', wm: 'ഏകദേശം 8 മിനിറ്റ് 20 സെക്കൻഡ്.' },
  { q: 'Which is the State Animal of Kerala?', ml: 'കേരളത്തിന്റെ സംസ്ഥാന മൃഗം?', a: ['Tiger', 'Elephant', 'Nilgiri Tahr'], m: ['കടുവ', 'ആന', 'വരയാട്'], c: 1, why: 'The Indian elephant is Kerala’s State Animal.', wm: 'ആനയാണ് കേരളത്തിന്റെ സംസ്ഥാന മൃഗം.' },
  { q: 'What is the past tense of “write”?', ml: '“write”-ന്റെ past tense?', a: ['writed', 'wrote', 'written'], m: ['writed', 'wrote', 'written'], c: 1, why: 'Write – wrote – written.', wm: 'Write – wrote – written.' },
  { q: 'Like magnetic poles…', ml: 'സജാതീയ കാന്തധ്രുവങ്ങൾ…', a: ['attract', 'repel', 'do nothing'], m: ['ആകർഷിക്കും', 'വികർഷിക്കും', 'ഒന്നും ചെയ്യില്ല'], c: 1, why: 'Like poles repel; unlike poles attract.', wm: 'സജാതീയം വികർഷിക്കും; വിജാതീയം ആകർഷിക്കും.' },
  { q: 'What should you never share, even with a bank caller?', ml: 'ബാങ്കിൽ നിന്നെന്ന് വിളിക്കുന്നവരോടുപോലും പറയാൻ പാടില്ലാത്തത്?', a: ['Your name', 'Your OTP / PIN', 'Your city'], m: ['പേര്', 'OTP / PIN', 'നഗരം'], c: 1, why: 'Banks never ask for your OTP or PIN.', wm: 'ബാങ്കുകൾ ഒരിക്കലും OTP-യോ PIN-ഓ ചോദിക്കില്ല.' }
];

window.NUMA_PRACTICE = {
  subjects: [
    { id: 'maths', title: 'Mathematics (auto-generated, unlimited)', generated: true },
    { id: 'english', title: 'English Grammar & Vocabulary' },
    { id: 'science', title: 'Basic Science' },
    { id: 'social', title: 'Social Science & General Knowledge' }
  ],
  english: [
    { type: 'mcq', question: 'Choose the correct article: She is ___ engineer.', options: ['a', 'an', 'the', 'no article'], answer: 'an', explanation: '“Engineer” begins with a vowel sound.' },
    { type: 'mcq', question: 'Past tense of “teach” is:', options: ['teached', 'taught', 'tought', 'teaches'], answer: 'taught', explanation: 'Teach – taught – taught.' },
    { type: 'mcq', question: 'Choose the synonym of “rapid”.', options: ['slow', 'quick', 'heavy', 'quiet'], answer: 'quick', explanation: 'Rapid means fast or quick.' },
    { type: 'mcq', question: 'Choose the antonym of “generous”.', options: ['kind', 'selfish', 'helpful', 'rich'], answer: 'selfish', explanation: 'Generous people share; selfish people do not.' },
    { type: 'mcq', question: 'Fill in: Neither of the boys ___ present.', options: ['were', 'are', 'was', 'have'], answer: 'was', explanation: '“Neither” takes a singular verb.' },
    { type: 'mcq', question: 'Which sentence is in the passive voice?', options: ['The cat chased the mouse.', 'The mouse was chased by the cat.', 'The cat is chasing the mouse.', 'The cat will chase the mouse.'], answer: 'The mouse was chased by the cat.', explanation: 'In the passive, the object becomes the subject: was + past participle.' },
    { type: 'mcq', question: 'Choose the correct preposition: He is good ___ mathematics.', options: ['in', 'at', 'on', 'for'], answer: 'at', explanation: 'We say “good at” a subject or skill.' },
    { type: 'mcq', question: 'The plural of “child” is:', options: ['childs', 'childes', 'children', 'childrens'], answer: 'children', explanation: '“Child” has an irregular plural: children.' },
    { type: 'mcq', question: 'Identify the adverb: She sang beautifully.', options: ['She', 'sang', 'beautifully', 'none'], answer: 'beautifully', explanation: 'An adverb describes how an action is done.' },
    { type: 'mcq', question: '“Break the ice” means:', options: ['to break something cold', 'to start a friendly conversation', 'to stop talking', 'to win a game'], answer: 'to start a friendly conversation', explanation: 'It means making people comfortable when they first meet.' },
    { type: 'mcq', question: 'Choose the correct form: If it rains, we ___ at home.', options: ['stayed', 'will stay', 'would stayed', 'staying'], answer: 'will stay', explanation: 'First conditional: if + present, will + verb.' },
    { type: 'mcq', question: 'Which word is a conjunction?', options: ['quickly', 'because', 'happy', 'under'], answer: 'because', explanation: 'Conjunctions join clauses: because, and, but, although.' },
    { type: 'mcq', question: 'Question tag: You are coming, ___?', options: ["aren't you", "isn't it", "don't you", 'are you'], answer: "aren't you", explanation: 'Positive statement → negative tag with the same auxiliary.' },
    { type: 'mcq', question: 'Choose the correctly spelt word.', options: ['recieve', 'receive', 'receeve', 'riceive'], answer: 'receive', explanation: '“i before e except after c”: receive.' },
    { type: 'mcq', question: 'Comparative of “good” is:', options: ['gooder', 'more good', 'better', 'best'], answer: 'better', explanation: 'Good – better – best.' },
    { type: 'true_false', question: '“It’s” is the short form of “it is” or “it has”.', options: ['True', 'False'], answer: 'True', explanation: 'Its (no apostrophe) shows possession.' },
    { type: 'true_false', question: 'An adjective describes a verb.', options: ['True', 'False'], answer: 'False', explanation: 'Adjectives describe nouns; adverbs describe verbs.' },
    { type: 'true_false', question: '“Children” is a plural noun.', options: ['True', 'False'], answer: 'True', explanation: 'Child (singular) → children (plural).' },
    { type: 'true_false', question: 'A sentence must always begin with a capital letter.', options: ['True', 'False'], answer: 'True', explanation: 'Every sentence starts with a capital letter.' },
    { type: 'true_false', question: '“Quickly” is an adjective.', options: ['True', 'False'], answer: 'False', explanation: '“Quickly” is an adverb; “quick” is the adjective.' },
    { type: 'short_answer', question: 'Write the past participle of “go”.', options: [], answer: 'gone', explanation: 'Go – went – gone.' },
    { type: 'short_answer', question: 'Write the opposite of “include”.', options: [], answer: 'exclude', explanation: 'Include ↔ exclude.' },
    { type: 'short_answer', question: 'Write the plural of “mouse”.', options: [], answer: 'mice', explanation: 'Mouse → mice (irregular).' },
    { type: 'short_answer', question: 'Write the noun form of “persevere”.', options: [], answer: 'perseverance', explanation: 'Persevere (verb) → perseverance (noun).' },
    { type: 'short_answer', question: 'Write the superlative of “bad”.', options: [], answer: 'worst', explanation: 'Bad – worse – worst.' }
  ],
  science: [
    { type: 'mcq', question: 'Which pigment helps plants absorb sunlight?', options: ['Haemoglobin', 'Chlorophyll', 'Melanin', 'Keratin'], answer: 'Chlorophyll', explanation: 'Chlorophyll is the green pigment in leaves.' },
    { type: 'mcq', question: 'The unit of force is:', options: ['Joule', 'Newton', 'Watt', 'Pascal'], answer: 'Newton', explanation: 'Force is measured in newtons (N).' },
    { type: 'mcq', question: 'Which organ pumps blood around the body?', options: ['Lungs', 'Liver', 'Heart', 'Kidney'], answer: 'Heart', explanation: 'The heart is a muscular pump.' },
    { type: 'mcq', question: 'Water boils at sea level at:', options: ['50 °C', '90 °C', '100 °C', '120 °C'], answer: '100 °C', explanation: 'Pure water boils at 100 °C at normal atmospheric pressure.' },
    { type: 'mcq', question: 'Which of these is a non-metal?', options: ['Iron', 'Copper', 'Sulphur', 'Aluminium'], answer: 'Sulphur', explanation: 'Sulphur is a non-metal; the others are metals.' },
    { type: 'mcq', question: 'Which gas is most abundant in air?', options: ['Oxygen', 'Nitrogen', 'Carbon dioxide', 'Argon'], answer: 'Nitrogen', explanation: 'Air is about 78% nitrogen.' },
    { type: 'mcq', question: 'Curd is formed from milk by:', options: ['Yeast', 'Bacteria', 'Virus', 'Algae'], answer: 'Bacteria', explanation: 'Lactobacillus bacteria turn milk into curd.' },
    { type: 'mcq', question: 'The control centre of a cell is the:', options: ['Cell membrane', 'Nucleus', 'Cytoplasm', 'Vacuole'], answer: 'Nucleus', explanation: 'The nucleus controls cell activities.' },
    { type: 'mcq', question: 'Sound cannot travel through:', options: ['Water', 'Air', 'Steel', 'Vacuum'], answer: 'Vacuum', explanation: 'Sound needs a medium; a vacuum has none.' },
    { type: 'mcq', question: 'Which planet is closest to the Sun?', options: ['Venus', 'Mercury', 'Mars', 'Earth'], answer: 'Mercury', explanation: 'Mercury is the innermost planet.' },
    { type: 'mcq', question: 'Lack of which vitamin causes scurvy?', options: ['Vitamin A', 'Vitamin B', 'Vitamin C', 'Vitamin D'], answer: 'Vitamin C', explanation: 'Vitamin C deficiency causes scurvy.' },
    { type: 'mcq', question: 'Rusting of iron needs:', options: ['Only water', 'Only air', 'Air and water', 'Heat only'], answer: 'Air and water', explanation: 'Iron rusts when exposed to oxygen and moisture.' },
    { type: 'mcq', question: 'A substance with pH less than 7 is:', options: ['Acidic', 'Basic', 'Neutral', 'Salty'], answer: 'Acidic', explanation: 'pH below 7 is acidic; above 7 is basic.' },
    { type: 'mcq', question: 'Which part of the plant takes in water from the soil?', options: ['Leaf', 'Stem', 'Root', 'Flower'], answer: 'Root', explanation: 'Roots absorb water and minerals.' },
    { type: 'mcq', question: 'Friction can be reduced by:', options: ['Making surfaces rough', 'Using lubricants', 'Increasing weight', 'Using sand'], answer: 'Using lubricants', explanation: 'Oil and grease reduce friction.' },
    { type: 'true_false', question: 'Light travels faster than sound.', options: ['True', 'False'], answer: 'True', explanation: 'That is why we see lightning before we hear thunder.' },
    { type: 'true_false', question: 'All bacteria are harmful.', options: ['True', 'False'], answer: 'False', explanation: 'Many bacteria are useful, e.g. in curd and digestion.' },
    { type: 'true_false', question: 'The Moon produces its own light.', options: ['True', 'False'], answer: 'False', explanation: 'The Moon reflects sunlight.' },
    { type: 'true_false', question: 'Like magnetic poles repel each other.', options: ['True', 'False'], answer: 'True', explanation: 'North repels north; south repels south.' },
    { type: 'true_false', question: 'Plants release oxygen during photosynthesis.', options: ['True', 'False'], answer: 'True', explanation: 'Oxygen is a product of photosynthesis.' },
    { type: 'short_answer', question: 'Name the process by which plants make their food.', options: [], answer: 'photosynthesis', explanation: 'Photosynthesis uses light, water and carbon dioxide.' },
    { type: 'short_answer', question: 'Name the gas we breathe out.', options: [], answer: 'carbon dioxide', explanation: 'We breathe out carbon dioxide.' },
    { type: 'short_answer', question: 'What is the chemical formula of water?', options: [], answer: 'H2O', explanation: 'Two hydrogen atoms and one oxygen atom.' },
    { type: 'short_answer', question: 'Name the force that pulls objects towards the Earth.', options: [], answer: 'gravity', explanation: 'Gravity (gravitational force).' },
    { type: 'short_answer', question: 'Name the instrument used to see very small organisms.', options: [], answer: 'microscope', explanation: 'A microscope magnifies tiny objects.' }
  ],
  social: [
    { type: 'mcq', question: 'Kerala state was formed on:', options: ['15 August 1947', '1 November 1956', '26 January 1950', '1 May 1960'], answer: '1 November 1956', explanation: 'Celebrated as Kerala Piravi.' },
    { type: 'mcq', question: 'The Constitution of India came into force on:', options: ['15 August 1947', '26 November 1949', '26 January 1950', '2 October 1950'], answer: '26 January 1950', explanation: 'Celebrated as Republic Day.' },
    { type: 'mcq', question: 'Who led the Vaikom Satyagraha alongside other leaders and is known as a social reformer of Kerala?', options: ['T. K. Madhavan', 'Subhas Chandra Bose', 'Lala Lajpat Rai', 'Bhagat Singh'], answer: 'T. K. Madhavan', explanation: 'T. K. Madhavan was a key leader of the Vaikom Satyagraha (1924–25).' },
    { type: 'mcq', question: 'Which is the highest peak in Kerala?', options: ['Agasthyamala', 'Anamudi', 'Chembra', 'Meesapulimala'], answer: 'Anamudi', explanation: 'Anamudi, in the Western Ghats, is Kerala’s highest peak.' },
    { type: 'mcq', question: 'Which ocean lies to the south of India?', options: ['Pacific', 'Atlantic', 'Indian', 'Arctic'], answer: 'Indian', explanation: 'The Indian Ocean lies to the south.' },
    { type: 'mcq', question: 'Who is known as the Father of the Indian Constitution?', options: ['Mahatma Gandhi', 'B. R. Ambedkar', 'Jawaharlal Nehru', 'Rajendra Prasad'], answer: 'B. R. Ambedkar', explanation: 'Dr B. R. Ambedkar chaired the Drafting Committee.' },
    { type: 'mcq', question: 'Vasco da Gama reached Kerala (Kappad, near Kozhikode) in:', options: ['1492', '1498', '1510', '1600'], answer: '1498', explanation: 'He arrived in 1498.' },
    { type: 'mcq', question: 'Lines running east–west on a map are:', options: ['Longitudes', 'Latitudes', 'Contours', 'Meridians'], answer: 'Latitudes', explanation: 'Latitudes run east–west; longitudes run north–south.' },
    { type: 'mcq', question: 'Which monsoon brings most rain to Kerala?', options: ['North-East monsoon', 'South-West monsoon', 'Winter rain', 'Western disturbance'], answer: 'South-West monsoon', explanation: 'The South-West monsoon (Edavappathi) arrives around June.' },
    { type: 'mcq', question: 'The Indian national flag has how many spokes in the Ashoka Chakra?', options: ['12', '20', '24', '32'], answer: '24', explanation: 'The chakra has 24 spokes.' },
    { type: 'mcq', question: 'Which body makes laws for the whole of India?', options: ['Supreme Court', 'Parliament', 'Election Commission', 'State Assembly'], answer: 'Parliament', explanation: 'Parliament (Lok Sabha and Rajya Sabha) makes national laws.' },
    { type: 'mcq', question: 'The Indian Ocean is the only ocean named after a:', options: ['Continent', 'Country', 'Explorer', 'River'], answer: 'Country', explanation: 'It is named after India.' },
    { type: 'true_false', question: 'Kerala has 14 districts.', options: ['True', 'False'], answer: 'True', explanation: 'Kerala has 14 districts.' },
    { type: 'true_false', question: 'The Prime Minister is the head of the Indian state.', options: ['True', 'False'], answer: 'False', explanation: 'The President is the head of state; the Prime Minister heads the government.' },
    { type: 'true_false', question: 'The Western Ghats lie along the eastern side of Kerala.', options: ['True', 'False'], answer: 'True', explanation: 'The Ghats form Kerala’s eastern boundary.' },
    { type: 'true_false', question: 'India became independent in 1947.', options: ['True', 'False'], answer: 'True', explanation: 'On 15 August 1947.' },
    { type: 'short_answer', question: 'What is the capital of India?', options: [], answer: 'New Delhi', explanation: 'New Delhi is the capital.' },
    { type: 'short_answer', question: 'Name the longest river in Kerala.', options: [], answer: 'Periyar', explanation: 'The Periyar is Kerala’s longest river.' },
    { type: 'short_answer', question: 'In which year did India become a republic?', options: [], answer: '1950', explanation: 'On 26 January 1950.' },
    { type: 'short_answer', question: 'Name the festival of Kerala associated with King Mahabali.', options: [], answer: 'Onam', explanation: 'Onam celebrates the return of Mahabali.' }
  ]
};

/* ---- Maths generator: fresh questions every time, always with a correct answer key ---- */
window.NUMA_MATHS = (function () {
  function r(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function gcd(a, b) { return b ? gcd(b, a % b) : a; }
  function mcq(question, answer, wrongs, explanation, topic) {
    var opts = [String(answer)]; wrongs.forEach(function (w) { w = String(w); if (opts.indexOf(w) < 0 && opts.length < 4) opts.push(w); });
    var k = 1; while (opts.length < 4) { var w = String(Number(answer) + k * (k % 2 ? 1 : -1) * r(1, 3)); if (opts.indexOf(w) < 0) opts.push(w); k++; }
    opts.sort(function () { return Math.random() - .5; });
    return { type: 'mcq', question: question, options: opts, answer: String(answer), explanation: explanation, chapter: topic };
  }
  function sa(question, answer, explanation, topic) { return { type: 'short_answer', question: question, options: [], answer: String(answer), explanation: explanation, chapter: topic }; }
  var makers = [
    function () { var a = r(2, 9), b = r(2, 9), c = r(2, 9), d = r(2, 9); var num = a * d + c * b, den = b * d, g = gcd(num, den); return sa('Add and simplify: ' + a + '/' + b + ' + ' + c + '/' + d, (num / g) + '/' + (den / g), 'Common denominator ' + den + ': (' + a * d + ' + ' + c * b + ')/' + den + ' = ' + (num / g) + '/' + (den / g) + '.', 'Fractions'); },
    function () { var p = pick([5, 10, 12, 15, 20, 25, 30, 40, 75]), n = r(2, 20) * 20; var ans = p * n / 100; return mcq('Find ' + p + '% of ' + n + '.', ans, [ans * 2, ans / 2, ans + 10], p + '/100 × ' + n + ' = ' + ans + '.', 'Percentage'); },
    function () { var x = r(2, 15), a = r(2, 9), b = r(1, 20); return mcq('Solve for x: ' + a + 'x + ' + b + ' = ' + (a * x + b), x, [x + 1, x - 1, x + 2], 'Subtract ' + b + ' then divide by ' + a + ': x = ' + x + '.', 'Linear equations'); },
    function () { var n = r(11, 30); return mcq('What is ' + n + '²?', n * n, [n * n + n, n * n - n, n * 2], n + ' × ' + n + ' = ' + n * n + '.', 'Squares'); },
    function () { var n = pick([144, 169, 196, 225, 256, 289, 324, 361, 400, 441, 484, 529, 576, 625]); var s = Math.sqrt(n); return mcq('Find the square root of ' + n + '.', s, [s + 1, s - 1, s + 2], s + ' × ' + s + ' = ' + n + '.', 'Square roots'); },
    function () { var l = r(4, 20), w = r(3, 15); return mcq('Area of a rectangle of length ' + l + ' cm and breadth ' + w + ' cm (in cm²)?', l * w, [2 * (l + w), l * w + l, l + w], 'Area = length × breadth = ' + l * w + ' cm².', 'Area'); },
    function () { var b = r(4, 20), h = r(4, 20) * 2; var A = b * h / 2; return mcq('Area of a triangle with base ' + b + ' cm and height ' + h + ' cm (in cm²)?', A, [b * h, A + b, A - 2], 'Area = ½ × base × height = ' + A + ' cm².', 'Area'); },
    function () { var a = r(2, 9) * 5, b = r(2, 9) * 5; var g = gcd(a, b); return sa('Write the ratio ' + a + ' : ' + b + ' in its simplest form.', (a / g) + ':' + (b / g), 'Divide both by ' + g + '.', 'Ratio'); },
    function () { var a = r(-15, -1), b = r(1, 20); return mcq('Find: (' + a + ') + ' + b, a + b, [a - b, b - a, -(a + b) || 1], 'Adding a positive moves right on the number line: ' + (a + b) + '.', 'Integers'); },
    function () { var cp = r(10, 50) * 10, pct = pick([10, 20, 25]); var sp = cp + cp * pct / 100; return mcq('A shopkeeper buys an item for ₹' + cp + ' and sells it at ' + pct + '% profit. Selling price?', sp, [cp + pct, sp + 10, cp * 2], 'Profit = ' + pct + '% of ' + cp + ' = ' + (sp - cp) + '; SP = ' + sp + '.', 'Profit and loss'); },
    function () { var P = r(5, 20) * 1000, R = pick([5, 6, 8, 10]), T = r(1, 4); var I = P * R * T / 100; return mcq('Simple interest on ₹' + P + ' at ' + R + '% per year for ' + T + ' year(s)?', I, [I * 2, I / 2, I + 100], 'SI = P×R×T/100 = ' + I + '.', 'Simple interest'); },
    function () { var a = r(2, 9), b = r(2, 9); return mcq('Simplify: ' + a + 'x + ' + b + 'x', (a + b) + 'x', [(a * b) + 'x', (a + b) + 'x²', a + b], 'Add like terms: ' + (a + b) + 'x.', 'Algebraic expressions'); },
    function () { var a = r(2, 9), b = r(2, 6); var v = Math.pow(a, b); return mcq('Find the value of ' + a + '^' + b + '.', v, [a * b, v / a, v * a], a + ' multiplied ' + b + ' times = ' + v + '.', 'Exponents'); },
    function () { var nums = [r(10, 50), r(10, 50), r(10, 50), r(10, 50)]; var s = nums.reduce(function (x, y) { return x + y; }, 0); while (s % 4) { nums[0]++; s++; } return mcq('Find the mean of ' + nums.join(', ') + '.', s / 4, [s / 4 + 1, s / 4 - 2, s], 'Sum ' + s + ' ÷ 4 = ' + s / 4 + '.', 'Statistics'); },
    function () { var n = pick([3, 4, 5, 6, 8]); var s = (n - 2) * 180; return mcq('Sum of the interior angles of a polygon with ' + n + ' sides?', s + '°', [(s + 180) + '°', (n * 180) + '°', (s - 90) + '°'], '(n − 2) × 180° = ' + s + '°.', 'Geometry'); },
    function () { var a = r(20, 80), b = r(20, 160 - a); return mcq('Two angles of a triangle are ' + a + '° and ' + b + '°. The third angle is?', (180 - a - b) + '°', [(180 - a) + '°', (a + b) + '°', (170 - a - b) + '°'], 'Angles of a triangle add to 180°.', 'Geometry'); },
    function () { var n = r(2, 9); var tf = Math.random() < .5; var p = tf ? pick([2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37]) : pick([9, 15, 21, 25, 27, 33, 35, 39, 49, 51]); return { type: 'true_false', question: p + ' is a prime number.', options: ['True', 'False'], answer: tf ? 'True' : 'False', explanation: tf ? p + ' has only two factors.' : p + ' has more than two factors.', chapter: 'Numbers' }; },
    function () { var a = r(2, 12), b = r(2, 12); return { type: 'true_false', question: '(' + a + ' + ' + b + ')² = ' + a * a + ' + ' + b * b, options: ['True', 'False'], answer: 'False', explanation: '(a + b)² = a² + 2ab + b² = ' + (a + b) * (a + b) + '.', chapter: 'Identities' }; }
  ];
  return {
    paper: function (count) {
      var order = makers.map(function (_, i) { return i; }).sort(function () { return Math.random() - .5; });
      var out = [];
      for (var i = 0; i < count; i++) out.push(makers[order[i % order.length]]());
      return out;
    }
  };
})();
