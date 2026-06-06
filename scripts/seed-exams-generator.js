const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

function shuffleOptions(q) {
  if (!q.optionA || !q.correctOption) return;
  const options = [q.optionA, q.optionB, q.optionC, q.optionD, q.optionE];
  const correctVal = q['option' + q.correctOption];
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }
  q.optionA = options[0]; 
  q.optionB = options[1]; 
  q.optionC = options[2]; 
  q.optionD = options[3]; 
  q.optionE = options[4];
  q.correctOption = ['A','B','C','D','E'][options.indexOf(correctVal)];
}

function getEnglishQuestions() {
  const questions = [
    { orderNo: 1, difficulty: "EASY", questionText: "She ________ to the office every morning by train.", optionA: "go", optionB: "goes", optionC: "going", optionD: "gone", optionE: "has gone", correctOption: "B" },
    { orderNo: 2, difficulty: "EASY", questionText: "We need to discuss this ________ the project manager before making a decision.", optionA: "with", optionB: "to", optionC: "about", optionD: "at", optionE: "for", correctOption: "A" },
    { orderNo: 3, difficulty: "EASY", questionText: "He is interested ________ learning new programming languages.", optionA: "on", optionB: "at", optionC: "in", optionD: "with", optionE: "about", correctOption: "C" },
    { orderNo: 4, difficulty: "EASY", questionText: "If I ________ you, I would accept the job offer.", optionA: "am", optionB: "was", optionC: "were", optionD: "been", optionE: "would be", correctOption: "C" },
    { orderNo: 5, difficulty: "EASY", questionText: "The company ________ its sales targets last year.", optionA: "achieve", optionB: "achieved", optionC: "achieving", optionD: "has achieved", optionE: "achieves", correctOption: "B" },
    { orderNo: 6, difficulty: "EASY", questionText: "Please make sure to turn off the lights ________ leaving the office.", optionA: "before", optionB: "after", optionC: "while", optionD: "during", optionE: "until", correctOption: "A" },
    { orderNo: 7, difficulty: "EASY", questionText: "________ employee must wear their ID badge at all times.", optionA: "All", optionB: "Every", optionC: "Some", optionD: "Any", optionE: "Both", correctOption: "B" },
    { orderNo: 8, difficulty: "EASY", questionText: "They ________ working on this project since last month.", optionA: "are", optionB: "have been", optionC: "were", optionD: "has been", optionE: "had", correctOption: "B" },
    { orderNo: 9, difficulty: "EASY", questionText: "This software is ________ faster than the previous version.", optionA: "more", optionB: "much", optionC: "very", optionD: "too", optionE: "so", correctOption: "B" },
    { orderNo: 10, difficulty: "EASY", questionText: "Our team has ________ ideas for the marketing campaign.", optionA: "creative", optionB: "creatively", optionC: "creativity", optionD: "create", optionE: "creator", correctOption: "A" },
    { orderNo: 11, difficulty: "EASY", questionText: "________ did you send the project files to?", optionA: "Who", optionB: "Whom", optionC: "Which", optionD: "Whose", optionE: "What", correctOption: "A" },
    { orderNo: 12, difficulty: "EASY", questionText: "The report must be completed ________ Friday afternoon.", optionA: "until", optionB: "by", optionC: "at", optionD: "on", optionE: "in", correctOption: "B" },
    { orderNo: 13, difficulty: "EASY", questionText: "Mr. Davis is the client ________ we met at the conference.", optionA: "which", optionB: "whose", optionC: "whom", optionD: "what", optionE: "where", correctOption: "C" },
    { orderNo: 14, difficulty: "EASY", questionText: "We look forward to ________ you at the annual general meeting.", optionA: "see", optionB: "seeing", optionC: "seen", optionD: "saw", optionE: "be seeing", correctOption: "B" },
    { orderNo: 15, difficulty: "EASY", questionText: "The new office layout is designed to increase ________.", optionA: "produce", optionB: "product", optionC: "productivity", optionD: "productive", optionE: "productively", correctOption: "C" }
  ];

  // Dynamically generate medium and hard questions with realistic templates
      questions.push({
      orderNo: 16, difficulty: "MEDIUM",
      questionText: "She usually ________ up early in the morning.",
      optionA: "wake", optionB: "wakes", optionC: "is waking", optionD: "woke", optionE: "has woken",
      correctOption: "B"
    });
    questions.push({
      orderNo: 17, difficulty: "MEDIUM",
      questionText: "I have been working here ________ five years.",
      optionA: "until", optionB: "since", optionC: "during", optionD: "while", optionE: "for",
      correctOption: "E"
    });
    questions.push({
      orderNo: 18, difficulty: "MEDIUM",
      questionText: "If it rains tomorrow, we ________ the match.",
      optionA: "cancels", optionB: "cancel", optionC: "canceled", optionD: "would cancel", optionE: "will cancel",
      correctOption: "E"
    });
    questions.push({
      orderNo: 19, difficulty: "MEDIUM",
      questionText: "The book ________ I borrowed from the library is very interesting.",
      optionA: "which", optionB: "who", optionC: "whom", optionD: "whose", optionE: "where",
      correctOption: "A"
    });
    questions.push({
      orderNo: 20, difficulty: "MEDIUM",
      questionText: "He asked me where I ________ the day before.",
      optionA: "am", optionB: "was", optionC: "have been", optionD: "had been", optionE: "would be",
      correctOption: "D"
    });
    questions.push({
      orderNo: 21, difficulty: "MEDIUM",
      questionText: "They ________ to Paris next week for their honeymoon.",
      optionA: "travels", optionB: "are travelling", optionC: "travelled", optionD: "has travelled", optionE: "travelling",
      correctOption: "B"
    });
    questions.push({
      orderNo: 22, difficulty: "MEDIUM",
      questionText: "By the time we arrive, the movie ________.",
      optionA: "will start", optionB: "starts", optionC: "will have started", optionD: "started", optionE: "has started",
      correctOption: "C"
    });
    questions.push({
      orderNo: 23, difficulty: "MEDIUM",
      questionText: "Neither John ________ his friends are going to the party.",
      optionA: "yet", optionB: "or", optionC: "and", optionD: "but", optionE: "nor",
      correctOption: "E"
    });
    questions.push({
      orderNo: 24, difficulty: "MEDIUM",
      questionText: "You had better ________ a doctor about your cough.",
      optionA: "to see", optionB: "see", optionC: "seeing", optionD: "saw", optionE: "seen",
      correctOption: "B"
    });
    questions.push({
      orderNo: 25, difficulty: "MEDIUM",
      questionText: "It is important that he ________ the meeting on time.",
      optionA: "attended", optionB: "attends", optionC: "attend", optionD: "will attend", optionE: "attending",
      correctOption: "C"
    });
    questions.push({
      orderNo: 26, difficulty: "MEDIUM",
      questionText: "I am not used ________ up so early.",
      optionA: "to wake", optionB: "to waking", optionC: "wake", optionD: "waking", optionE: "woke",
      correctOption: "B"
    });
    questions.push({
      orderNo: 27, difficulty: "MEDIUM",
      questionText: "She denied ________ the window.",
      optionA: "to break", optionB: "breaking", optionC: "break", optionD: "broke", optionE: "broken",
      correctOption: "B"
    });
    questions.push({
      orderNo: 28, difficulty: "MEDIUM",
      questionText: "The car needs ________.",
      optionA: "wash", optionB: "to wash", optionC: "washing", optionD: "washed", optionE: "be washed",
      correctOption: "C"
    });
    questions.push({
      orderNo: 29, difficulty: "MEDIUM",
      questionText: "Hardly had I left the house ________ it started to rain.",
      optionA: "then", optionB: "than", optionC: "when", optionD: "that", optionE: "while",
      correctOption: "C"
    });
    questions.push({
      orderNo: 30, difficulty: "MEDIUM",
      questionText: "No sooner had she arrived ________ she had to leave again.",
      optionA: "while", optionB: "when", optionC: "then", optionD: "that", optionE: "than",
      correctOption: "E"
    });
    questions.push({
      orderNo: 31, difficulty: "MEDIUM",
      questionText: "He is ________ a good player that he won every match.",
      optionA: "so", optionB: "such", optionC: "too", optionD: "very", optionE: "much",
      correctOption: "B"
    });
    questions.push({
      orderNo: 32, difficulty: "MEDIUM",
      questionText: "The manager had his assistant ________ the report.",
      optionA: "types", optionB: "to type", optionC: "typing", optionD: "typed", optionE: "type",
      correctOption: "E"
    });
    questions.push({
      orderNo: 33, difficulty: "MEDIUM",
      questionText: "I wish I ________ more time to finish the project.",
      optionA: "have", optionB: "had", optionC: "will have", optionD: "would have", optionE: "has",
      correctOption: "B"
    });
    questions.push({
      orderNo: 34, difficulty: "MEDIUM",
      questionText: "If only I ________ how to speak French fluently.",
      optionA: "know", optionB: "knew", optionC: "will know", optionD: "have known", optionE: "knows",
      correctOption: "B"
    });
    questions.push({
      orderNo: 35, difficulty: "MEDIUM",
      questionText: "Despite ________ tired, he continued to work.",
      optionA: "was", optionB: "being", optionC: "been", optionD: "is", optionE: "be",
      correctOption: "B"
    });
    questions.push({
      orderNo: 36, difficulty: "HARD",
      questionText: "The committee ________ unable to reach a consensus on the matter.",
      optionA: "were", optionB: "was", optionC: "has been", optionD: "have been", optionE: "are",
      correctOption: "B"
    });
    questions.push({
      orderNo: 37, difficulty: "HARD",
      questionText: "Not until he apologized ________ him.",
      optionA: "I did forgive", optionB: "I forgave", optionC: "did I forgive", optionD: "forgave I", optionE: "I had forgiven",
      correctOption: "C"
    });
    questions.push({
      orderNo: 38, difficulty: "HARD",
      questionText: "Were she to find out, she ________ furious.",
      optionA: "had been", optionB: "will be", optionC: "is", optionD: "would be", optionE: "can be",
      correctOption: "D"
    });
    questions.push({
      orderNo: 39, difficulty: "HARD",
      questionText: "It is imperative that the guidelines ________ strictly adhered to.",
      optionA: "are", optionB: "be", optionC: "will be", optionD: "have been", optionE: "were",
      correctOption: "B"
    });
    questions.push({
      orderNo: 40, difficulty: "HARD",
      questionText: "The phenomenon is so rare that it is scarcely ________ in scientific literature.",
      optionA: "to document", optionB: "documenting", optionC: "document", optionD: "documents", optionE: "documented",
      correctOption: "E"
    });


  // Paragraph questions (41-50)
  const p1 = "The modern e-commerce landscape is defined by the relentless pursuit of logistics optimization. Companies like Amazon have revolutionized customer expectations by shrinking delivery times from weeks to days, and now to hours. This hyper-efficiency relies on complex algorithms that predict consumer demand, strategically placed fulfillment centers, and a robust last-mile delivery network. However, this high-speed model comes at a considerable cost. The environmental footprint of rapid shipping, marked by half-empty delivery trucks and excessive packaging, has drawn sharp criticism. Moreover, the intense physical and psychological pressure placed on warehouse workers to meet tight packaging quotas has raised serious ethical concerns. As retail continues to shift online, the industry must find a way to balance consumer convenience with ecological sustainability and fair labor practices.";
  
  questions.push({
    orderNo: 41, difficulty: "HARD", paragraphText: p1,
    questionText: "What is the primary focus of the paragraph?",
    optionA: "The history of e-commerce evolution.", optionB: "The technological algorithms used in modern marketing.", optionC: "The logistical achievements and subsequent ethical/ecological costs of rapid e-commerce shipping.", optionD: "The physical layout of Amazon's fulfillment centers.", optionE: "The consumer psychology behind online shopping trends.",
    correctOption: "C"
  });
  questions.push({
    orderNo: 42, difficulty: "HARD", paragraphText: p1,
    questionText: "According to the text, which of the following is NOT a pillar of the 'hyper-efficiency' of e-commerce logistics?",
    optionA: "Algorithmic prediction of consumer demand.", optionB: "Strategically located distribution hubs.", optionC: "A solid last-mile delivery infrastructure.", optionD: "Generous compensation and flexible hours for warehouse staff.", optionE: "Shrinking the standard delivery window to mere hours.",
    correctOption: "D"
  });
  questions.push({
    orderNo: 43, difficulty: "HARD", paragraphText: p1,
    questionText: "Based on the passage, what can be inferred about the environmental criticism faced by e-commerce companies?",
    optionA: "It is mostly unfounded and lacks empirical support.", optionB: "It centers primarily around the use of non-recyclable plastic packaging.", optionC: "It is driven by inefficiencies in vehicle space utilization and excessive waste materials.", optionD: "It has forced companies to stop offering next-day delivery options.", optionE: "It is expected to decline as more people return to physical stores.",
    correctOption: "C"
  });
  questions.push({
    orderNo: 44, difficulty: "HARD", paragraphText: p1,
    questionText: "The tone of the author in discussing the warehouse working conditions can be best described as ________.",
    optionA: "indifferent", optionB: "dismissive", optionC: "critical and concerned", optionD: "overly enthusiastic", optionE: "sarcastic",
    correctOption: "C"
  });
  questions.push({
    orderNo: 45, difficulty: "HARD", paragraphText: p1,
    questionText: "Which word is closest in meaning to the word 'robust' as used in the third sentence?",
    optionA: "fragile", optionB: "strong and healthy", optionC: "newly built", optionD: "expensive", optionE: "temporary",
    correctOption: "B"
  });

  const p2 = "Artificial Intelligence (AI) has transitioned from a theoretical concept to an omnipresent force driving decision-making across critical domains like healthcare, criminal justice, and hiring. While the computational capability of AI systems holds immense promise for diagnosing diseases or optimizing resource allocation, it simultaneously perpetuates deep-seated societal biases. Because machine learning models are trained on historical data, they inevitably codify and amplify existing prejudices. A hiring algorithm trained on past resumes, for instance, might systematically undervalue female candidates if the historical hiring data reflects a male-dominated environment. Mitigating this algorithmic bias is not merely a technical challenge but a deeply philosophical one. It requires defining 'fairness' in mathematical terms, ensuring data transparency, and establishing clear accountability for algorithmic outcomes. Without ethical frameworks, AI risks becoming a tool that automates injustice at scale.";

  questions.push({
    orderNo: 46, difficulty: "HARD", paragraphText: p2,
    questionText: "Which of the following best summarizes the main thesis of the text?",
    optionA: "AI systems are currently superior to humans in clinical and criminal decision-making.", optionB: "AI models inherit and exacerbate human biases present in their training data, necessitating ethical regulation.", optionC: "The primary challenge of AI is its lack of computational speed.", optionD: "Hiring algorithms are the only systems currently suffering from mathematical bias.", optionE: "Historically, female candidates have had superior qualifications in CV data.",
    correctOption: "B"
  });
  questions.push({
    orderNo: 47, difficulty: "HARD", paragraphText: p2,
    questionText: "How does a hiring algorithm perpetuate gender bias according to the text?",
    optionA: "By explicitly programming anti-female rules into the core source code.", optionB: "By analyzing candidates' profile pictures using computer vision.", optionC: "By relying on past hiring records that historically favored male candidates.", optionD: "By selecting candidates based on random alphabetical sorting.", optionE: "By requiring physical test results from all candidates.",
    correctOption: "C"
  });
  questions.push({
    orderNo: 48, difficulty: "HARD", paragraphText: p2,
    questionText: "According to the author, resolving algorithmic bias requires ________.",
    optionA: "completely deleting all historical data systems and starting fresh.", optionB: "a combination of mathematical definitions of fairness, data transparency, and accountability.", optionC: "replacing all AI engineers with philosophical researchers.", optionD: "banning the use of AI in healthcare and job recruitment.", optionE: "increasing the processing power of GPU clusters.",
    correctOption: "B"
  });
  questions.push({
    orderNo: 49, difficulty: "HARD", paragraphText: p2,
    questionText: "What is the meaning of the word 'mitigating' as used in the sixth sentence?",
    optionA: "enhancing", optionB: "reducing the severity of", optionC: "ignoring completely", optionD: "translating", optionE: "duplicating",
    correctOption: "B"
  });
  questions.push({
    orderNo: 50, difficulty: "HARD", paragraphText: p2,
    questionText: "The author warns that without ethical frameworks, AI might lead to ________.",
    optionA: "uncontrolled economic growth.", optionB: "the total elimination of entry-level jobs.", optionC: "the automated perpetuation of injustice on a wide scale.", optionD: "a decline in computer hardware manufacturing.", optionE: "the complete disappearance of historical archives.",
    correctOption: "C"
  });

  questions.forEach(shuffleOptions);
  return questions;
}

function getGermanQuestions() {
  const questions = [
    { orderNo: 1, difficulty: "EASY", questionText: "Ich ________ aus der Türkei und wohne jetzt in Berlin.", optionA: "komme", optionB: "kommst", optionC: "kommt", optionD: "kommen", optionE: "gehe", correctOption: "A" },
    { orderNo: 2, difficulty: "EASY", questionText: "Wie geht es ________? - Danke, gut!", optionA: "du", optionB: "dir", optionC: "dich", optionD: "ihr", optionE: "sie", correctOption: "B" },
    { orderNo: 3, difficulty: "EASY", questionText: "Können Sie mir bitte helfen? Ich suche ________ Bahnhof.", optionA: "der", optionB: "den", optionC: "dem", optionD: "des", optionE: "ein", correctOption: "B" },
    { orderNo: 4, difficulty: "EASY", questionText: "Wir haben ________ neuen Mitarbeiter für die IT-Abteilung eingestellt.", optionA: "einen", optionB: "ein", optionC: "eine", optionD: "einem", optionE: "einer", correctOption: "A" },
    { orderNo: 5, difficulty: "EASY", questionText: "Morgen ________ wir eine wichtige Besprechung mit dem Kunden.", optionA: "haben", optionB: "hat", optionC: "hast", optionD: "habt", optionE: "sein", correctOption: "A" }
  ];

  
      questions.push({
      orderNo: 6, difficulty: "EASY",
      questionText: "Wie ________ du?",
      optionA: "heißen", optionB: "heiße", optionC: "heißt", optionD: "heißt du", optionE: "heißen Sie",
      correctOption: "C"
    });
    questions.push({
      orderNo: 7, difficulty: "EASY",
      questionText: "Ich ________ ein Buch.",
      optionA: "lese", optionB: "liest", optionC: "lesen", optionD: "lest", optionE: "las",
      correctOption: "A"
    });
    questions.push({
      orderNo: 8, difficulty: "EASY",
      questionText: "Wir ________ heute ins Kino.",
      optionA: "gehst", optionB: "geht", optionC: "gehen", optionD: "gehe", optionE: "gingen",
      correctOption: "C"
    });
    questions.push({
      orderNo: 9, difficulty: "EASY",
      questionText: "Er ________ einen Apfel.",
      optionA: "essen", optionB: "esse", optionC: "isst", optionD: "esst", optionE: "aß",
      correctOption: "C"
    });
    questions.push({
      orderNo: 10, difficulty: "EASY",
      questionText: "Sie ________ gerne Musik.",
      optionA: "hören", optionB: "höre", optionC: "hört", optionD: "hört ihr", optionE: "hörst",
      correctOption: "C"
    });
    questions.push({
      orderNo: 11, difficulty: "EASY",
      questionText: "Das ________ mein Freund.",
      optionA: "bist", optionB: "sind", optionC: "bin", optionD: "seid", optionE: "ist",
      correctOption: "E"
    });
    questions.push({
      orderNo: 12, difficulty: "EASY",
      questionText: "Was ________ Sie von Beruf?",
      optionA: "bist", optionB: "ist", optionC: "sind", optionD: "sein", optionE: "seid",
      correctOption: "C"
    });
    questions.push({
      orderNo: 13, difficulty: "EASY",
      questionText: "Ich ________ aus Deutschland.",
      optionA: "kommst", optionB: "komme", optionC: "kommt", optionD: "kommen", optionE: "kam",
      correctOption: "B"
    });
    questions.push({
      orderNo: 14, difficulty: "EASY",
      questionText: "Wo ________ du?",
      optionA: "wohnst", optionB: "wohne", optionC: "wohnen", optionD: "wohnt", optionE: "wohnte",
      correctOption: "A"
    });
    questions.push({
      orderNo: 15, difficulty: "EASY",
      questionText: "Ich ________ 20 Jahre alt.",
      optionA: "bist", optionB: "ist", optionC: "sind", optionD: "bin", optionE: "seid",
      correctOption: "D"
    });
    questions.push({
      orderNo: 16, difficulty: "MEDIUM",
      questionText: "Ich habe das Buch gestern ________.",
      optionA: "lesen", optionB: "lese", optionC: "las", optionD: "gelesen", optionE: "gelest",
      correctOption: "D"
    });
    questions.push({
      orderNo: 17, difficulty: "MEDIUM",
      questionText: "Er fährt ________ dem Auto zur Arbeit.",
      optionA: "aus", optionB: "von", optionC: "mit", optionD: "zu", optionE: "bei",
      correctOption: "C"
    });
    questions.push({
      orderNo: 18, difficulty: "MEDIUM",
      questionText: "Wir freuen uns ________ die Ferien.",
      optionA: "auf", optionB: "über", optionC: "an", optionD: "für", optionE: "um",
      correctOption: "A"
    });
    questions.push({
      orderNo: 19, difficulty: "MEDIUM",
      questionText: "Ich interessiere mich ________ Kunst.",
      optionA: "auf", optionB: "an", optionC: "für", optionD: "über", optionE: "um",
      correctOption: "C"
    });
    questions.push({
      orderNo: 20, difficulty: "MEDIUM",
      questionText: "Sie hat mir gesagt, dass sie morgen ________.",
      optionA: "kommt", optionB: "kommen", optionC: "kam", optionD: "gekommen ist", optionE: "kommen wird",
      correctOption: "A"
    });
    questions.push({
      orderNo: 21, difficulty: "MEDIUM",
      questionText: "Wenn ich Zeit ________, würde ich dir helfen.",
      optionA: "haben", optionB: "habe", optionC: "hatte", optionD: "gehabt hätte", optionE: "hätte",
      correctOption: "E"
    });
    questions.push({
      orderNo: 22, difficulty: "MEDIUM",
      questionText: "Das ist der Mann, ________ ich gestern gesehen habe.",
      optionA: "dem", optionB: "der", optionC: "den", optionD: "des", optionE: "die",
      correctOption: "C"
    });
    questions.push({
      orderNo: 23, difficulty: "MEDIUM",
      questionText: "Ich weiß nicht, ________ er kommt.",
      optionA: "ob", optionB: "dass", optionC: "weil", optionD: "wenn", optionE: "als",
      correctOption: "A"
    });
    questions.push({
      orderNo: 24, difficulty: "MEDIUM",
      questionText: "Obwohl es regnete, ________ wir spazieren.",
      optionA: "gegangen sind", optionB: "gehen", optionC: "gingen", optionD: "ging", optionE: "gehe",
      correctOption: "C"
    });
    questions.push({
      orderNo: 25, difficulty: "MEDIUM",
      questionText: "Er hat ________ das neue Auto gekauft.",
      optionA: "dich", optionB: "mich", optionC: "sich", optionD: "uns", optionE: "euch",
      correctOption: "C"
    });
    questions.push({
      orderNo: 26, difficulty: "MEDIUM",
      questionText: "Wir warten schon ________ zwei Stunden.",
      optionA: "seit", optionB: "für", optionC: "vor", optionD: "in", optionE: "an",
      correctOption: "A"
    });
    questions.push({
      orderNo: 27, difficulty: "MEDIUM",
      questionText: "Das Auto wird ________ dem Mechaniker repariert.",
      optionA: "von", optionB: "durch", optionC: "mit", optionD: "bei", optionE: "zu",
      correctOption: "A"
    });
    questions.push({
      orderNo: 28, difficulty: "MEDIUM",
      questionText: "Ich erinnere mich gerne ________ meine Kindheit.",
      optionA: "an", optionB: "auf", optionC: "über", optionD: "für", optionE: "um",
      correctOption: "A"
    });
    questions.push({
      orderNo: 29, difficulty: "MEDIUM",
      questionText: "Sie bittet ihn ________ Hilfe.",
      optionA: "um", optionB: "für", optionC: "an", optionD: "auf", optionE: "über",
      correctOption: "A"
    });
    questions.push({
      orderNo: 30, difficulty: "MEDIUM",
      questionText: "Er bedankt sich ________ das Geschenk.",
      optionA: "an", optionB: "bei", optionC: "über", optionD: "für", optionE: "auf",
      correctOption: "D"
    });
    questions.push({
      orderNo: 31, difficulty: "MEDIUM",
      questionText: "Das Bild hängt ________ der Wand.",
      optionA: "unter", optionB: "auf", optionC: "über", optionD: "in", optionE: "an",
      correctOption: "E"
    });
    questions.push({
      orderNo: 32, difficulty: "MEDIUM",
      questionText: "Ich lege das Buch ________ den Tisch.",
      optionA: "unter", optionB: "an", optionC: "über", optionD: "in", optionE: "auf",
      correctOption: "E"
    });
    questions.push({
      orderNo: 33, difficulty: "MEDIUM",
      questionText: "Er arbeitet ________ Lehrer.",
      optionA: "wie", optionB: "als", optionC: "für", optionD: "zu", optionE: "bei",
      correctOption: "B"
    });
    questions.push({
      orderNo: 34, difficulty: "MEDIUM",
      questionText: "Sie ist größer ________ ihr Bruder.",
      optionA: "dass", optionB: "wie", optionC: "denn", optionD: "weil", optionE: "als",
      correctOption: "E"
    });
    questions.push({
      orderNo: 35, difficulty: "MEDIUM",
      questionText: "Je mehr du übst, ________ besser wirst du.",
      optionA: "als", optionB: "umso", optionC: "wie", optionD: "desto", optionE: "weil",
      correctOption: "D"
    });
    questions.push({
      orderNo: 36, difficulty: "HARD",
      questionText: "Hätte ich das gewusst, ________ ich anders gehandelt.",
      optionA: "wäre", optionB: "habe", optionC: "würde", optionD: "hätte", optionE: "hatte",
      correctOption: "D"
    });
    questions.push({
      orderNo: 37, difficulty: "HARD",
      questionText: "Er verhält sich so, als ________ er der Chef.",
      optionA: "wäre", optionB: "ist", optionC: "sei", optionD: "war", optionE: "wird",
      correctOption: "A"
    });
    questions.push({
      orderNo: 38, difficulty: "HARD",
      questionText: "Es bedarf ________ weiterer Erklärungen.",
      optionA: "keinen", optionB: "keine", optionC: "keiner", optionD: "keinem", optionE: "keines",
      correctOption: "C"
    });
    questions.push({
      orderNo: 39, difficulty: "HARD",
      questionText: "Sie ist sich ________ Entscheidung sicher.",
      optionA: "ihren", optionB: "ihre", optionC: "ihrer", optionD: "ihrem", optionE: "ihres",
      correctOption: "C"
    });
    questions.push({
      orderNo: 40, difficulty: "HARD",
      questionText: "Der Angeklagte wurde ________ Diebstahls überführt.",
      optionA: "den", optionB: "dem", optionC: "des", optionD: "das", optionE: "der",
      correctOption: "C"
    });


  const p1 = "Die globale Erwärmung stellt eine der größten Herausforderungen für die Menschheit im 21. Jahrhundert dar. Deutschland hat sich mit der sogenannten 'Energiewende' ein ehrgeiziges Ziel gesetzt: den Übergang von fossilen Brennstoffen und Kernenergie hin zu erneuerbaren Energien wie Wind, Sonne und Biomasse. Bis 2050 soll der Großteil des Stroms aus sauberen Quellen stammen. Dieser Prozess erfordert jedoch massive Investitionen in die Netzinfrastruktur, um den Strom von den windreichen Gebieten im Norden in den industriellen Süden zu transportieren. Zudem gibt es gesellschaftliche Debatten über die optischen Auswirkungen von Windkraftanlagen in Naturgebieten und die wirtschaftlichen Belastungen für Verbraucher durch steigende Strompreise. Dennoch gilt das Projekt international als wegweisend für den Klimaschutz.";
  
  questions.push({
    orderNo: 41, difficulty: "HARD", paragraphText: p1,
    questionText: "Was ist das Hauptthema des Textes?",
    optionA: "Die Geschichte der Windenergie in Deutschland.", optionB: "Der deutsche Plan zum Übergang zu erneuerbaren Energien.", optionC: "Die Strompreisentwicklung in Europa.", optionD: "Der Bau von Atomkraftwerken.", optionE: "Der Schutz von Vögeln in Waldgebieten.",
    correctOption: "B"
  });
  questions.push({
    orderNo: 42, difficulty: "HARD", paragraphText: p1,
    questionText: "Welche Energiequellen werden im Text als erneuerbar erwähnt?",
    optionA: "Kohle und Gas", optionB: "Wind, Sonne und Biomasse", optionC: "Kernenergie", optionD: "Wasserstoff", optionE: "Erdöl",
    correctOption: "B"
  });
  questions.push({
    orderNo: 43, difficulty: "HARD", paragraphText: p1,
    questionText: "Warum muss die Netzinfrastruktur ausgebaut werden?",
    optionA: "Um mehr Strom ins Ausland zu exportieren.", optionB: "Um den Strom von Norden in den Süden zu transportieren.", optionC: "Um Kernkraftwerke zu kühlen.", optionD: "Um Internetverbindungen zu beschleunigen.", optionE: "Um die Stromzähler in Häusern zu ersetzen.",
    correctOption: "B"
  });
  questions.push({
    orderNo: 44, difficulty: "HARD", paragraphText: p1,
    questionText: "Welche Kritikpunkte an der Energiewende werden genannt?",
    optionA: "Mangel an qualifizierten Ingenieuren.", optionB: "Optische Auswirkungen von Windkraftanlagen und steigende Strompreise.", optionC: "Der Ausfall von Sonnenenergie im Winter.", optionD: "Die Abhängigkeit von Gasimporten.", optionE: "Die geringe Qualität der Solarmodule.",
    correctOption: "B"
  });
  questions.push({
    orderNo: 45, difficulty: "HARD", paragraphText: p1,
    questionText: "Das Wort 'ehrgeizig' im Text bedeutet am ehesten:",
    optionA: "ambitioniert", optionB: "einfach", optionC: "unwichtig", optionD: "schnell", optionE: "teuer",
    correctOption: "A"
  });

  const p2 = "Künstliche Intelligenz (KI) revolutioniert die moderne Arbeitswelt in einem rasanten Tempo. In vielen Branchen, von der Fertigungsindustrie bis zum Dienstleistungssektor, übernehmen Algorithmen Aufgaben, die bisher von Menschen ausgeführt wurden. Einerseits steigert diese Automatisierung die Effizienz und Produktivität von Unternehmen erheblich. Routineaufgaben können schneller und fehlerfreier erledigt werden. Andererseits wächst die Sorge vor dem Verlust von Arbeitsplätzen. Experten betonen jedoch, dass KI nicht nur Jobs vernichtet, sondern auch neue Berufsbilder schafft, insbesondere in den Bereichen Datenanalyse, Softwareentwicklung und Systemwartung. Die Herausforderung für Regierungen und Bildungseinrichtungen besteht darin, Arbeitskräfte durch lebenslanges Lernen auf diese digitale Transformation vorzubereiten.";

  questions.push({
    orderNo: 46, difficulty: "HARD", paragraphText: p2,
    questionText: "Was ist die Kernaussage des Textes?",
    optionA: "KI wird bald alle menschlichen Arbeiter ersetzen.", optionB: "Die Automatisierung durch KI bringt sowohl Produktivitätsvorteile als auch Herausforderungen für den Arbeitsmarkt mit sich.", optionC: "Schulen sollten den Einsatz von KI verbieten.", optionD: "Die Fertigungsindustrie wächst schneller als der Dienstleistungssektor.", optionE: "Es gibt keine neuen Jobs im Bereich der Datenanalyse.",
    correctOption: "B"
  });
  questions.push({
    orderNo: 47, difficulty: "HARD", paragraphText: p2,
    questionText: "Welcher Vorteil der KI-Nutzung wird genannt?",
    optionA: "Geringere Kosten für Softwarelizenzen.", optionB: "Schnellere und fehlerfreiere Erledigung von Routineaufgaben.", optionC: "Mehr Freizeit für die Mitarbeiter.", optionD: "Sofortige Gehaltserhöhungen.", optionE: "Bessere Arbeitsatmosphäre.",
    correctOption: "B"
  });
  questions.push({
    orderNo: 48, difficulty: "HARD", paragraphText: p2,
    questionText: "Welche neuen Berufe entstehen laut Text durch KI?",
    optionA: "Berufe in der Landwirtschaft.", optionB: "Berufe in der Datenanalyse und Softwareentwicklung.", optionC: "Traditionelle Handwerksberufe.", optionD: "Berufe im Transportwesen.", optionE: "Berufe im Einzelhandel.",
    correctOption: "B"
  });
  questions.push({
    orderNo: 49, difficulty: "HARD", paragraphText: p2,
    questionText: "Was müssen Bildungseinrichtungen tun, um den Wandel zu unterstützen?",
    optionA: "Mehr Vorlesungen über history anbieten.", optionB: "Arbeitskräfte durch lebenslanges Lernen auf die Transformation vorbereiten.", optionC: "Die Studiengebühren senken.", optionD: "Den Informatikunterricht einstellen.", optionE: "Mehr Prüfungen auf Papier schreiben.",
    correctOption: "B"
  });
  questions.push({
    orderNo: 50, difficulty: "HARD", paragraphText: p2,
    questionText: "Das Wort 'rasant' beschreibt eine Bewegung, die:",
    optionA: "sehr schnell ist", optionB: "sehr langsam ist", optionC: "unregelmäßig ist", optionD: "gefährlich ist", optionE: "teuer ist",
    correctOption: "A"
  });

  return questions;
}

function getGkQuestions() {
  const questions = [
    { orderNo: 1, difficulty: "EASY", questionText: "Türkiye Cumhuriyeti'nin ilk Cumhurbaşkanı kimdir?", optionA: "Mustafa Kemal Atatürk", optionB: "İsmet İnönü", optionC: "Celal Bayar", optionD: "Adnan Menderes", optionE: "Fevzi Çakmak", correctOption: "A" },
    { orderNo: 2, difficulty: "EASY", questionText: "Dünya'nın en büyük okyanusu hangisidir?", optionA: "Büyük Okyanus (Pasifik)", optionB: "Atlas Okyanusu", optionC: "Hint Okyanusu", optionD: "Arktik Okyanusu", optionE: "Güney Okyanusu", correctOption: "A" },
    { orderNo: 3, difficulty: "EASY", questionText: "İstiklal Marşı'mızın şairi kimdir?", optionA: "Mehmet Akif Ersoy", optionB: "Namık Kemal", optionC: "Necip Fazıl Kısakürek", optionD: "Yahya Kemal Beyatlı", optionE: "Ziya Gökalp", correctOption: "A" },
    { orderNo: 4, difficulty: "EASY", questionText: "Hangisi güneş sistemindeki en büyük gezegendir?", optionA: "Jüpiter", optionB: "Satürn", optionC: "Dünya", optionD: "Mars", optionE: "Neptün", correctOption: "A" },
    { orderNo: 5, difficulty: "EASY", questionText: "Mona Lisa tablosunu çizen ünlü ressam kimdir?", optionA: "Leonardo da Vinci", optionB: "Pablo Picasso", optionC: "Vincent van Gogh", optionD: "Michelangelo", optionE: "Salvador Dali", correctOption: "A" },
    { orderNo: 6, difficulty: "EASY", questionText: "Hangi gezegen Güneş'e en yakındır?", optionA: "Merkür", optionB: "Venüs", optionC: "Dünya", optionD: "Mars", optionE: "Jüpiter", correctOption: "A" },
    { orderNo: 7, difficulty: "EASY", questionText: "Hangi gök cismi Dünya'nın tek doğal uydusudur?", optionA: "Ay", optionB: "Mars", optionC: "Venüs", optionD: "Güneş", optionE: "Jüpiter", correctOption: "A" },
    { orderNo: 8, difficulty: "EASY", questionText: "Türkiye'nin başkenti neresidir?", optionA: "Ankara", optionB: "İstanbul", optionC: "İzmir", optionD: "Bursa", optionE: "Antalya", correctOption: "A" },
    { orderNo: 9, difficulty: "EASY", questionText: "Suyu oluşturan iki element hangileridir?", optionA: "Hidrojen ve Oksijen", optionB: "Karbon ve Oksijen", optionC: "Azot ve Hidrojen", optionD: "Helyum ve Oksijen", optionE: "Demir ve Kükürt", correctOption: "A" },
    { orderNo: 10, difficulty: "EASY", questionText: "Yaz mevsiminden sonra hangi mevsim gelir?", optionA: "Sonbahar", optionB: "İlkbahar", optionC: "Kış", optionD: "Yaz", optionE: "Güzellik", correctOption: "A" },
    { orderNo: 11, difficulty: "EASY", questionText: "Gökkuşağında kaç renk bulunur?", optionA: "7", optionB: "5", optionC: "6", optionD: "8", optionE: "9", correctOption: "A" },
    { orderNo: 12, difficulty: "EASY", questionText: "Telefonu icat eden ünlü bilim insanı kimdir?", optionA: "Alexander Graham Bell", optionB: "Thomas Edison", optionC: "Nikola Tesla", optionD: "Albert Einstein", optionE: "Isaac Newton", correctOption: "A" },
    { orderNo: 13, difficulty: "EASY", questionText: "Bir yılda kaç gün vardır? (Normal yıllarda)", optionA: "365", optionB: "360", optionC: "366", optionD: "350", optionE: "300", correctOption: "A" },
    { orderNo: 14, difficulty: "EASY", questionText: "Dünyanın en yüksek zirvesi olan Everest Dağı hangi kıtadadır?", optionA: "Asya", optionB: "Avrupa", optionC: "Afrika", optionD: "Amerika", optionE: "Antarktika", correctOption: "A" },
    { orderNo: 15, difficulty: "EASY", questionText: "İstiklal Marşı hangi yıl kabul edilmiştir?", optionA: "1921", optionB: "1920", optionC: "1923", optionD: "1919", optionE: "1925", correctOption: "A" },
    { orderNo: 16, difficulty: "MEDIUM", questionText: "Fransız İhtilali hangi yıl gerçekleşmiştir?", optionA: "1789", optionB: "1799", optionC: "1804", optionD: "1689", optionE: "1815", correctOption: "A" },
    { orderNo: 17, difficulty: "MEDIUM", questionText: "Kendi adını taşıyan 'Pisagor Teoremi' ile bilinen antik Yunan matematikçisi ve filozofu kimdir?", optionA: "Pisagor", optionB: "Öklid", optionC: "Arşimet", optionD: "Sokrates", optionE: "Platon", correctOption: "A" },
    { orderNo: 18, difficulty: "MEDIUM", questionText: "Dünya üzerinde en çok konuşulan anadil hangisidir?", optionA: "Çince (Mandarin)", optionB: "İngilizce", optionC: "İspanyolca", optionD: "Hintçe", optionE: "Arapça", correctOption: "A" },
    { orderNo: 19, difficulty: "MEDIUM", questionText: "Hangi gezegen halkalarıyla ünlüdür?", optionA: "Satürn", optionB: "Jüpiter", optionC: "Uranüs", optionD: "Neptün", optionE: "Mars", correctOption: "A" },
    { orderNo: 20, difficulty: "MEDIUM", questionText: "Türk tarihinin en eski yazılı belgeleri kabul edilen Orhun Kitabeleri günümüzde hangi ülkenin sınırları içerisindedir?", optionA: "Moğolistan", optionB: "Kazakistan", optionC: "Kırgızistan", optionD: "Özbekistan", optionE: "Türkiye", correctOption: "A" },
    { orderNo: 21, difficulty: "MEDIUM", questionText: "Hücrenin enerji santrali olarak bilinen organel hangisidir?", optionA: "Mitokondri", optionB: "Ribozom", optionC: "Lizozom", optionD: "Golgiciği", optionE: "Kloroplast", correctOption: "A" },
    { orderNo: 22, difficulty: "MEDIUM", questionText: "Kızıl Gezegen olarak bilinen gök cismi hangisidir?", optionA: "Mars", optionB: "Venüs", optionC: "Merkür", optionD: "Jüpiter", optionE: "Satürn", correctOption: "A" },
    { orderNo: 23, difficulty: "MEDIUM", questionText: "Nobel Ödülleri hangi ülkenin öncülüğünde verilmektedir? (Barış Ödülü hariç)", optionA: "İsveç", optionB: "Norveç", optionC: "İsviçre", optionD: "Almanya", optionE: "Amerika Birleşik Devletleri", correctOption: "A" },
    { orderNo: 24, difficulty: "MEDIUM", questionText: "Ünlü 'Sinekli Bakkal' romanının yazarı kimdir?", optionA: "Halide Edib Adıvar", optionB: "Reşat Nuri Güntekin", optionC: "Yakup Kadri Karaosmanoğlu", optionD: "Peyami Safa", optionE: "Ömer Seyfettin", correctOption: "A" },
    { orderNo: 25, difficulty: "MEDIUM", questionText: "İlk modern olimpiyat oyunları hangi yıl ve nerede düzenlenmiştir?", optionA: "1896 - Atina", optionB: "1900 - Paris", optionC: "1904 - Saint Louis", optionD: "1896 - Londra", optionE: "1912 - Stockholm", correctOption: "A" },
    { orderNo: 26, difficulty: "MEDIUM", questionText: "Tarihte bilinen ilk yazılı antlaşma olan Kadeş Antlaşması hangi iki devlet arasında imzalanmıştır?", optionA: "Mısır ve Hitit", optionB: "Sümer ve Babil", optionC: "Asur ve Urartu", optionD: "Roma ve Kartaca", optionE: "Pers ve Makedonya", correctOption: "A" },
    { orderNo: 27, difficulty: "MEDIUM", questionText: "Kendi ışığını üretemeyen, Güneş'ten aldığı ışığı yansıtan uydumuz Ay, hangi evresinde gökyüzünde tamamen yuvarlak görünür?", optionA: "Dolunay", optionB: "Yeni Ay", optionC: "İlk Dördün", optionD: "Son Dördün", optionE: "Hilal", correctOption: "A" },
    { orderNo: 28, difficulty: "MEDIUM", questionText: "Kimya biliminde 'Na' sembolü hangi elementi temsil eder?", optionA: "Sodyum", optionB: "Azot", optionC: "Neon", optionD: "Nikel", optionE: "Kalsiyum", correctOption: "A" },
    { orderNo: 29, difficulty: "MEDIUM", questionText: "Dünya'nın en derin noktası kabul edilen Mariana Çukuru hangi okyanustadır?", optionA: "Büyük Okyanus (Pasifik)", optionB: "Atlas Okyanusu", optionC: "Hint Okyanusu", optionD: "Arktik Okyanusu", optionE: "Güney Okyanusu", correctOption: "A" },
    { orderNo: 30, difficulty: "MEDIUM", questionText: "Avrupa Birliği'nin ortak para birimi olan Euro hangi yılda tedavüle girmiştir?", optionA: "2002", optionB: "1999", optionC: "2000", optionD: "2005", optionE: "1998", correctOption: "A" },
    { orderNo: 31, difficulty: "MEDIUM", questionText: "Hangi yazar 'Suç ve Ceza' romanının yazarıdır?", optionA: "Fyodor Dostoyevski", optionB: "Lev Tolstoy", optionC: "Anton Çehov", optionD: "İvan Turgenyev", optionE: "Nikolay Gogol", correctOption: "A" },
    { orderNo: 32, difficulty: "MEDIUM", questionText: "Kanuni Sultan Süleyman döneminde Osmanlı Devleti'nin en ünlü denizcilerinden olan ve 'Kitab-ı Bahriye' eserini yazan amiral kimdir?", optionA: "Piri Reis", optionB: "Barbaros Hayreddin Paşa", optionC: "Seydi Ali Reis", optionD: "Turgut Reis", optionE: "Oruç Reis", correctOption: "A" },
    { orderNo: 33, difficulty: "MEDIUM", questionText: "Kuzey Kutbu ile Güney Kutbu arasındaki mesafeyi ölçen hayali çizgilere ne ad verilir?", optionA: "Boylam (Meridyen)", optionB: "Enlem (Paralel)", optionC: "Ekvator", optionD: "Dönence", optionE: "Yörünge", correctOption: "A" },
    { orderNo: 34, difficulty: "MEDIUM", questionText: "Ünlü 'Kaplumbağa Terbiyecisi' tablosunun ressamı kimdir?", optionA: "Osman Hamdi Bey", optionB: "Şeker Ahmet Paşa", optionC: "İbrahim Çallı", optionD: "Abidin Dino", optionE: "Fikret Mualla", correctOption: "A" },
    { orderNo: 35, difficulty: "MEDIUM", questionText: "Mona Lisa tablosu Fransa'nın başkenti Paris'teki hangi ünlü müzede sergilenmektedir?", optionA: "Louvre Müzesi", optionB: "Orsay Müzesi", optionC: "Pompidou Merkezi", optionD: "Rodin Müzesi", optionE: "Versay Sarayı", correctOption: "A" },
    { orderNo: 36, difficulty: "HARD", questionText: "Tarihin sıfır noktası olarak kabul edilen ve Şanlıurfa'da yer alan dünyanın en eski tapınak kalıntısı hangisidir?", optionA: "Göbeklitepe", optionB: "Çatalhöyük", optionC: "Efes Antik Kenti", optionD: "Truva", optionE: "Nemrut Harabeleri", correctOption: "A" },
    { orderNo: 37, difficulty: "HARD", questionText: "Mimar Sinan'ın 'Kalfalık Eserim' olarak tanımladığı ünlü İstanbul camisi hangisidir?", optionA: "Süleymaniye Camii", optionB: "Selimiye Camii", optionC: "Şehzade Camii", optionD: "Mihrimah Sultan Camii", optionE: "Rüstem Paşa Camii", correctOption: "A" },
    { orderNo: 38, difficulty: "HARD", questionText: "Kuantum fiziğinde 'Schrödinger'in Kedisi' paradoksu neyi açıklamayı amaçlar?", optionA: "Parçacıkların gözlem yapılana kadar süperpozisyon durumunda olduğunu", optionB: "Kedilerin karanlıkta görme yeteneğini", optionC: "Kara deliklerin çekim gücünü", optionD: "Termodinamiğin ikinci yasasını", optionE: "Zaman bükülmesini", correctOption: "A" },
    { orderNo: 39, difficulty: "HARD", questionText: "Osmanlı Devleti'nde ilk Türkçe kitap basan matbaayı kuran kimdir?", optionA: "İbrahim Müteferrika", optionB: "Katip Çelebi", optionC: "Evliya Çelebi", optionD: "Şinasi", optionE: "Namık Kemal", correctOption: "A" },
    { orderNo: 40, difficulty: "HARD", questionText: "Nobel Kimya Ödülü'nü kazanan ilk Türk bilim insanı kimdir?", optionA: "Aziz Sancar", optionB: "Cahit Arf", optionC: "Oktay Sinanoğlu", optionD: "Celal Şengör", optionE: "Gazi Yaşargil", correctOption: "A" },
    { orderNo: 41, difficulty: "HARD", questionText: "20. yüzyılda varoluşçuluk felsefesinin kurucularından kabul edilen ve 'Varlık ve Hiçlik' (L'être et le néant) adlı başyapıtı kaleme alan Fransız filozof kimdir?", optionA: "Jean-Paul Sartre", optionB: "Albert Camus", optionC: "Friedrich Nietzsche", optionD: "Martin Heidegger", optionE: "Simone de Beauvoir", correctOption: "A" },
    { orderNo: 42, difficulty: "HARD", questionText: "1453 yılında İstanbul'un fethinde Bizans İmparatorluğulu'na karşı kullanılan, Osmanlı mühendislerinin yanı sıra Macar Urban'ın da dökümünde rol aldığı devasa toplara ne ad verilir?", optionA: "Balyemez", optionB: "Şahi", optionC: "Humbaracı", optionD: "Katapult", optionE: "Obüs", correctOption: "B" },
    { orderNo: 43, difficulty: "HARD", questionText: "MÖ 3. yüzyılda yaşamış olan ve 'Bana bir dayanak noktası verin, dünyayı yerinden oynatayım' sözüyle tanınan, suyun kaldırma kuvvetini bulan antik fizikçi kimdir?", optionA: "Öklid", optionB: "Pisagor", optionC: "Arşimet", optionD: "Aristoteles", optionE: "Eratosthenes", correctOption: "C" },
    { orderNo: 44, difficulty: "HARD", questionText: "Osmanlı minyatür sanatının en önemli temsilcilerinden biri olan, Kanuni Sultan Süleyman'ın seferlerini tasvir ettiği 'Beyân-ı Menâzil-i Sefer-i Irakeyn' eseriyle ünlü sanatçı kimdir?", optionA: "Nakkaş Osman", optionB: "Levni", optionC: "Seyyid Lokman", optionD: "Matrakçı Nasuh", optionE: "Nigari", correctOption: "D" },
    { orderNo: 45, difficulty: "HARD", questionText: "1912 yılında batan ve döneminin en büyük buharlı yolcu gemisi olan RMS Titanic, hangi limandan New York'a gitmek üzere ilk ve son kez denize açılmıştır?", optionA: "Belfast", optionB: "Liverpool", optionC: "Cherbourg", optionD: "Queenstown", optionE: "Southampton", correctOption: "E" },
    { orderNo: 46, difficulty: "HARD", questionText: "Divânu Lügati't-Türk adlı ilk Türkçe sözlük ve dil bilgisi kitabını Bağdat'taki Abbasi halifesine sunmak amacıyla 11. yüzyılda kaleme alan Türk dil bilgini kimdir?", optionA: "Kaşgarlı Mahmud", optionB: "Yusuf Has Hacib", optionC: "Edip Ahmet Yükneki", optionD: "Ahmet Yesevi", optionE: "Ali Şir Nevai", correctOption: "A" },
    { orderNo: 47, difficulty: "HARD", questionText: "İtalyan yazar Dante Alighieri'nin 'İlahi Komedya' (Divina Commedia) adlı ünlü eserinde yazarın Cehennem ve Araf yolculuğunda ona rehberlik eden antik Roma şairi kimdir?", optionA: "Homeros", optionB: "Vergilius", optionC: "Ovidius", optionD: "Horatius", optionE: "Cicero", correctOption: "B" },
    { orderNo: 48, difficulty: "HARD", questionText: "Büyük patlama (Big Bang) teorisinin ilk önemli teorik temellerini atan ve evrenin genişlemekte olduğunu öne süren Belçikalı kozmolog ve Katolik rahip kimdir?", optionA: "Edwin Hubble", optionB: "Albert Einstein", optionC: "Georges Lemaître", optionD: "Stephen Hawking", optionE: "Fred Hoyle", correctOption: "C" },
    { orderNo: 49, difficulty: "HARD", questionText: "Mısır piramitlerinin en büyüğü olan ve Antik Dünyanın Yedi Harikası'ndan günümüze ulaşan tek yapı olan Keops Piramiti hangi şehir yakınlarındadır?", optionA: "Kahire", optionB: "İskenderiye", optionC: "Luksor", optionD: "Gize", optionE: "Asvan", correctOption: "D" },
    { orderNo: 50, difficulty: "HARD", questionText: "İlk yerli Türk tiyatro eseri olan 'Şair Evlenmesi' adlı komediyi yazan şair ve yazar kimdir?", optionA: "Şinasi", optionB: "Namık Kemal", optionC: "Ziya Paşa", optionD: "Ahmet Vefik Paşa", optionE: "Abdülhak Hamit Tarhan", correctOption: "A" }
  ];

  questions.forEach(shuffleOptions);
  return questions;
}
function getGyQuestions() {
  const questions = [
    { orderNo: 1, difficulty: "EASY", questionText: "Bir sınıftaki öğrencilerin 18'i erkek, 12'si kızdır. Sınıftan rastgele seçilen bir öğrencinin kız olma olasılığı yüzde kaçtır?", optionA: "%30", optionB: "%40", optionC: "%50", optionD: "%60", optionE: "%20", correctOption: "B" },
    { orderNo: 2, difficulty: "EASY", questionText: "A, B ve C marka üç aracın hızları sırasıyla 80 km/s, 90 km/s ve 100 km/s'dir. Bu araçların aynı yolu tamamlama süreleri tA, tB ve tC arasındaki doğru sıralama hangisidir?", optionA: "tA < tB < tC", optionB: "tC < tB < tA", optionC: "tB < tA < tC", optionD: "tA < tC < tB", optionE: "tC < tA < tB", correctOption: "B" },
    { orderNo: 3, difficulty: "EASY", questionText: "Bir bakkal, tanesini 2 TL'ye aldığı çikolataların 5 tanesini 15 TL'ye satmaktadır. Bu bakkalın çikolata satışından elde ettiği kâr oranı yüzde kaçtır?", optionA: "%25", optionB: "%30", optionC: "%40", optionD: "%50", optionE: "%60", correctOption: "D" },
    { orderNo: 4, difficulty: "EASY", questionText: "Aşağıdaki kelime çiftlerinden hangisi arasındaki ilişki 'Kalem - Yazı' arasındaki ilişkiye benzer?", optionA: "Silgi - Defter", optionB: "Süpürge - Temizlik", optionC: "Kitap - Okul", optionD: "Boya - Resim", optionE: "Çekiç - Duvar", correctOption: "B" },
    { orderNo: 5, difficulty: "EASY", questionText: "Bir örüntü 3, 6, 12, 24, X, 96 şeklinde devam etmektedir. Buna göre X yerine gelmesi gereken sayı kaçtır?", optionA: "30", optionB: "36", optionC: "42", optionD: "48", optionE: "60", correctOption: "D" },
    { orderNo: 6, difficulty: "EASY", questionText: "20 kişilik bir sınıfta herkes birbiriyle birer kez tokalaşırsa toplam kaç tokalaşma gerçekleşir?", optionA: "190", optionB: "200", optionC: "380", optionD: "400", optionE: "420", correctOption: "A" },
    { orderNo: 7, difficulty: "EASY", questionText: "Bir terzi 3 günde 5 ceket dikebilmektedir. Bu terzi aynı hızla 30 ceketi kaç günde diker?", optionA: "15", optionB: "18", optionC: "20", optionD: "24", optionE: "25", correctOption: "B" },
    { orderNo: 8, difficulty: "EASY", questionText: "Hangi sayının 3 katının 5 fazlası, aynı sayının 5 katının 3 eksiğine eşittir?", optionA: "2", optionB: "3", optionC: "4", optionD: "5", optionE: "6", correctOption: "C" },
    { orderNo: 9, difficulty: "EASY", questionText: "Bir saat her gün 2 dakika geri kalmaktadır. Buna göre bu saat ayarlandıktan kaç gün sonra ilk kez tekrar doğru zamanı gösterir?", optionA: "180", optionB: "360", optionC: "720", optionD: "120", optionE: "240", correctOption: "B" },
    { orderNo: 10, difficulty: "EASY", questionText: "Aşağıdaki kelimelerden hangisi 'Kitap - Kütüphane' ilişkisine benzer bir ilişkiye sahiptir?", optionA: "Asker - Kışla", optionB: "Öğretmen - Okul", optionC: "Araba - Garaj", optionD: "Uçak - Havalimanı", optionE: "İlaç - Eczane", correctOption: "E" },
    { orderNo: 11, difficulty: "EASY", questionText: "Bir havuzu 2 işçi 6 günde bitiriyorsa, aynı kapasitede 3 işçi kaç günde bitirir?", optionA: "4", optionB: "3", optionC: "5", optionD: "2", optionE: "6", correctOption: "A" },
    { orderNo: 12, difficulty: "EASY", questionText: "Aşağıdaki kelimelerden hangisi diğerlerinden farklıdır?", optionA: "Elma", optionB: "Armut", optionC: "Çilek", optionD: "Patlıcan", optionE: "Muz", correctOption: "D" },
    { orderNo: 13, difficulty: "EASY", questionText: "Bir anne 32, kızı ise 8 yaşındadır. Kaç yıl sonra annenin yaşı kızının yaşının 3 katı olur?", optionA: "4", optionB: "3", optionC: "2", optionD: "5", optionE: "6", correctOption: "A" },
    { orderNo: 14, difficulty: "EASY", questionText: "Bir babanın yaşı 40, oğlunun yaşı ise 10'dur. Kaç yıl sonra babanın yaşı oğlunun yaşının 2 katından 10 fazla olur?", optionA: "5", optionB: "10", optionC: "15", optionD: "20", optionE: "25", correctOption: "B" },
    { orderNo: 15, difficulty: "EASY", questionText: "Ardışık 5 tek sayının toplamı 75 olduğuna göre, bu sayıların en büyüğü kaçtır?", optionA: "15", optionB: "17", optionC: "19", optionD: "21", optionE: "23", correctOption: "C" },
    { orderNo: 16, difficulty: "MEDIUM", questionText: "Bir araç gideceği yolun önce 1/3'ünü, sonra kalan yolun 2/5'ini gidiyor. Geriye 180 km yolu kaldığına göre yolun tamamı kaç km'dir?", optionA: "360", optionB: "400", optionC: "450", optionD: "500", optionE: "600", correctOption: "C" },
    { orderNo: 17, difficulty: "MEDIUM", questionText: "A musluğu boş bir havuzu 6 saatte, B musluğu ise 12 saatte doldurmaktadır. Havuzun altındaki C musluğu ise dolu havuzu 8 saatte boşaltmaktadır. Üç musluk aynı anda açılırsa boş havuz kaç saatte dolar?", optionA: "5", optionB: "6", optionC: "8", optionD: "9", optionE: "10", correctOption: "C" },
    { orderNo: 18, difficulty: "MEDIUM", questionText: "Bir sınıftaki öğrenciler sıralara 2'şerli otururlarsa 5 öğrenci ayakta kalıyor, 3'erli otururlarsa 2 sıra boş kalıyor. Sınıftaki öğrenci sayısı kaçtır?", optionA: "21", optionB: "23", optionC: "25", optionD: "27", optionE: "29", correctOption: "D" },
    { orderNo: 19, difficulty: "MEDIUM", questionText: "Yıllık %30 basit faiz oranıyla bankaya yatırılan bir miktar para, kaç ay sonra kendisinin yarısı kadar faiz geliri getirir?", optionA: "12", optionB: "15", optionC: "18", optionD: "20", optionE: "24", correctOption: "D" },
    { orderNo: 20, difficulty: "MEDIUM", questionText: "Bir satıcı bir malı %20 kârla satarken, satış fiyatı üzerinden %10 indirim yapıyor. Satıcının son kâr durumu nedir?", optionA: "%8 kâr", optionB: "%10 kâr", optionC: "%12 kâr", optionD: "%5 kâr", optionE: "Ne kâr ne zarar", correctOption: "A" },
    { orderNo: 21, difficulty: "MEDIUM", questionText: "Aşağıdaki sayı dizisinde soru işareti yerine hangi sayı gelmelidir? 2, 5, 11, 23, 47, ?", optionA: "93", optionB: "95", optionC: "97", optionD: "99", optionE: "101", correctOption: "B" },
    { orderNo: 22, difficulty: "MEDIUM", questionText: "Bir işi 3 usta 8 günde, 4 çırak ise 12 günde bitirebilmektedir. Buna göre, 1 usta ve 2 çırak birlikte bu işi kaç günde bitirir?", optionA: "8", optionB: "10", optionC: "12", optionD: "14", optionE: "16", correctOption: "C" },
    { orderNo: 23, difficulty: "MEDIUM", questionText: "Sözel Mantık: Aslı, Beril, Canan ve Derya adlı dört arkadaşın meslekleri öğretmenlik, doktorluk, mühendislik ve mimarlıktır. Beril doktor değildir. Canan öğretmendir. Aslı mimar veya doktor değildir. Buna göre Derya'nın mesleği nedir?", optionA: "Öğretmen", optionB: "Doktor", optionC: "Mühendis", optionD: "Mimar", optionE: "Belirsiz", correctOption: "B" },
    { orderNo: 24, difficulty: "MEDIUM", questionText: "Aykut'un yaşının 3 katı, Burcu'nun yaşının 2 katına eşittir. 6 yıl sonra Aykut'un yaşının Burcu'nun yaşına oranı 4/5 olacağına göre, Burcu bugün kaç yaşındadır?", optionA: "6", optionB: "9", optionC: "12", optionD: "15", optionE: "18", correctOption: "B" },
    { orderNo: 25, difficulty: "MEDIUM", questionText: "Bir torbada bulunan sarı bilyelerin sayısı kırmızı bilyelerin sayısının 2 katıdır. Torbadan 3 sarı ve 2 kırmızı bilye alındığında sarı bilyelerin sayısı kırmızıların 3 katı oluyor. Başlangıçta torbada kaç bilye vardı?", optionA: "9", optionB: "12", optionC: "15", optionD: "18", optionE: "21", correctOption: "A" },
    { orderNo: 26, difficulty: "MEDIUM", questionText: "240 metrelik bir tren, saatte 72 km hızla giderken 160 metrelik bir tüneli kaç saniyede tamamen geçer?", optionA: "12", optionB: "15", optionC: "18", optionD: "20", optionE: "25", correctOption: "D" },
    { orderNo: 27, difficulty: "MEDIUM", questionText: "Bir gruptaki kişilerin %40'ı Almanca, %50'si İngilizce konuşabilmektedir. Gruptakilerin %20'si ise hiçbir dili konuşamamaktadır. Her iki dili de konuşabilenlerin oranı yüzde kaçtır?", optionA: "%10", optionB: "%15", optionC: "%20", optionD: "%25", optionE: "%30", correctOption: "A" },
    { orderNo: 28, difficulty: "MEDIUM", questionText: "Boyu eninin 3 katı olan dikdörtgen şeklindeki bir bahçenin çevresi 160 metredir. Bahçenin alanı kaç metrekaredir?", optionA: "800", optionB: "1000", optionC: "1200", optionD: "1400", optionE: "1600", correctOption: "C" },
    { orderNo: 29, difficulty: "MEDIUM", questionText: "Aşağıdaki kelimelerden hangisi anlam yönünden diğerlerinden farklıdır?", optionA: "İhtimam", optionB: "Özen", optionC: "Gayret", optionD: "Dikkat", optionE: "Titizlik", correctOption: "C" },
    { orderNo: 30, difficulty: "MEDIUM", questionText: "Hangi sayının karesinin 3 eksiği, aynı sayının 2 katının 5 fazlasına eşittir? (Pozitif değer)", optionA: "3", optionB: "4", optionC: "5", optionD: "6", optionE: "7", correctOption: "B" },
    { orderNo: 31, difficulty: "MEDIUM", questionText: "Bir kırtasiyeci elindeki kalemlerin tanesini 5 TL'den satarsa 30 TL zarar, 8 TL'den satarsa 60 TL kâr elde ediyor. Kırtasiyecinin elinde kaç kalem vardır?", optionA: "20", optionB: "25", optionC: "30", optionD: "35", optionE: "40", correctOption: "C" },
    { orderNo: 32, difficulty: "MEDIUM", questionText: "Bir sınavda 4 yanlış 1 doğruyu götürmektedir. 80 sorunun sorulduğu sınavda tüm soruları yanıtlayan bir öğrencinin net sayısı 45 olduğuna göre, kaç soruyu doğru yanıtlamıştır?", optionA: "50", optionB: "52", optionC: "55", optionD: "58", optionE: "60", correctOption: "B" },
    { orderNo: 33, difficulty: "MEDIUM", questionText: "Alp, Buse ve Can'ın ağırlıkları toplamı 180 kg'dır. Alp Buse'den 10 kg ağır, Can ise Alp'ten 5 kg hafiftir. Alp'in ağırlığı kaç kg'dır?", optionA: "55", optionB: "60", optionC: "65", optionD: "70", optionE: "75", correctOption: "C" },
    { orderNo: 34, difficulty: "MEDIUM", questionText: "Bir kutudaki topların %30'u mavi, geri kalanı ise kırmızıdır. Kutudan 10 kırmızı top alınıp yerine 10 mavi top konulduğunda mavi topların oranı %40 oluyor. Başlangıçta kutuda kaç top vardı?", optionA: "80", optionB: "100", optionC: "120", optionD: "150", optionE: "200", correctOption: "B" },
    { orderNo: 35, difficulty: "MEDIUM", questionText: "Sayısal Mantık: Bir adımda 2 birim ileri, 1 birim geri giden bir karınca toplam 28 adım atmıştır. Karınca başlangıç noktasından kaç birim uzaklaşmıştır?", optionA: "8", optionB: "10", optionC: "12", optionD: "14", optionE: "16", correctOption: "B" },
    { orderNo: 36, difficulty: "HARD", questionText: "Bir torbada 4 kırmızı, 6 mavi bilye vardır. Geri atılmaksızın çekilen iki bilyenin ikisinin de kırmızı olma olasılığı nedir?", optionA: "2/15", optionB: "4/15", optionC: "6/15", optionD: "8/15", optionE: "3/15", correctOption: "A" },
    { orderNo: 37, difficulty: "HARD", questionText: "Sözel Mantık: Ahmet, Burak, Cem, Deniz bir sırada oturmaktadırlar. Deniz, Cem'in hemen sağında; Ahmet ise Burak'ın solundadır. Ahmet en solda olmadığına göre, en solda kim oturuyor?", optionA: "Cem", optionB: "Deniz", optionC: "Burak", optionD: "Ahmet", optionE: "Belirsiz", correctOption: "A" },
    { orderNo: 38, difficulty: "HARD", questionText: "Bir koşuda, A yarışı B'nin 10 metre önünde, B ise C'nin 15 metre önünde bitirmiştir. A yarışı bitirdiğinde C'nin yarışı bitirmesine 24 metre kaldığına göre, yarış pistinin toplam uzunluğu kaç metredir? (Koşucuların hızları sabittir.)", optionA: "120", optionB: "150", optionC: "180", optionD: "200", optionE: "240", correctOption: "B" },
    { orderNo: 39, difficulty: "HARD", questionText: "Bir gruptaki insanların %70'i kahve, %60'ı çay içmektedir. Gruptakilerin en az %X'i ve en çok %Y'si hem kahve hem çay içtiğine göre, X + Y toplamı kaçtır? (Grupta çay veya kahve içmeyen kimse bulunmamaktadır.)", optionA: "30", optionB: "60", optionC: "90", optionD: "100", optionE: "110", correctOption: "C" },
    { orderNo: 40, difficulty: "HARD", questionText: "Saat tam 12:00'de akrep ile yelkovan üst üstedir. Akrep ile yelkovanın ilk kez tekrar üst üste gelmesi için kaç dakika geçmelidir?", optionA: "60", optionB: "65", optionC: "65 tam 5/11", optionD: "66", optionE: "70", correctOption: "C" },
    { orderNo: 41, difficulty: "HARD", questionText: "Sözel Mantık: Bir iş yerinde A, B, C, D, E kişileri hafta içi günlerde (Pazartesi'den Cuma'ya) birer gün nöbet tutacaktır. A, B'den hemen önceki gün nöbet tutacaktır. C ve D kişilerinin nöbet günleri ardışık değildir. E kişisi Salı günü nöbet tuttuğuna göre, aşağıdakilerden hangisi kesinlikle doğrudur?", optionA: "A kişisi Çarşamba veya Perşembe günü nöbet tutmaktadır.", optionB: "C kişisi Pazartesi günü nöbet tutmaktadır.", optionC: "B kişisi Cuma günü nöbet tutmaktadır.", optionD: "D kişisi Çarşamba günü nöbet tutmaktadır.", optionE: "A kişisi Pazartesi günü nöbet tutmaktadır.", correctOption: "A" },
    { orderNo: 42, difficulty: "HARD", questionText: "20 musluk boş bir havuzu 12 saatte doldurmaktadır. Muslukların su akıtma kapasitesi %20 oranında azaltılır ve musluk sayısı 15'e düşürülürse, aynı boş havuz kaç saatte dolar?", optionA: "15", optionB: "18", optionC: "20", optionD: "22", optionE: "24", correctOption: "C" },
    { orderNo: 43, difficulty: "HARD", questionText: "x ve y tam sayılar olmak üzere, |x - 3| + |2y + 4| = 1 eşitliğini sağlayan kaç farklı (x, y) sıralı ikilisi vardır?", optionA: "2", optionB: "4", optionC: "6", optionD: "8", optionE: "10", correctOption: "A" },
    { orderNo: 44, difficulty: "HARD", questionText: "Bir gruptaki kişilerin yaş ortalaması 24'tür. Bu gruba yaş ortalaması 30 olan 6 kişi katıldığında grubun yeni yaş ortalaması 26 olduğuna göre, başlangıçta grupta kaç kişi vardı?", optionA: "8", optionB: "10", optionC: "12", optionD: "14", optionE: "16", correctOption: "C" },
    { orderNo: 45, difficulty: "HARD", questionText: "Bir kutudaki kırmızı bilyelerin sayısı, mavi bilyelerin sayısının 3 katıdır. Kutudan her gün 3 kırmızı ve 2 mavi bilye alınıyor. Mavi bilyeler bittiğinde kutuda 30 kırmızı bilye kaldığına göre, başlangıçta kutuda toplam kaç bilye vardı?", optionA: "40", optionB: "60", optionC: "80", optionD: "100", optionE: "120", correctOption: "C" },
    { orderNo: 46, difficulty: "HARD", questionText: "Sayısal Mantık: F(1) = 2 ve F(n) = F(n-1) + 2n - 1 (n > 1) bağıntısıyla tanımlanan bir F fonksiyonu için F(10) değeri kaçtır?", optionA: "92", optionB: "101", optionC: "110", optionD: "121", optionE: "132", correctOption: "B" },
    { orderNo: 47, difficulty: "HARD", questionText: "A, B ve C sıfırdan farklı rakamlar olmak üzere, A = B + 2 ve B = C - 3 koşulunu sağlayan 3 basamaklı kaç farklı ABC doğal sayısı yazılabilir?", optionA: "4", optionB: "5", optionC: "6", optionD: "7", optionE: "8", correctOption: "C" },
    { orderNo: 48, difficulty: "HARD", questionText: "Bir işi; A işçisi tek başına 12 günde, B işçisi tek başına 18 günde bitirebilmektedir. İkisi birlikte işe başladıktan 3 gün sonra A işçisi işi bırakıyor. Kalan işi B işçisi tek başına kaç günde tamamlar?", optionA: "8 tam 1/2", optionB: "9 tam 1/2", optionC: "10 tam 1/2", optionD: "11 tam 1/2", optionE: "12", correctOption: "C" },
    { orderNo: 49, difficulty: "HARD", questionText: "Bir sınıftaki öğrencilerin %60'ı matematik dersinden, %50'si fizik dersinden başarılı olmuştur. Her iki dersten de başarısız olanların sayısı, sınıfın %15'i olduğuna göre; sadece matematik dersinden başarılı olanlar, sınıfın yüzde kaçıdır?", optionA: "25", optionB: "30", optionC: "35", optionD: "40", optionE: "45", correctOption: "C" },
    { orderNo: 50, difficulty: "HARD", questionText: "Sözel Mantık: Bir otoparkta A, B, C, D, E marka 5 araç yan yana park edilmiştir. B aracı, A aracının hemen sağındadır. C ve D araçları yan yana değildir. E aracı en solda olduğuna göre, A aracı soldan kaçıncı sırada olabilir?", optionA: "Yalnız 2", optionB: "Yalnız 3", optionC: "2 veya 3", optionD: "3 veya 4", optionE: "2, 3 veya 4", correctOption: "B" }
  ];
  return questions;
}
async function main() {
  const tenant = await prisma.tenant.findFirst();
  if (!tenant) {
    console.error("Lütfen önce veritabanında bir Tenant (şirket) oluşturun.");
    return;
  }
  const tenantId = tenant.id;
  console.log(`Hedef Tenant ID: ${tenantId}`);

  const exams = [
    { title: "İngilizce Sınavı", type: "ENGLISH" },
    { title: "Almanca Sınavı", type: "GERMAN" },
    { title: "Genel Kültür Sınavı", type: "GENERAL_KNOWLEDGE" },
    { title: "Genel Yetenek Sınavı", type: "GENERAL_ABILITY" }
  ];

  for (const e of exams) {
    let exam = await prisma.exam.findFirst({
      where: { tenantId, type: e.type }
    });

    if (!exam) {
      exam = await prisma.exam.create({
        data: {
          tenantId,
          title: e.title,
          type: e.type,
          maxDuration: 50,
          maxScore: 100,
          isActive: true
        }
      });
      console.log(`Yeni sınav oluşturuldu: ${e.title}`);
    } else {
      console.log(`Mevcut sınav güncelleniyor: ${e.title}`);
      await prisma.examQuestion.deleteMany({ where: { examId: exam.id } });
    }

    let questionsToAdd = [];
    if (e.type === "ENGLISH") questionsToAdd = getEnglishQuestions();
    else if (e.type === "GERMAN") questionsToAdd = getGermanQuestions();
    else if (e.type === "GENERAL_KNOWLEDGE") questionsToAdd = getGkQuestions();
    else if (e.type === "GENERAL_ABILITY") questionsToAdd = getGyQuestions();

    for (const q of questionsToAdd) {
      await prisma.examQuestion.create({
        data: {
          examId: exam.id,
          questionText: q.questionText,
          paragraphText: q.paragraphText || null,
          optionA: q.optionA,
          optionB: q.optionB,
          optionC: q.optionC,
          optionD: q.optionD,
          optionE: q.optionE,
          correctOption: q.correctOption,
          difficulty: q.difficulty,
          orderNo: q.orderNo
        }
      });
    }
    console.log(`${e.title} için ${questionsToAdd.length} soru başarıyla eklendi.`);
  }

  console.log("Tüm sınavlar ve 200 adet soru başarıyla veritabanına tohumlandı.");
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
