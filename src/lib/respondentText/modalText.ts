// Text for the Help and Exit modals shown during an interview.
//
// Owned by the frontend (there is no i18n framework in this repo). Select the
// right language with `getModalText(lang, models, contactEmail)`; unknown
// languages fall back to English. The languages are those in
// `lang.ts`. The contact email is the deployment's own
// (`/api/instance`), and the underlying model name(s) are interpolated from
// `InterviewConfig.models` (the backend returns at least one).

import { type Lang, toLang } from './lang';

export interface ModalText {
	help_title: string;
	help_text: string;
	exit_title: string;
	exit_text: string;
	exit_button: string;
}

// Model identifiers can be namespaced, e.g. "openrouter:google/gemma-4-26b-a4b-it".
// Respondents should only see the final segment ("gemma-4-26b-a4b-it").
function displayModel(model: string): string {
	return model.split('/').pop() ?? model;
}

function modelList(models: string[]): string {
	// Sort by display name so the pills render in a stable order — the backend
	// sources these from a set, whose iteration order is not guaranteed.
	const items = models
		.map(displayModel)
		.sort((a, b) => a.localeCompare(b))
		.map((m) => `<li><code>${m}</code></li>`)
		.join('');
	return `<ul class="model-list">${items}</ul>`;
}

// The paragraph explaining the LLM, followed by a list of the model(s) in use.
// Per language: the base explanation, then the intro sentence (with a
// singular/plural noun) that precedes the model list. The naming section is
// only added when we actually know the models, so the copy still reads
// correctly before the backend `models` field is populated.
const MODEL_SECTION: Record<
	Lang,
	{ base: string; intro: (noun: string) => string; noun: [one: string, many: string] }
> = {
	EN: {
		base: 'To conduct this interview we use a large language model that generates questions based on our instructions and the ongoing conversation. Such models also depend on the data they were originally trained on and on the specific architecture employed.',
		intro: (noun) => `For this interview we have chosen ${noun}:`,
		noun: ['the following language model', 'the following language models']
	},
	DA: {
		base: 'Til at gennemføre dette interview anvender vi en stor sprogmodel, der genererer spørgsmål på baggrund af vores instruktioner og samtalen. Sådanne modeller afhænger desuden af de data, de oprindeligt er trænet på, samt den specifikke arkitektur, der er anvendt.',
		intro: (noun) => `Til dette interview har vi valgt ${noun}:`,
		noun: ['følgende sprogmodel', 'følgende sprogmodeller']
	},
	DE: {
		base: 'Zur Durchführung dieses Interviews verwenden wir ein großes Sprachmodell, das Fragen auf Grundlage unserer Anweisungen und des laufenden Gesprächs generiert. Solche Modelle hängen zudem von den Daten ab, mit denen sie ursprünglich trainiert wurden, sowie von der konkret verwendeten Architektur.',
		intro: (noun) => `Für dieses Interview haben wir ${noun} gewählt:`,
		noun: ['das folgende Sprachmodell', 'die folgenden Sprachmodelle']
	},
	ES: {
		base: 'Para llevar a cabo esta entrevista utilizamos un gran modelo de lenguaje que genera preguntas a partir de nuestras instrucciones y de la conversación en curso. Estos modelos también dependen de los datos con los que fueron entrenados originalmente y de la arquitectura específica empleada.',
		intro: (noun) => `Para esta entrevista hemos elegido ${noun}:`,
		noun: ['el siguiente modelo de lenguaje', 'los siguientes modelos de lenguaje']
	},
	FR: {
		base: "Pour mener cet entretien, nous utilisons un grand modèle de langage qui génère des questions à partir de nos instructions et de la conversation en cours. De tels modèles dépendent également des données sur lesquelles ils ont été initialement entraînés ainsi que de l'architecture spécifique employée.",
		intro: (noun) => `Pour cet entretien, nous avons choisi ${noun} :`,
		noun: ['le modèle de langage suivant', 'les modèles de langage suivants']
	},
	AR: {
		base: 'لإجراء هذه المقابلة نستخدم نموذجًا لغويًا كبيرًا يولّد الأسئلة بناءً على تعليماتنا وعلى المحادثة الجارية. وتعتمد هذه النماذج أيضًا على البيانات التي دُرّبت عليها في الأصل وعلى البنية المحددة المستخدمة.',
		intro: (noun) => `لهذه المقابلة اخترنا ${noun}:`,
		noun: ['النموذج اللغوي التالي', 'النماذج اللغوية التالية']
	},
	SW: {
		base: 'Ili kuendesha mahojiano haya tunatumia modeli kubwa ya lugha inayotunga maswali kulingana na maelekezo yetu na mazungumzo yanayoendelea. Modeli kama hizi pia hutegemea data zilizotumika kuzifunza awali pamoja na muundo mahususi uliotumika.',
		intro: (noun) => `Kwa mahojiano haya tumechagua ${noun}:`,
		noun: ['modeli ya lugha ifuatayo', 'modeli za lugha zifuatazo']
	},
	RW: {
		base: "Kugira ngo dukore iki kiganiro, dukoresha modeli nini y'ururimi itegura ibibazo ishingiye ku mabwiriza yacu no ku kiganiro kirimo kuba. Modeli nk'izo kandi ziterwa n'amakuru zatorejweho mbere ndetse n'imiterere yihariye yazo.",
		intro: (noun) => `Kuri iki kiganiro twahisemo ${noun}:`,
		noun: ["modeli y'ururimi ikurikira", "modeli z'ururimi zikurikira"]
	},
	HT: {
		base: 'Pou nou fè entèvyou sa a, nou itilize yon gwo modèl lang ki kreye kesyon yo selon enstriksyon nou yo ak konvèsasyon k ap fèt la. Modèl sa yo depann tou de done yo te itilize pou antrene yo okòmansman ak de achitekti espesifik yo itilize a.',
		intro: (noun) => `Pou entèvyou sa a, nou chwazi ${noun}:`,
		noun: ['modèl lang sa a', 'modèl lang sa yo']
	},
	PT: {
		base: 'Para realizar esta entrevista, utilizamos um grande modelo de linguagem que gera perguntas com base nas nossas instruções e na conversa em curso. Estes modelos dependem também dos dados com que foram originalmente treinados e da arquitetura específica utilizada.',
		intro: (noun) => `Para esta entrevista, escolhemos ${noun}:`,
		noun: ['o seguinte modelo de linguagem', 'os seguintes modelos de linguagem']
	},
	ID: {
		base: 'Untuk melakukan wawancara ini, kami menggunakan model bahasa besar yang menghasilkan pertanyaan berdasarkan instruksi kami dan percakapan yang sedang berlangsung. Model semacam ini juga bergantung pada data yang awalnya digunakan untuk melatihnya serta pada arsitektur khusus yang digunakan.',
		intro: (noun) => `Untuk wawancara ini, kami memilih ${noun}:`,
		noun: ['model bahasa berikut', 'model-model bahasa berikut']
	}
};

function modelSection(models: string[], lang: Lang): string {
	const { base, intro, noun } = MODEL_SECTION[lang];
	if (models.length === 0) return `<p>${base}</p>`;
	const n = models.length > 1 ? noun[1] : noun[0];
	return `<p>${base} ${intro(n)}</p>${modelList(models)}`;
}

// The help text's closing paragraph, pointing respondents at whoever runs this
// deployment.
const CONTACT: Record<Lang, (email: string) => string> = {
	EN: (email) =>
		`<p>If you have any questions, corrections or concerns regarding the AI interviewer, please contact us at <a href="mailto:${email}">${email}</a>.</p>`,
	DA: (email) =>
		`<p>Hvis du har spørgsmål, rettelser eller bekymringer vedrørende AI-intervieweren, bedes du kontakte os på <a href="mailto:${email}">${email}</a>.</p>`,
	DE: (email) =>
		`<p>Wenn Sie Fragen, Korrekturen oder Bedenken bezüglich des KI-Interviewers haben, kontaktieren Sie uns bitte unter <a href="mailto:${email}">${email}</a>.</p>`,
	ES: (email) =>
		`<p>Si tienes preguntas, correcciones o inquietudes sobre el entrevistador de IA, ponte en contacto con nosotros en <a href="mailto:${email}">${email}</a>.</p>`,
	FR: (email) =>
		`<p>Si vous avez des questions, des corrections ou des préoccupations concernant l'intervieweur IA, veuillez nous contacter à <a href="mailto:${email}">${email}</a>.</p>`,
	AR: (email) =>
		`<p>إذا كانت لديك أي أسئلة أو تصحيحات أو مخاوف بشأن المحاور بالذكاء الاصطناعي، يُرجى التواصل معنا عبر <a href="mailto:${email}">${email}</a>.</p>`,
	SW: (email) =>
		`<p>Ikiwa una maswali, masahihisho au wasiwasi wowote kuhusu mhoji wa AI, tafadhali wasiliana nasi kupitia <a href="mailto:${email}">${email}</a>.</p>`,
	RW: (email) =>
		`<p>Niba ufite ibibazo, ibikosorwa cyangwa impungenge ku byerekeye ikiganiro gikorwa na AI, twandikire kuri <a href="mailto:${email}">${email}</a>.</p>`,
	HT: (email) =>
		`<p>Si ou gen nenpòt kesyon, koreksyon oswa enkyetid sou sistèm AI ki fè entèvyou a, tanpri kontakte nou nan <a href="mailto:${email}">${email}</a>.</p>`,
	PT: (email) =>
		`<p>Se tiver dúvidas, correções ou preocupações relativamente ao entrevistador de IA, escreva-nos para <a href="mailto:${email}">${email}</a>.</p>`,
	ID: (email) =>
		`<p>Jika Anda memiliki pertanyaan, koreksi, atau kekhawatiran terkait pewawancara AI, silakan hubungi kami di <a href="mailto:${email}">${email}</a>.</p>`
};

// Per-language modal copy. `help_text` receives the model section and the
// contact paragraph, in that order, after the instructions.
const MODAL: Record<Lang, (modelHtml: string, contactHtml: string) => ModalText> = {
	EN: (modelHtml, contactHtml) => ({
		help_title: 'Help',
		help_text: [
			'<p>You answer each question by typing your response in the text box and pressing the "Send" button, or by using the keyboard shortcut shown next to it.</p>',
			'<p>If you would like to skip a question, hover over the interviewer\'s question (or tap it on a phone or tablet) and click the "Skip" button that appears.</p>',
			'<p>If a question seems inappropriate, offensive or irrelevant, you can report it: hover over or tap the question and click the flag button. You can tell us what is wrong, and you will then be offered the chance to skip it.</p>',
			'<p>You can pause the interview and continue at a later time — your answers are saved automatically. If you want to end the interview permanently, click the exit button in the bottom left-hand corner.</p>',
			modelHtml,
			contactHtml
		].join(''),
		exit_title: 'Exit interview',
		exit_text: [
			'<p>Are you sure you want to exit the interview?</p>',
			'<p>Your answers so far have already been recorded.</p>',
			'<p>If you exit now, you will no longer be able to continue the interview at a later time.</p>'
		].join(''),
		exit_button: 'Exit'
	}),
	DA: (modelHtml, contactHtml) => ({
		help_title: 'Hjælp',
		help_text: [
			'<p>Du svarer på hvert spørgsmål ved at skrive dit svar i tekstboksen og trykke på "Send"-knappen eller ved at bruge den viste tastaturgenvej.</p>',
			'<p>Hvis du ønsker at springe et spørgsmål over, holder du musen over interviewerens spørgsmål (eller trykker på det på en telefon eller tablet) og klikker på "Spring over"-knappen, der kommer frem.</p>',
			'<p>Hvis et spørgsmål virker upassende, krænkende eller irrelevant, kan du rapportere det: hold musen over spørgsmålet eller tryk på det, og klik på flag-knappen. Du kan fortælle os, hvad der er galt, og derefter får du tilbudt at springe spørgsmålet over.</p>',
			'<p>Du kan sætte interviewet på pause og fortsætte på et senere tidspunkt — dine svar gemmes automatisk. Hvis du ønsker at afslutte interviewet permanent, kan du klikke på afslut-knappen i nederste venstre hjørne.</p>',
			modelHtml,
			contactHtml
		].join(''),
		exit_title: 'Afslut interview',
		exit_text: [
			'<p>Er du sikker på, at du vil afslutte interviewet?</p>',
			'<p>De svar, du har givet indtil nu, er allerede gemt.</p>',
			'<p>Hvis du afslutter nu, vil det ikke længere være muligt at fortsætte interviewet på et senere tidspunkt.</p>'
		].join(''),
		exit_button: 'Afslut'
	}),
	DE: (modelHtml, contactHtml) => ({
		help_title: 'Hilfe',
		help_text: [
			'<p>Sie beantworten jede Frage, indem Sie Ihre Antwort in das Textfeld eingeben und auf die Schaltfläche „Senden“ klicken oder das daneben angezeigte Tastaturkürzel verwenden.</p>',
			'<p>Wenn Sie eine Frage überspringen möchten, bewegen Sie den Mauszeiger über die Frage des Interviewers (oder tippen Sie auf einem Smartphone oder Tablet darauf) und klicken Sie auf die erscheinende Schaltfläche „Überspringen“.</p>',
			'<p>Wenn eine Frage unangemessen, beleidigend oder irrelevant erscheint, können Sie sie melden: bewegen Sie den Mauszeiger über die Frage oder tippen Sie darauf, und klicken Sie auf die Flaggen-Schaltfläche. Sie können uns mitteilen, was falsch ist, und erhalten anschließend die Möglichkeit, die Frage zu überspringen.</p>',
			'<p>Sie können das Interview pausieren und zu einem späteren Zeitpunkt fortsetzen – Ihre Antworten werden automatisch gespeichert. Wenn Sie das Interview endgültig beenden möchten, klicken Sie auf die Beenden-Schaltfläche unten links.</p>',
			modelHtml,
			contactHtml
		].join(''),
		exit_title: 'Interview beenden',
		exit_text: [
			'<p>Sind Sie sicher, dass Sie das Interview beenden möchten?</p>',
			'<p>Ihre bisherigen Antworten wurden bereits gespeichert.</p>',
			'<p>Wenn Sie jetzt beenden, können Sie das Interview zu einem späteren Zeitpunkt nicht mehr fortsetzen.</p>'
		].join(''),
		exit_button: 'Beenden'
	}),
	ES: (modelHtml, contactHtml) => ({
		help_title: 'Ayuda',
		help_text: [
			'<p>Respondes a cada pregunta escribiendo tu respuesta en el cuadro de texto y pulsando el botón «Enviar», o utilizando el atajo de teclado que se muestra al lado.</p>',
			'<p>Si deseas omitir una pregunta, coloca el cursor sobre la pregunta del entrevistador (o tócala en un móvil o tableta) y haz clic en el botón «Omitir» que aparece.</p>',
			'<p>Si una pregunta te parece inapropiada, ofensiva o irrelevante, puedes denunciarla: coloca el cursor sobre la pregunta o tócala y haz clic en el botón de la bandera. Podrás contarnos qué le pasa y después se te ofrecerá la posibilidad de omitirla.</p>',
			'<p>Puedes pausar la entrevista y continuar más tarde: tus respuestas se guardan automáticamente. Si quieres finalizar la entrevista de forma permanente, haz clic en el botón de salida en la esquina inferior izquierda.</p>',
			modelHtml,
			contactHtml
		].join(''),
		exit_title: 'Salir de la entrevista',
		exit_text: [
			'<p>¿Seguro que quieres salir de la entrevista?</p>',
			'<p>Tus respuestas hasta ahora ya se han guardado.</p>',
			'<p>Si sales ahora, ya no podrás continuar la entrevista más adelante.</p>'
		].join(''),
		exit_button: 'Salir'
	}),
	FR: (modelHtml, contactHtml) => ({
		help_title: 'Aide',
		help_text: [
			'<p>Vous répondez à chaque question en saisissant votre réponse dans la zone de texte et en cliquant sur le bouton « Envoyer », ou en utilisant le raccourci clavier affiché à côté.</p>',
			"<p>Si vous souhaitez passer une question, survolez la question de l'intervieweur avec la souris (ou touchez-la sur un téléphone ou une tablette) et cliquez sur le bouton « Passer » qui apparaît.</p>",
			'<p>Si une question vous semble inappropriée, offensante ou hors sujet, vous pouvez la signaler : survolez la question ou touchez-la, puis cliquez sur le bouton en forme de drapeau. Vous pourrez nous dire ce qui ne va pas, puis il vous sera proposé de passer la question.</p>',
			"<p>Vous pouvez mettre l'entretien en pause et le reprendre ultérieurement — vos réponses sont enregistrées automatiquement. Si vous souhaitez mettre fin définitivement à l'entretien, cliquez sur le bouton de sortie en bas à gauche.</p>",
			modelHtml,
			contactHtml
		].join(''),
		exit_title: "Quitter l'entretien",
		exit_text: [
			"<p>Voulez-vous vraiment quitter l'entretien ?</p>",
			'<p>Vos réponses jusqu’à présent ont déjà été enregistrées.</p>',
			"<p>Si vous quittez maintenant, vous ne pourrez plus reprendre l'entretien ultérieurement.</p>"
		].join(''),
		exit_button: 'Quitter'
	}),
	AR: (modelHtml, contactHtml) => ({
		help_title: 'المساعدة',
		help_text: [
			'<p>يمكنك الإجابة عن كل سؤال بكتابة إجابتك في مربع النص ثم الضغط على زر «إرسال»، أو باستخدام اختصار لوحة المفاتيح الظاهر بجانبه.</p>',
			'<p>إذا أردت تخطي سؤال، فمرّر مؤشر الفأرة فوق سؤال المحاور (أو اضغط عليه في الهاتف أو الجهاز اللوحي) ثم انقر على زر «تخطي» الذي يظهر.</p>',
			'<p>إذا بدا لك سؤال غير لائق أو مسيء أو غير ذي صلة، يمكنك الإبلاغ عنه: مرّر المؤشر فوق السؤال أو اضغط عليه، ثم انقر على زر العلم. يمكنك إخبارنا بالمشكلة، وبعد ذلك ستُتاح لك إمكانية تخطيه.</p>',
			'<p>يمكنك إيقاف المقابلة مؤقتًا ومتابعتها في وقت لاحق — تُحفظ إجاباتك تلقائيًا. إذا أردت إنهاء المقابلة نهائيًا، فانقر على زر الخروج في الزاوية السفلية اليمنى.</p>',
			modelHtml,
			contactHtml
		].join(''),
		exit_title: 'الخروج من المقابلة',
		exit_text: [
			'<p>هل أنت متأكد من رغبتك في الخروج من المقابلة؟</p>',
			'<p>تم حفظ إجاباتك حتى الآن.</p>',
			'<p>إذا خرجت الآن، فلن تتمكن من متابعة المقابلة في وقت لاحق.</p>'
		].join(''),
		exit_button: 'خروج'
	}),
	SW: (modelHtml, contactHtml) => ({
		help_title: 'Msaada',
		help_text: [
			'<p>Unajibu kila swali kwa kuandika jibu lako kwenye kisanduku cha maandishi na kubonyeza kitufe cha "Tuma", au kwa kutumia njia ya mkato ya kibodi inayoonyeshwa kando yake.</p>',
			'<p>Ikiwa ungependa kuruka swali, peleka kiashiria cha kipanya juu ya swali la mhoji (au liguse kwenye simu au kompyuta kibao) kisha bofya kitufe cha "Ruka" kinachotokea.</p>',
			'<p>Ikiwa swali linaonekana kuwa lisilofaa, la kuudhi au lisilohusika, unaweza kuliripoti: peleka kiashiria juu ya swali au uliguse, kisha bofya kitufe cha bendera. Unaweza kutueleza tatizo ni nini, kisha utapewa nafasi ya kuliruka.</p>',
			'<p>Unaweza kusitisha mahojiano na kuendelea baadaye — majibu yako huhifadhiwa kiotomatiki. Ikiwa unataka kumaliza mahojiano kabisa, bofya kitufe cha kutoka kilicho kwenye kona ya chini kushoto.</p>',
			modelHtml,
			contactHtml
		].join(''),
		exit_title: 'Toka kwenye mahojiano',
		exit_text: [
			'<p>Je, una uhakika unataka kutoka kwenye mahojiano?</p>',
			'<p>Majibu yako hadi sasa yameshahifadhiwa.</p>',
			'<p>Ukitoka sasa, hutaweza tena kuendelea na mahojiano baadaye.</p>'
		].join(''),
		exit_button: 'Toka'
	}),
	RW: (modelHtml, contactHtml) => ({
		help_title: 'Ubufasha',
		help_text: [
			'<p>Usubiza buri kibazo wandika igisubizo cyawe mu kazu k\'inyandiko hanyuma ukanda kuri buto ya "Ohereza", cyangwa ukoresheje uburyo bwihuse bwa mwandikisho bugaragara iruhande rwayo.</p>',
			'<p>Niba wifuza gusimbuka ikibazo, shyira imbeba ku kibazo (cyangwa ugikoreho kuri telefoni cyangwa tablet) hanyuma ukande kuri buto ya "Simbuka" igaragara.</p>',
			"<p>Niba ikibazo gisa n'aho kidakwiye, gitukana cyangwa kidafite aho gihuriye n'ingingo, ushobora kukimenyekanisha: shyira imbeba ku kibazo cyangwa ugikoreho, hanyuma ukande kuri buto y'ibendera. Ushobora kutubwira ikitagenda neza, hanyuma uzahabwa amahirwe yo kugisimbuka.</p>",
			"<p>Ushobora guhagarika ikiganiro by'agateganyo ukazakomeza nyuma — ibisubizo byawe bibikwa mu buryo bwikora. Niba ushaka gusoza ikiganiro burundu, kanda kuri buto yo gusohoka iri mu nguni yo hasi ibumoso.</p>",
			modelHtml,
			contactHtml
		].join(''),
		exit_title: 'Sohoka mu kiganiro',
		exit_text: [
			'<p>Uzi neza ko ushaka gusohoka mu kiganiro?</p>',
			'<p>Ibisubizo watanze kugeza ubu byamaze kubikwa.</p>',
			'<p>Nusohoka ubu, ntuzongera gushobora gukomeza ikiganiro nyuma.</p>'
		].join(''),
		exit_button: 'Sohoka'
	}),
	HT: (modelHtml, contactHtml) => ({
		help_title: 'Èd',
		help_text: [
			'<p>Ou reponn chak kesyon lè w ekri repons ou nan bwat tèks la epi w peze bouton "Voye" a, oswa lè w itilize rakousi klavye ki parèt bò kote l la.</p>',
			'<p>Si ou vle sote yon kesyon, mete sourit la sou kesyon an (oswa touche l sou yon telefòn oswa yon tablèt) epi klike sou bouton "Sote" ki parèt la.</p>',
			'<p>Si yon kesyon sanble pa apwopriye, ofansan oswa pa gen rapò, ou ka siyale l: mete sourit la sou kesyon an oswa touche l, epi klike sou bouton drapo a. Ou ka di nou sa ki pa bon, epi apre sa n ap ofri w chans pou w sote l.</p>',
			'<p>Ou ka kanpe entèvyou a pou yon ti tan epi kontinye pita — repons ou yo anrejistre otomatikman. Si ou vle fini entèvyou a nèt, klike sou bouton sòti a nan kwen anba agoch la.</p>',
			modelHtml,
			contactHtml
		].join(''),
		exit_title: 'Sòti nan entèvyou a',
		exit_text: [
			'<p>Èske ou sèten ou vle sòti nan entèvyou a?</p>',
			'<p>Repons ou bay jiska prezan yo deja anrejistre.</p>',
			'<p>Si ou sòti kounye a, ou p ap ka kontinye entèvyou a pita.</p>'
		].join(''),
		exit_button: 'Sòti'
	}),
	PT: (modelHtml, contactHtml) => ({
		help_title: 'Ajuda',
		help_text: [
			'<p>Para responder a cada pergunta, escreva a sua resposta na caixa de texto e clique no botão "Enviar", ou use o atalho de teclado indicado ao lado.</p>',
			'<p>Para passar uma pergunta, coloque o cursor sobre a pergunta do entrevistador (ou toque nela num telefone ou tablet) e clique no botão "Passar" que aparece.</p>',
			'<p>Se uma pergunta lhe parecer inapropriada, ofensiva ou irrelevante, pode denunciá-la: coloque o cursor sobre a pergunta ou toque nela e clique no botão da bandeira. Pode dizer-nos o que está errado e, em seguida, terá a opção de passar a pergunta.</p>',
			'<p>Pode pausar a entrevista e continuar mais tarde — as suas respostas são guardadas automaticamente. Se quiser terminar a entrevista definitivamente, clique no botão de saída no canto inferior esquerdo.</p>',
			modelHtml,
			contactHtml
		].join(''),
		exit_title: 'Sair da entrevista',
		exit_text: [
			'<p>Deseja mesmo sair da entrevista?</p>',
			'<p>As respostas que deu até agora já foram guardadas.</p>',
			'<p>Se sair agora, não poderá continuar a entrevista mais tarde.</p>'
		].join(''),
		exit_button: 'Sair'
	}),
	ID: (modelHtml, contactHtml) => ({
		help_title: 'Bantuan',
		help_text: [
			'<p>Jawab setiap pertanyaan dengan mengetik jawaban Anda di kotak teks lalu menekan tombol "Kirim", atau dengan pintasan keyboard yang ditampilkan di sebelahnya.</p>',
			'<p>Jika Anda ingin melewati sebuah pertanyaan, arahkan kursor ke pertanyaan pewawancara (atau ketuk pertanyaan itu di ponsel atau tablet) lalu klik tombol "Lewati" yang muncul.</p>',
			'<p>Jika sebuah pertanyaan terasa tidak pantas, menyinggung, atau tidak relevan, Anda dapat melaporkannya: arahkan kursor ke pertanyaan itu atau ketuk pertanyaannya, lalu klik tombol bendera. Anda dapat memberi tahu kami apa yang salah, lalu Anda akan diberi pilihan untuk melewatinya.</p>',
			'<p>Anda dapat menjeda wawancara dan melanjutkannya nanti — jawaban Anda tersimpan secara otomatis. Jika Anda ingin mengakhiri wawancara sepenuhnya, klik tombol keluar di pojok kiri bawah.</p>',
			modelHtml,
			contactHtml
		].join(''),
		exit_title: 'Keluar dari wawancara',
		exit_text: [
			'<p>Apakah Anda yakin ingin keluar dari wawancara?</p>',
			'<p>Jawaban Anda sejauh ini sudah tersimpan.</p>',
			'<p>Jika Anda keluar sekarang, Anda tidak dapat lagi melanjutkan wawancara ini di lain waktu.</p>'
		].join(''),
		exit_button: 'Keluar'
	})
};

export function getModalText(
	lang: string | undefined,
	models: string[] = [],
	contactEmail: string | null = null
): ModalText {
	const l = toLang(lang);
	// No address if /api/instance failed: better no paragraph than a wrong one.
	return MODAL[l](modelSection(models, l), contactEmail ? CONTACT[l](contactEmail) : '');
}
