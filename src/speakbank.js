/* ============================================================
   APEXFLOW :: SPEAKBANK — Konuşma Sınavı'nın soru bankası.
   Tüm sorular özgündür. Yeni set eklemek için aynı şemayı izle:
   IELTS_SETS  : p1 (2 konu × 3 soru) · p2 (kart) · p3 (5 soru)
   REPEAT_SETS : 7 cümle, kısadan uzuna (TOEFL 2026 Listen and Repeat).
                 Rakam ve özel ad KULLANMA: tanıma motoru farklı yazar.
   INTERVIEWS  : 4 soru (TOEFL 2026 Take an Interview)
============================================================ */
export const IELTS_SETS = [
  {
    id: "ie_story", tr: "Hikâyeler ve efsaneler", en: "Stories and legends",
    p1: [
      { say: "Let's talk about the place where you live.", qs: ["What do you like most about the place where you live?", "Has it changed much since you were a child?", "Would you recommend it to a visitor? Why?"] },
      { say: "Now let's talk about reading.", qs: ["Do you read more on paper or on a screen?", "What did you enjoy reading as a child?", "When do you usually find time to read?"] },
    ],
    p2: { card: "Describe a story or legend that you know well.", say: ["what the story is about", "where or when you first heard it", "who usually tells it"], last: "and explain why you still remember it.", follow: "Do you think you will tell this story to other people?", kit: ["passed down through generations", "there is a twist in the tale", "it has stayed with me ever since", "what strikes me most is"] },
    p3: ["Why do you think every culture has its own legends?", "Are old stories still useful to young people today? In what way?", "Who should be responsible for keeping traditional stories alive?", "Some people say films have replaced storytelling. To what extent do you agree?", "Do you think new legends will be created in the digital age?"],
  },
  {
    id: "ie_skill", tr: "Zor öğrenilen bir beceri", en: "A skill that took time",
    p1: [
      { say: "Let's talk about your daily routine.", qs: ["Which part of the day do you enjoy most?", "Do you plan your day, or do you just see what happens?", "Is there anything about your routine you would like to change?"] },
      { say: "Now let's talk about food.", qs: ["Can you cook?", "What kind of food did you eat as a child?", "Do you prefer eating at home or eating out? Why?"] },
    ],
    p2: { card: "Describe a skill that took you a long time to learn.", say: ["what the skill is", "how you learned it", "what was difficult about it"], last: "and explain how you felt when you could finally do it well.", follow: "Would you like to teach this skill to someone else?", kit: ["a steep learning curve", "through trial and error", "it finally clicked", "get the hang of it"] },
    p3: ["Is it easier to learn a skill as a child or as an adult?", "What makes someone a good teacher of practical skills?", "Which traditional skills are disappearing in your country? Does it matter?", "Should schools spend more time on practical skills and less on theory?", "How might artificial intelligence change the skills people need at work?"],
  },
  {
    id: "ie_place", tr: "Tarihî bir yer", en: "A historic place",
    p1: [
      { say: "Let's talk about the weather.", qs: ["What is your favourite season?", "Does the weather affect your mood?", "Would you like to live in a much colder country?"] },
      { say: "Now let's talk about getting around.", qs: ["How do you usually travel to school or work?", "What is public transport like in your city?", "Do you enjoy long journeys?"] },
    ],
    p2: { card: "Describe a historic place that impressed you.", say: ["where it is", "when you went there", "what you saw there"], last: "and explain why it made such an impression on you.", follow: "Would you go back there?", kit: ["steeped in history", "it took my breath away", "off the beaten track", "a far cry from"] },
    p3: ["Why do people travel to see old buildings?", "Who should pay for protecting historic sites: governments, visitors or local people?", "Can tourism harm the places it depends on? How?", "Is it ever acceptable to pull down an old building to make room for a new one?", "Do you think virtual visits could one day replace real ones?"],
  },
  {
    id: "ie_decision", tr: "Önemli bir karar", en: "An important decision",
    p1: [
      { say: "Let's talk about friends.", qs: ["Do you prefer a few close friends or a large group?", "How do you usually keep in touch with your friends?", "What do you like doing together?"] },
      { say: "Now let's talk about shopping.", qs: ["Do you enjoy shopping for clothes?", "Do you buy more online or in shops?", "Have you ever bought something you never used?"] },
    ],
    p2: { card: "Describe an important decision that you made.", say: ["what the decision was", "how long it took you", "who you talked to about it"], last: "and explain how it changed your life.", follow: "Do you usually make decisions quickly?", kit: ["weigh up the pros and cons", "take the plunge", "in hindsight", "a turning point"] },
    p3: ["Why do some people find it hard to make decisions?", "Should parents make important decisions for teenagers?", "Do people have too many choices nowadays?", "How can leaders avoid making bad decisions?", "Would you trust a computer to make an important decision for you?"],
  },
  {
    id: "ie_tech", tr: "Teknoloji yarı yolda bırakınca", en: "When technology lets you down",
    p1: [
      { say: "Let's talk about your phone.", qs: ["How often do you use your phone?", "What do you use it for most?", "Could you live without it for a week?"] },
      { say: "Now let's talk about photographs.", qs: ["Do you take a lot of photos?", "Do you ever print them?", "Do you like being in photos yourself?"] },
    ],
    p2: { card: "Describe a time when technology let you down.", say: ["what you were doing", "what went wrong", "how you reacted"], last: "and explain what you learned from the experience.", follow: "Has it happened again since then?", kit: ["at the worst possible moment", "take something for granted", "had no choice but to", "a blessing in disguise"] },
    p3: ["Are people too dependent on technology?", "What is lost when people stop doing things by hand?", "How has technology changed the way families communicate?", "Should there be places where phones are not allowed?", "Who benefits most from new technology: rich countries or poor ones?"],
  },
  {
    id: "ie_person", tr: "Seni etkileyen biri", en: "Someone who influenced you",
    p1: [
      { say: "Let's talk about what you do.", qs: ["Do you work, or are you a student?", "What do you find most interesting about it?", "What would you like to do in the future?"] },
      { say: "Now let's talk about free time.", qs: ["How do you relax after a busy day?", "Do you prefer to spend your free time alone or with other people?", "Is there a hobby you would like to take up?"] },
    ],
    p2: { card: "Describe an older person who has influenced you.", say: ["who this person is", "how you know them", "what they are like"], last: "and explain how they have influenced you.", follow: "Do other people see this person the same way?", kit: ["look up to", "down to earth", "lead by example", "shape the way I think"] },
    p3: ["What can young people learn from older people?", "And what can older people learn from the young?", "Do older people receive enough respect in your country?", "How will societies change as people live longer?", "Should people be allowed to work for as long as they want?"],
  },
];

export const REPEAT_SETS = [
  { id: "lr_library", tr: "Kütüphane turu", en: "A tour of the library", intro: "You are taking a tour of the university library. Listen to the librarian and repeat what she says.",
    lines: ["The reading room is upstairs.", "Please keep your bag with you.", "The printers are next to the main entrance.", "You can borrow a laptop for up to a week.", "If you need a quiet place to work, try the top floor.", "Books that have been reserved must be picked up before the desk closes.", "Students who return their books late will not be able to borrow anything else until the fee has been paid."] },
  { id: "lr_lab", tr: "Laboratuvar güvenliği", en: "Safety in the laboratory", intro: "You are learning the safety rules of a laboratory. Listen to the assistant and repeat what he says.",
    lines: ["Put on your safety glasses.", "Food and drink are not allowed.", "The gloves are in the top drawer.", "Wash your hands before you leave the lab.", "If you break any glass, tell the assistant right away.", "Chemicals that have been opened should be returned to the locked cabinet.", "Anyone who has not finished the safety course will have to watch from behind the window until next week."] },
  { id: "lr_museum", tr: "Müze rehberliği eğitimi", en: "Training as a museum guide", intro: "You are training to be a guide at the campus museum. Listen to your trainer and repeat what she says.",
    lines: ["Welcome to the museum.", "The tour lasts about an hour.", "Please do not touch the objects.", "The oldest pieces are in the room on your left.", "This map was drawn long before the city had any walls.", "The sword you see here was found by a farmer who was digging a well.", "Although the statue looks complete, most of the right arm was rebuilt after it had been damaged in a fire."] },
  { id: "lr_housing", tr: "Yurda yerleşme", en: "Moving into the dormitory", intro: "You are moving into a dormitory. Listen to the manager and repeat what he says.",
    lines: ["Here is your room key.", "The kitchen is shared by everyone.", "Quiet hours begin early on weekdays.", "You will find clean sheets in the basement.", "Visitors have to sign in at the front desk before they go upstairs.", "If the heating stops working, report it on the website instead of calling the office.", "Residents who are planning to stay over the winter break should let the manager know before the end of the month."] },
  { id: "lr_field", tr: "Saha gezisi", en: "The field trip", intro: "Your class is preparing for a field trip. Listen to the professor's assistant and repeat what she says.",
    lines: ["The bus leaves at noon.", "Bring a warm jacket and some water.", "We will meet in front of the gym.", "The path to the cave can be slippery after rain.", "Take notes while the guide is speaking, because the quiz covers everything.", "Whoever finishes the first task early can start looking for fossils near the river.", "The professor recommended that we compare our drawings with the photographs that were taken during last year's trip."] },
];

export const INTERVIEWS = [
  { id: "iv_sleep", tr: "Uyku ve öğrenci hayatı", en: "Sleep and student life", intro: "Thank you for joining this short study about sleep and student life. I am going to ask you four questions.",
    qs: ["First, how would you describe your sleeping habits during a normal week?", "Some people study best late at night, while others prefer early mornings. Which are you, and why?", "Do you think universities should start classes later in the day? Explain your reasons.", "In the future, do you expect people to sleep more or less than they do today? Why?"] },
  { id: "iv_museums", tr: "Müzeler ve geçmiş", en: "Museums and the past", intro: "Thank you for taking part in our research about museums. I have four questions for you.",
    qs: ["To begin, tell me about the last time you visited a museum or a historic place.", "Do you prefer looking at objects on your own or listening to a guide? Why?", "Some people think museums should return objects to the countries they came from. What is your opinion?", "How do you think museums will need to change in order to attract younger visitors?"] },
  { id: "iv_travel", tr: "Seyahat alışkanlıkları", en: "Travel habits", intro: "Thank you for speaking with me about travel. I will ask you four questions.",
    qs: ["First, could you describe a journey that you still remember clearly?", "When you travel, do you like to plan everything or decide as you go? Why?", "Many popular cities now limit the number of tourists. Do you think this is fair?", "What do you think travel will look like twenty years from now?"] },
  { id: "iv_ai", tr: "Yapay zekâ ve ders çalışma", en: "Artificial intelligence and studying", intro: "Thank you for helping us learn how students use artificial intelligence. I have four questions.",
    qs: ["To start, how do you use computers or artificial intelligence when you study?", "Is it more useful for you to learn from a person or from a computer? Why?", "Some teachers believe that students should not use artificial intelligence for homework. Do you agree?", "Which jobs do you think will change the most because of this technology, and how?"] },
  { id: "iv_city", tr: "Şehir ve doğa", en: "The city and nature", intro: "Thank you for joining our survey about life in the city. I am going to ask you four questions.",
    qs: ["First, where do you usually go when you want to spend time outdoors?", "Would you rather live near a large park or near public transport? Explain your choice.", "Should cities close some streets to cars completely? Why or why not?", "If you could change one thing about your city in the next ten years, what would it be and why?"] },
];
