// The fixed text on the screens a respondent goes through: the consent and
// welcome dialogs, the chat's controls and the survey items asked in it.
//
// Text the project writes (titles, messages, questions) is not here; this is
// everything around it. Select with `getUiText(lang)`. Every language must
// have every key, so a string added in English fails to type-check until it
// is translated.

import { type Lang, toLang } from './lang';

export interface UiText {
	welcome: {
		/** Contains `{email}`, where the contact address is shown as a link. */
		withdraw: string;
		store_code: string;
		start: string;
		video_unsupported: string;
	};
	consent: {
		accept: string;
		decline: string;
	};
	chat: {
		send: string;
		/** Tooltip on Send, given the keyboard shortcut. */
		send_title: (shortcut: string) => string;
		skip: string;
		skip_title: string;
		upload_image: string;
		/** Posted into the conversation when an image upload fails. */
		image_upload_failed: string;
		read_aloud: string;
		stop_reading_aloud: string;
		show_help: string;
		end_interview: string;
		record_audio: string;
		/** Above the conversation in a test interview, so nobody takes it for the study. */
		test_banner: string;
		/** Closes a timed message the guide shows in a modal. */
		dismiss_notice: string;
		/** Shown above the message box when a paste or drop is refused, in an
		 *  interview that blocks pasting. */
		paste_blocked: string;
	};
	/** The interview's connection, and the screens shown when it cannot go on. */
	connection: {
		reconnecting: string;
		lost: string;
		retry: string;
		unavailable_title: string;
		unavailable_text: string;
		expired_title: string;
		expired_text: string;
		start_over: string;
		/** Posted into the conversation while the interview waits on a busy
		 *  service; the server tries again by itself. */
		busy: string;
		/** Posted into the conversation while the interview's model is
		 *  starting up, with about how many minutes are left (at least 1). */
		starting: (minutes: number) => string;
		/** Shown after the interview while counting down to the redirect. */
		redirecting: (seconds: number) => string;
		continue_now: string;
	};
	/** Answering by voice, in place of the message box. */
	speech: {
		discard: string;
		send: string;
		could_not_start: string;
		transcribing: string;
		/** Accessible name of the level meter. */
		recording: string;
		transcription_unavailable: string;
	};
	survey: {
		pickValue: string;
		chooseOne: string;
		enterNumber: string;
		pickDate: string;
		pickDateTime: string;
		pickTime: string;
		selectMultiple: string;
		other: string;
		pleaseSpecify: string;
		mustBeAtLeast: string;
		mustBeAtMost: string;
		/** Followed by the allowed numbers either side of one off the item's step. */
		nearestAllowed: string;
		pleaseProvideValue: string;
	};
	grid: {
		rateEach: string;
		required: string;
		submit: string;
		clear: string;
	};
	list: {
		/** The legend when the respondent may give a varying number. */
		legend: string;
		/** The legend when the list asks for exactly `n`. */
		legendExactly: (n: number) => string;
		/** Placeholder and accessible name of the `n`th field, from 1. */
		entry: (n: number) => string;
		add: string;
		remove: string;
		submit: string;
	};
	ranking: {
		/** The legend when every option is ranked. */
		legend: string;
		/** The legend when exactly `n` are, fewer than all. */
		legendTop: (n: number) => string;
		/** The legend when between `min` and `max` are. */
		legendBetween: (min: number, max: number) => string;
		/** In the ranking while it is empty: how to fill it. */
		empty: string;
		/** Accessible name of an unranked option's button, before its text: ranks it next. */
		add: string;
		/** Accessible name of a ranked option's button, before its text: unranks it. */
		remove: string;
		moveUp: string;
		moveDown: string;
		/** Above the options not (yet) in the ranking. */
		notRanked: string;
		submit: string;
	};
}

/**
 * An Arabic count with its noun: the dual has its own form, 3–10 take the
 * plural and the rest the singular (`n` given as digits throughout).
 */
function arCount(
	n: number,
	forms: { one: string; two: string; few: string; many: string }
): string {
	if (n === 1) return forms.one;
	if (n === 2) return forms.two;
	const m = n % 100;
	return `${n} ${m >= 3 && m <= 10 ? forms.few : forms.many}`;
}

const UI: Record<Lang, UiText> = {
	EN: {
		welcome: {
			withdraw:
				'If you wish to withdraw your consent or change your answers, please contact {email} with a reference to the following code:',
			store_code:
				'It is your own responsibility to store this code securely before starting the interview. It is the only way for us to identify and modify or delete your data.',
			start: 'Start interview',
			video_unsupported: 'Your browser cannot play this video.'
		},
		consent: { accept: 'Accept', decline: 'Decline' },
		chat: {
			send: 'Send',
			send_title: (shortcut) => `Send message (${shortcut})`,
			skip: 'Skip',
			skip_title: 'Skip this question',
			upload_image: 'Upload image',
			image_upload_failed: 'The image could not be uploaded.',
			read_aloud: 'Read questions aloud',
			stop_reading_aloud: 'Stop reading questions aloud',
			show_help: 'Show help',
			end_interview: 'End interview',
			record_audio: 'Record audio',
			test_banner: "Test interview — your answers will not be part of the study's results.",
			dismiss_notice: 'OK',
			paste_blocked: 'Pasting is turned off for this interview.'
		},
		connection: {
			reconnecting: 'Reconnecting...',
			lost: 'Connection lost. Unable to reconnect.',
			retry: 'Retry',
			unavailable_title: 'The interview cannot continue',
			unavailable_text:
				'Something on our side is preventing the interview from running. Your answers so far have been saved. Please try again later, or contact the person who shared this interview with you.',
			expired_title: 'Your session has expired',
			expired_text:
				'We could not resume your interview — this can happen if too much time has passed or if your browser cleared its data. You cannot continue this interview from where you left off.',
			start_over: 'Start a new interview',
			busy: 'The interview service is busy. Trying again in a moment…',
			starting: (m) =>
				`Getting the interview ready. This takes about ${m === 1 ? 'a minute' : `${m} minutes`}, and it will carry on by itself.`,
			redirecting: (s) => `You will be redirected in ${s} ${s === 1 ? 'second' : 'seconds'}.`,
			continue_now: 'Continue now'
		},
		speech: {
			discard: 'Discard recording',
			send: 'Send recording',
			could_not_start: 'Could not start recording.',
			transcribing: 'Transcribing...',
			recording: 'Recording',
			transcription_unavailable: 'Transcription unavailable'
		},
		survey: {
			pickValue: 'Pick a value',
			chooseOne: 'Choose one',
			enterNumber: 'Enter a number',
			pickDate: 'Pick a date',
			pickDateTime: 'Pick a date and time',
			pickTime: 'Pick a time',
			selectMultiple: 'Select multiple',
			other: 'Other',
			pleaseSpecify: 'Please specify...',
			mustBeAtLeast: 'Must be at least',
			mustBeAtMost: 'Must be at most',
			nearestAllowed: 'Nearest allowed:',
			pleaseProvideValue: 'Please provide a value'
		},
		grid: { rateEach: 'Rate each', required: 'Required', submit: 'Submit answers', clear: 'Clear' },
		list: {
			legend: 'List your answers',
			legendExactly: (n) => `Give ${n} answers`,
			entry: (n) => `Answer ${n}`,
			add: 'Add another',
			remove: 'Remove',
			submit: 'Submit answers'
		},
		ranking: {
			legend: 'Rank all the options',
			legendTop: (n) => `Rank your top ${n}`,
			legendBetween: (min, max) => `Rank between ${min} and ${max}`,
			empty: 'Choose the options below in order of preference',
			add: 'Rank',
			remove: 'Remove',
			moveUp: 'Move up',
			moveDown: 'Move down',
			notRanked: 'Not ranked',
			submit: 'Submit ranking'
		}
	},
	DA: {
		welcome: {
			withdraw:
				'Hvis du ønsker at trække dit samtykke tilbage eller ændre dine svar, bedes du kontakte {email} med henvisning til følgende kode:',
			store_code:
				'Det er dit eget ansvar at opbevare denne kode sikkert, inden du starter interviewet. Det er den eneste måde, hvorpå vi kan identificere og ændre eller slette dine data.',
			start: 'Start interviewet',
			video_unsupported: 'Din browser kan ikke afspille denne video.'
		},
		consent: { accept: 'Accepter', decline: 'Afvis' },
		chat: {
			send: 'Send',
			send_title: (shortcut) => `Send besked (${shortcut})`,
			skip: 'Spring over',
			skip_title: 'Spring dette spørgsmål over',
			upload_image: 'Upload billede',
			image_upload_failed: 'Billedet kunne ikke uploades.',
			read_aloud: 'Læs spørgsmål højt',
			stop_reading_aloud: 'Stop oplæsning af spørgsmål',
			show_help: 'Vis hjælp',
			end_interview: 'Afslut interview',
			record_audio: 'Optag lyd',
			test_banner: 'Testinterview – dine svar indgår ikke i undersøgelsens resultater.',
			dismiss_notice: 'OK',
			paste_blocked: 'Indsætning er slået fra i dette interview.'
		},
		connection: {
			reconnecting: 'Genopretter forbindelsen...',
			lost: 'Forbindelsen blev afbrudt og kunne ikke genoprettes.',
			retry: 'Prøv igen',
			unavailable_title: 'Interviewet kan ikke fortsætte',
			unavailable_text:
				'En fejl hos os forhindrer interviewet i at køre. Dine svar indtil nu er gemt. Prøv igen senere, eller kontakt den person, der delte interviewet med dig.',
			expired_title: 'Din session er udløbet',
			expired_text:
				'Vi kunne ikke genoptage dit interview — det kan ske, hvis der er gået for lang tid, eller hvis din browser har slettet sine data. Du kan ikke fortsætte interviewet, hvor du slap.',
			start_over: 'Start et nyt interview',
			busy: 'Interviewtjenesten er optaget. Prøver igen om et øjeblik…',
			starting: (m) =>
				`Interviewet bliver gjort klar. Det tager omkring ${m === 1 ? 'et minut' : `${m} minutter`}, og så fortsætter det af sig selv.`,
			redirecting: (s) => `Du bliver sendt videre om ${s} ${s === 1 ? 'sekund' : 'sekunder'}.`,
			continue_now: 'Afslut nu'
		},
		speech: {
			discard: 'Kassér optagelse',
			send: 'Send optagelse',
			could_not_start: 'Optagelsen kunne ikke startes.',
			transcribing: 'Transskriberer...',
			recording: 'Optager',
			transcription_unavailable: 'Transskription ikke tilgængelig'
		},
		survey: {
			pickValue: 'Vælg en værdi',
			chooseOne: 'Vælg én',
			enterNumber: 'Indtast et tal',
			pickDate: 'Vælg en dato',
			pickDateTime: 'Vælg dato og klokkeslæt',
			pickTime: 'Vælg et tidspunkt',
			selectMultiple: 'Vælg flere',
			other: 'Andet',
			pleaseSpecify: 'Angiv venligst...',
			mustBeAtLeast: 'Skal mindst være',
			mustBeAtMost: 'Må højst være',
			nearestAllowed: 'Nærmeste tilladte:',
			pleaseProvideValue: 'Angiv venligst en værdi'
		},
		grid: { rateEach: 'Vurder hver', required: 'Påkrævet', submit: 'Send svar', clear: 'Ryd' },
		list: {
			legend: 'Skriv dine svar',
			legendExactly: (n) => `Giv ${n} svar`,
			entry: (n) => `Svar ${n}`,
			add: 'Tilføj endnu et',
			remove: 'Fjern',
			submit: 'Send svar'
		},
		ranking: {
			legend: 'Rangér alle mulighederne',
			legendTop: (n) => `Rangér dine ${n} foretrukne`,
			legendBetween: (min, max) => `Rangér mellem ${min} og ${max}`,
			empty: 'Vælg mulighederne nedenfor i den rækkefølge, du foretrækker dem',
			add: 'Rangér',
			remove: 'Fjern',
			moveUp: 'Flyt op',
			moveDown: 'Flyt ned',
			notRanked: 'Ikke rangeret',
			submit: 'Send rangering'
		}
	},
	DE: {
		welcome: {
			withdraw:
				'Wenn Sie Ihre Einwilligung widerrufen oder Ihre Antworten ändern möchten, wenden Sie sich bitte unter Angabe des folgenden Codes an {email}:',
			store_code:
				'Es liegt in Ihrer eigenen Verantwortung, diesen Code vor Beginn des Interviews sicher aufzubewahren. Nur so können wir Ihre Daten identifizieren und ändern oder löschen.',
			start: 'Interview starten',
			video_unsupported: 'Ihr Browser kann dieses Video nicht abspielen.'
		},
		consent: { accept: 'Zustimmen', decline: 'Ablehnen' },
		chat: {
			send: 'Senden',
			send_title: (shortcut) => `Nachricht senden (${shortcut})`,
			skip: 'Überspringen',
			skip_title: 'Diese Frage überspringen',
			upload_image: 'Bild hochladen',
			image_upload_failed: 'Das Bild konnte nicht hochgeladen werden.',
			read_aloud: 'Fragen vorlesen',
			stop_reading_aloud: 'Vorlesen beenden',
			show_help: 'Hilfe anzeigen',
			end_interview: 'Interview beenden',
			record_audio: 'Audio aufnehmen',
			test_banner: 'Testinterview – Ihre Antworten fließen nicht in die Ergebnisse der Studie ein.',
			dismiss_notice: 'OK',
			paste_blocked: 'Das Einfügen ist in diesem Interview deaktiviert.'
		},
		connection: {
			reconnecting: 'Verbindung wird wiederhergestellt...',
			lost: 'Verbindung unterbrochen. Sie konnte nicht wiederhergestellt werden.',
			retry: 'Erneut versuchen',
			unavailable_title: 'Das Interview kann nicht fortgesetzt werden',
			unavailable_text:
				'Ein Problem auf unserer Seite verhindert die Durchführung des Interviews. Ihre bisherigen Antworten wurden gespeichert. Bitte versuchen Sie es später erneut oder wenden Sie sich an die Person, die dieses Interview mit Ihnen geteilt hat.',
			expired_title: 'Ihre Sitzung ist abgelaufen',
			expired_text:
				'Wir konnten Ihr Interview nicht fortsetzen – das kann passieren, wenn zu viel Zeit vergangen ist oder Ihr Browser seine Daten gelöscht hat. Sie können dieses Interview nicht an der Stelle fortsetzen, an der Sie aufgehört haben.',
			start_over: 'Neues Interview starten',
			busy: 'Der Interviewdienst ist ausgelastet. Neuer Versuch in Kürze…',
			starting: (m) =>
				`Das Interview wird vorbereitet. Das dauert etwa ${m === 1 ? 'eine Minute' : `${m} Minuten`}, danach geht es von selbst weiter.`,
			redirecting: (s) => `Sie werden in ${s} ${s === 1 ? 'Sekunde' : 'Sekunden'} weitergeleitet.`,
			continue_now: 'Jetzt fortfahren'
		},
		speech: {
			discard: 'Aufnahme verwerfen',
			send: 'Aufnahme senden',
			could_not_start: 'Die Aufnahme konnte nicht gestartet werden.',
			transcribing: 'Wird transkribiert...',
			recording: 'Aufnahme läuft',
			transcription_unavailable: 'Transkription nicht verfügbar'
		},
		survey: {
			pickValue: 'Wert auswählen',
			chooseOne: 'Wählen Sie eine Option',
			enterNumber: 'Zahl eingeben',
			pickDate: 'Datum auswählen',
			pickDateTime: 'Datum und Uhrzeit auswählen',
			pickTime: 'Uhrzeit auswählen',
			selectMultiple: 'Mehrere auswählen',
			other: 'Andere',
			pleaseSpecify: 'Bitte angeben...',
			mustBeAtLeast: 'Muss mindestens sein',
			mustBeAtMost: 'Darf höchstens sein',
			nearestAllowed: 'Nächste zulässige Werte:',
			pleaseProvideValue: 'Bitte einen Wert angeben'
		},
		grid: {
			rateEach: 'Bewerten Sie jede Aussage',
			required: 'Erforderlich',
			submit: 'Antworten senden',
			clear: 'Zurücksetzen'
		},
		list: {
			legend: 'Geben Sie Ihre Antworten ein',
			legendExactly: (n) => `Geben Sie ${n} Antworten an`,
			entry: (n) => `Antwort ${n}`,
			add: 'Weitere hinzufügen',
			remove: 'Entfernen',
			submit: 'Antworten senden'
		},
		ranking: {
			legend: 'Bringen Sie alle Optionen in eine Rangfolge',
			legendTop: (n) => `Bringen Sie Ihre Top ${n} in eine Rangfolge`,
			legendBetween: (min, max) => `Bringen Sie ${min} bis ${max} Optionen in eine Rangfolge`,
			empty: 'Wählen Sie die Optionen unten in der Reihenfolge Ihrer Präferenz',
			add: 'Einstufen',
			remove: 'Entfernen',
			moveUp: 'Nach oben',
			moveDown: 'Nach unten',
			notRanked: 'Nicht eingestuft',
			submit: 'Rangfolge senden'
		}
	},
	ES: {
		welcome: {
			withdraw:
				'Si deseas retirar tu consentimiento o modificar tus respuestas, ponte en contacto con {email} indicando el siguiente código:',
			store_code:
				'Es tu responsabilidad guardar este código en un lugar seguro antes de comenzar la entrevista. Es la única forma que tenemos de identificar y modificar o eliminar tus datos.',
			start: 'Comenzar la entrevista',
			video_unsupported: 'Tu navegador no puede reproducir este vídeo.'
		},
		consent: { accept: 'Aceptar', decline: 'Rechazar' },
		chat: {
			send: 'Enviar',
			send_title: (shortcut) => `Enviar mensaje (${shortcut})`,
			skip: 'Omitir',
			skip_title: 'Omitir esta pregunta',
			upload_image: 'Subir imagen',
			image_upload_failed: 'No se pudo subir la imagen.',
			read_aloud: 'Leer las preguntas en voz alta',
			stop_reading_aloud: 'Dejar de leer las preguntas en voz alta',
			show_help: 'Mostrar ayuda',
			end_interview: 'Finalizar la entrevista',
			record_audio: 'Grabar audio',
			test_banner:
				'Entrevista de prueba: tus respuestas no formarán parte de los resultados del estudio.',
			dismiss_notice: 'Aceptar',
			paste_blocked: 'Pegar texto está desactivado en esta entrevista.'
		},
		connection: {
			reconnecting: 'Reconectando...',
			lost: 'Se perdió la conexión. No se pudo volver a conectar.',
			retry: 'Reintentar',
			unavailable_title: 'La entrevista no puede continuar',
			unavailable_text:
				'Un problema por nuestra parte impide que la entrevista funcione. Tus respuestas hasta ahora se han guardado. Inténtalo de nuevo más tarde o ponte en contacto con la persona que compartió esta entrevista contigo.',
			expired_title: 'Tu sesión ha caducado',
			expired_text:
				'No hemos podido reanudar tu entrevista: esto puede ocurrir si ha pasado demasiado tiempo o si tu navegador ha borrado sus datos. No puedes continuar esta entrevista desde donde la dejaste.',
			start_over: 'Comenzar una nueva entrevista',
			busy: 'El servicio de entrevistas está ocupado. Se volverá a intentar en un momento…',
			starting: (m) =>
				`Estamos preparando la entrevista. Tardará ${m === 1 ? 'alrededor de un minuto' : `unos ${m} minutos`} y continuará por sí sola.`,
			redirecting: (s) => `Te redirigiremos en ${s} ${s === 1 ? 'segundo' : 'segundos'}.`,
			continue_now: 'Continuar ahora'
		},
		speech: {
			discard: 'Descartar grabación',
			send: 'Enviar grabación',
			could_not_start: 'No se pudo iniciar la grabación.',
			transcribing: 'Transcribiendo...',
			recording: 'Grabando',
			transcription_unavailable: 'Transcripción no disponible'
		},
		survey: {
			pickValue: 'Elige un valor',
			chooseOne: 'Elige una opción',
			enterNumber: 'Introduce un número',
			pickDate: 'Elige una fecha',
			pickDateTime: 'Elige fecha y hora',
			pickTime: 'Elige una hora',
			selectMultiple: 'Selecciona varias',
			other: 'Otro',
			pleaseSpecify: 'Por favor, especifica...',
			mustBeAtLeast: 'Debe ser al menos',
			mustBeAtMost: 'Debe ser como máximo',
			nearestAllowed: 'Valores permitidos más cercanos:',
			pleaseProvideValue: 'Por favor, introduce un valor'
		},
		grid: {
			rateEach: 'Valora cada una',
			required: 'Obligatorio',
			submit: 'Enviar respuestas',
			clear: 'Borrar'
		},
		list: {
			legend: 'Escribe tus respuestas',
			legendExactly: (n) => `Da ${n} respuestas`,
			entry: (n) => `Respuesta ${n}`,
			add: 'Añadir otra',
			remove: 'Quitar',
			submit: 'Enviar respuestas'
		},
		ranking: {
			legend: 'Ordena todas las opciones',
			legendTop: (n) => `Ordena tus ${n} opciones preferidas`,
			legendBetween: (min, max) => `Ordena entre ${min} y ${max} opciones`,
			empty: 'Elige las opciones de abajo en orden de preferencia',
			add: 'Clasificar',
			remove: 'Quitar',
			moveUp: 'Subir',
			moveDown: 'Bajar',
			notRanked: 'Sin clasificar',
			submit: 'Enviar clasificación'
		}
	},
	FR: {
		welcome: {
			withdraw:
				'Si vous souhaitez retirer votre consentement ou modifier vos réponses, veuillez contacter {email} en indiquant le code suivant :',
			store_code:
				"Il vous incombe de conserver ce code en lieu sûr avant de commencer l'entretien. C'est le seul moyen pour nous d'identifier, de modifier ou de supprimer vos données.",
			start: "Commencer l'entretien",
			video_unsupported: 'Votre navigateur ne peut pas lire cette vidéo.'
		},
		consent: { accept: 'Accepter', decline: 'Refuser' },
		chat: {
			send: 'Envoyer',
			send_title: (shortcut) => `Envoyer le message (${shortcut})`,
			skip: 'Passer',
			skip_title: 'Passer cette question',
			upload_image: 'Envoyer une image',
			image_upload_failed: "L'image n'a pas pu être envoyée.",
			read_aloud: 'Lire les questions à voix haute',
			stop_reading_aloud: 'Arrêter la lecture des questions',
			show_help: "Afficher l'aide",
			end_interview: "Terminer l'entretien",
			record_audio: 'Enregistrer un message audio',
			test_banner: "Entretien test : vos réponses ne feront pas partie des résultats de l'étude.",
			dismiss_notice: 'OK',
			paste_blocked: 'Le collage est désactivé pour cet entretien.'
		},
		connection: {
			reconnecting: 'Reconnexion...',
			lost: 'Connexion perdue. Impossible de se reconnecter.',
			retry: 'Réessayer',
			unavailable_title: "L'entretien ne peut pas continuer",
			unavailable_text:
				"Un problème de notre côté empêche le déroulement de l'entretien. Vos réponses jusqu'à présent ont été enregistrées. Veuillez réessayer plus tard ou contacter la personne qui vous a transmis cet entretien.",
			expired_title: 'Votre session a expiré',
			expired_text:
				"Nous n'avons pas pu reprendre votre entretien — cela peut arriver si trop de temps s'est écoulé ou si votre navigateur a effacé ses données. Vous ne pouvez pas reprendre cet entretien là où vous l'avez laissé.",
			start_over: 'Commencer un nouvel entretien',
			busy: "Le service d'entretien est occupé. Nouvel essai dans un instant…",
			starting: (m) =>
				`Nous préparons l'entretien. Cela prend environ ${m === 1 ? 'une minute' : `${m} minutes`}, puis il reprendra de lui-même.`,
			redirecting: (s) => `Vous allez être redirigé dans ${s} ${s === 1 ? 'seconde' : 'secondes'}.`,
			continue_now: 'Continuer maintenant'
		},
		speech: {
			discard: "Supprimer l'enregistrement",
			send: "Envoyer l'enregistrement",
			could_not_start: "Impossible de démarrer l'enregistrement.",
			transcribing: 'Transcription...',
			recording: 'Enregistrement en cours',
			transcription_unavailable: 'Transcription indisponible'
		},
		survey: {
			pickValue: 'Choisissez une valeur',
			chooseOne: 'Choisissez une option',
			enterNumber: 'Entrez un nombre',
			pickDate: 'Choisissez une date',
			pickDateTime: 'Choisissez une date et une heure',
			pickTime: 'Choisissez une heure',
			selectMultiple: 'Sélectionnez plusieurs options',
			other: 'Autre',
			pleaseSpecify: 'Veuillez préciser...',
			mustBeAtLeast: 'Doit être au moins',
			mustBeAtMost: 'Doit être au plus',
			nearestAllowed: 'Valeurs autorisées les plus proches :',
			pleaseProvideValue: 'Veuillez fournir une valeur'
		},
		grid: {
			rateEach: 'Évaluez chaque élément',
			required: 'Obligatoire',
			submit: 'Envoyer les réponses',
			clear: 'Effacer'
		},
		list: {
			legend: 'Saisissez vos réponses',
			legendExactly: (n) => `Donnez ${n} réponses`,
			entry: (n) => `Réponse ${n}`,
			add: 'Ajouter une autre',
			remove: 'Retirer',
			submit: 'Envoyer les réponses'
		},
		ranking: {
			legend: 'Classez toutes les options',
			legendTop: (n) => `Classez vos ${n} choix préférés`,
			legendBetween: (min, max) => `Classez entre ${min} et ${max} options`,
			empty: 'Choisissez les options ci-dessous par ordre de préférence',
			add: 'Classer',
			remove: 'Retirer',
			moveUp: 'Monter',
			moveDown: 'Descendre',
			notRanked: 'Non classé',
			submit: 'Envoyer le classement'
		}
	},
	AR: {
		welcome: {
			withdraw:
				'إذا كنت ترغب في سحب موافقتك أو تغيير إجاباتك، يُرجى التواصل مع {email} مع الإشارة إلى الرمز التالي:',
			store_code:
				'تقع على عاتقك مسؤولية حفظ هذا الرمز في مكان آمن قبل بدء المقابلة. فهو الطريقة الوحيدة التي تمكّننا من التعرّف على بياناتك وتعديلها أو حذفها.',
			start: 'بدء المقابلة',
			video_unsupported: 'لا يمكن لمتصفحك تشغيل هذا الفيديو.'
		},
		consent: { accept: 'قبول', decline: 'رفض' },
		chat: {
			send: 'إرسال',
			send_title: (shortcut) => `إرسال الرسالة (${shortcut})`,
			skip: 'تخطي',
			skip_title: 'تخطي هذا السؤال',
			upload_image: 'رفع صورة',
			image_upload_failed: 'تعذّر رفع الصورة.',
			read_aloud: 'قراءة الأسئلة بصوت عالٍ',
			stop_reading_aloud: 'إيقاف قراءة الأسئلة بصوت عالٍ',
			show_help: 'عرض المساعدة',
			end_interview: 'إنهاء المقابلة',
			record_audio: 'تسجيل صوتي',
			test_banner: 'مقابلة تجريبية — لن تُحتسب إجاباتك ضمن نتائج الدراسة.',
			dismiss_notice: 'حسنًا',
			paste_blocked: 'اللصق غير متاح في هذه المقابلة.'
		},
		connection: {
			reconnecting: 'جارٍ إعادة الاتصال...',
			lost: 'انقطع الاتصال. تعذّرت إعادة الاتصال.',
			retry: 'إعادة المحاولة',
			unavailable_title: 'لا يمكن متابعة المقابلة',
			unavailable_text:
				'هناك مشكلة من جانبنا تمنع إجراء المقابلة. تم حفظ إجاباتك حتى الآن. يُرجى المحاولة مرة أخرى لاحقًا، أو التواصل مع الشخص الذي شارك هذه المقابلة معك.',
			expired_title: 'انتهت صلاحية جلستك',
			expired_text:
				'تعذّر علينا استئناف مقابلتك — قد يحدث ذلك إذا مرّ وقت طويل أو إذا حذف متصفحك بياناته. لا يمكنك متابعة هذه المقابلة من حيث توقفت.',
			start_over: 'بدء مقابلة جديدة',
			busy: 'خدمة المقابلات مشغولة حاليًا. ستتم إعادة المحاولة بعد قليل…',
			starting: (m) =>
				`جارٍ تجهيز المقابلة. يستغرق ذلك نحو ${arCount(m, { one: 'دقيقة واحدة', two: 'دقيقتين', few: 'دقائق', many: 'دقيقة' })}، وستتابع المقابلة تلقائيًا.`,
			redirecting: (s) =>
				`سيتم تحويلك خلال ${arCount(s, { one: 'ثانية واحدة', two: 'ثانيتين', few: 'ثوانٍ', many: 'ثانية' })}.`,
			continue_now: 'المتابعة الآن'
		},
		speech: {
			discard: 'حذف التسجيل',
			send: 'إرسال التسجيل',
			could_not_start: 'تعذّر بدء التسجيل.',
			transcribing: 'جارٍ تحويل الصوت إلى نص...',
			recording: 'جارٍ التسجيل',
			transcription_unavailable: 'تحويل الصوت إلى نص غير متاح'
		},
		survey: {
			pickValue: 'اختيار قيمة',
			chooseOne: 'اختيار خيار واحد',
			enterNumber: 'إدخال رقم',
			pickDate: 'اختيار تاريخ',
			pickDateTime: 'اختيار التاريخ والوقت',
			pickTime: 'اختيار وقت',
			selectMultiple: 'اختيار عدة خيارات',
			other: 'أخرى',
			pleaseSpecify: 'يُرجى التحديد...',
			mustBeAtLeast: 'يجب ألا تقل القيمة عن',
			mustBeAtMost: 'يجب ألا تزيد القيمة عن',
			nearestAllowed: 'أقرب القيم المسموح بها:',
			pleaseProvideValue: 'يُرجى إدخال قيمة'
		},
		grid: {
			rateEach: 'يُرجى تقييم كل عبارة',
			required: 'مطلوب',
			submit: 'إرسال الإجابات',
			clear: 'مسح'
		},
		list: {
			legend: 'يُرجى كتابة إجاباتك',
			legendExactly: (n) =>
				`يُرجى تقديم ${arCount(n, { one: 'إجابة واحدة', two: 'إجابتين', few: 'إجابات', many: 'إجابة' })}`,
			entry: (n) => `الإجابة ${n}`,
			add: 'إضافة إجابة أخرى',
			remove: 'إزالة',
			submit: 'إرسال الإجابات'
		},
		ranking: {
			legend: 'يُرجى ترتيب جميع الخيارات',
			legendTop: (n) =>
				`يُرجى ترتيب أهم ${arCount(n, { one: 'خيار واحد', two: 'خيارين', few: 'خيارات', many: 'خيار' })}`,
			legendBetween: (min, max) => `يُرجى ترتيب ما بين ${min} و${max} من الخيارات`,
			empty: 'يُرجى اختيار الخيارات أدناه حسب ترتيب تفضيلك',
			add: 'ترتيب',
			remove: 'إزالة',
			moveUp: 'نقل للأعلى',
			moveDown: 'نقل للأسفل',
			notRanked: 'غير مرتّب',
			submit: 'إرسال الترتيب'
		}
	},
	SW: {
		welcome: {
			withdraw:
				'Ikiwa ungependa kuondoa ridhaa yako au kubadilisha majibu yako, tafadhali wasiliana na {email} ukitaja msimbo ufuatao:',
			store_code:
				'Ni jukumu lako kuhifadhi msimbo huu mahali salama kabla ya kuanza mahojiano. Ndiyo njia pekee ya sisi kutambua na kubadilisha au kufuta data yako.',
			start: 'Anza mahojiano',
			video_unsupported: 'Kivinjari chako hakiwezi kucheza video hii.'
		},
		consent: { accept: 'Kubali', decline: 'Kataa' },
		chat: {
			send: 'Tuma',
			send_title: (shortcut) => `Tuma ujumbe (${shortcut})`,
			skip: 'Ruka',
			skip_title: 'Ruka swali hili',
			upload_image: 'Pakia picha',
			image_upload_failed: 'Picha haikuweza kupakiwa.',
			read_aloud: 'Soma maswali kwa sauti',
			stop_reading_aloud: 'Acha kusoma maswali kwa sauti',
			show_help: 'Onyesha msaada',
			end_interview: 'Maliza mahojiano',
			record_audio: 'Rekodi sauti',
			test_banner: 'Mahojiano ya majaribio — majibu yako hayatakuwa sehemu ya matokeo ya utafiti.',
			dismiss_notice: 'Sawa',
			paste_blocked: 'Kubandika kumezimwa katika mahojiano haya.'
		},
		connection: {
			reconnecting: 'Inaunganisha upya...',
			lost: 'Muunganisho umepotea. Imeshindwa kuunganisha upya.',
			retry: 'Jaribu tena',
			unavailable_title: 'Mahojiano hayawezi kuendelea',
			unavailable_text:
				'Tatizo upande wetu linazuia mahojiano kuendelea. Majibu yako hadi sasa yamehifadhiwa. Tafadhali jaribu tena baadaye, au wasiliana na mtu aliyekutumia mahojiano haya.',
			expired_title: 'Muda wa kipindi chako umeisha',
			expired_text:
				'Hatukuweza kuendeleza mahojiano yako — hili linaweza kutokea ikiwa muda mrefu umepita au ikiwa kivinjari chako kimefuta data yake. Huwezi kuendelea na mahojiano haya pale ulipoishia.',
			start_over: 'Anza mahojiano mapya',
			busy: 'Huduma ya mahojiano ina shughuli nyingi. Inajaribu tena baada ya muda mfupi…',
			starting: (m) =>
				`Tunaandaa mahojiano. Inachukua takriban dakika ${m}, kisha yataendelea yenyewe.`,
			redirecting: (s) => `Utaelekezwa baada ya sekunde ${s}.`,
			continue_now: 'Endelea sasa'
		},
		speech: {
			discard: 'Futa rekodi',
			send: 'Tuma rekodi',
			could_not_start: 'Imeshindwa kuanza kurekodi.',
			transcribing: 'Inanukuu...',
			recording: 'Inarekodi',
			transcription_unavailable: 'Unukuzi haupatikani'
		},
		survey: {
			pickValue: 'Chagua thamani',
			chooseOne: 'Chagua kimoja',
			enterNumber: 'Weka namba',
			pickDate: 'Chagua tarehe',
			pickDateTime: 'Chagua tarehe na saa',
			pickTime: 'Chagua saa',
			selectMultiple: 'Chagua zaidi ya kimoja',
			other: 'Nyingine',
			pleaseSpecify: 'Tafadhali fafanua...',
			mustBeAtLeast: 'Lazima iwe angalau',
			mustBeAtMost: 'Lazima isizidi',
			nearestAllowed: 'Thamani zinazoruhusiwa zilizo karibu:',
			pleaseProvideValue: 'Tafadhali weka thamani'
		},
		grid: {
			rateEach: 'Kadiria kila kauli',
			required: 'Inahitajika',
			submit: 'Tuma majibu',
			clear: 'Futa'
		},
		list: {
			legend: 'Andika majibu yako',
			legendExactly: (n) => (n === 1 ? 'Toa jibu 1' : `Toa majibu ${n}`),
			entry: (n) => `Jibu ${n}`,
			add: 'Ongeza jingine',
			remove: 'Ondoa',
			submit: 'Tuma majibu'
		},
		ranking: {
			legend: 'Panga chaguo zote',
			legendTop: (n) => `Panga chaguo zako ${n} bora`,
			legendBetween: (min, max) => `Panga kati ya chaguo ${min} na ${max}`,
			empty: 'Chagua chaguo zilizo hapa chini kwa mpangilio unaopendelea',
			add: 'Panga',
			remove: 'Ondoa',
			moveUp: 'Sogeza juu',
			moveDown: 'Sogeza chini',
			notRanked: 'Hazijapangwa',
			submit: 'Tuma mpangilio'
		}
	},
	RW: {
		welcome: {
			withdraw:
				'Niba wifuza gukuraho uruhushya watanze cyangwa guhindura ibisubizo byawe, twandikire kuri {email} uvuga kode ikurikira:',
			store_code:
				'Ni inshingano zawe kubika iyi kode ahantu hizewe mbere yo gutangira ikiganiro. Ni yo nzira yonyine dushobora gukoresha kugira ngo tumenye amakuru yawe, tuyahindure cyangwa tuyasibe.',
			start: 'Tangira ikiganiro',
			video_unsupported: 'Mushakisha yawe ntishobora gukina iyi videwo.'
		},
		consent: { accept: 'Emera', decline: 'Anga' },
		chat: {
			send: 'Ohereza',
			send_title: (shortcut) => `Ohereza ubutumwa (${shortcut})`,
			skip: 'Simbuka',
			skip_title: 'Simbuka iki kibazo',
			upload_image: 'Ohereza ifoto',
			image_upload_failed: 'Ifoto ntiyashoboye koherezwa.',
			read_aloud: 'Soma ibibazo mu ijwi riranguruye',
			stop_reading_aloud: 'Hagarika gusoma ibibazo mu ijwi riranguruye',
			show_help: 'Erekana ubufasha',
			end_interview: 'Soza ikiganiro',
			record_audio: 'Fata amajwi',
			test_banner:
				"Ikiganiro cy'igerageza — ibisubizo byawe ntibizabarirwa mu musaruro w'ubushakashatsi.",
			dismiss_notice: 'Sawa',
			paste_blocked: 'Ntushobora gushyiramo inyandiko wakoporoye muri iki kiganiro.'
		},
		connection: {
			reconnecting: 'Turimo kongera guhuza...',
			lost: 'Ihuza ryacitse. Ntibyashobotse kongera guhuza.',
			retry: 'Ongera ugerageze',
			unavailable_title: 'Ikiganiro ntigishobora gukomeza',
			unavailable_text:
				"Hari ikibazo kiri ku ruhande rwacu kibuza ikiganiro gukomeza. Ibisubizo byawe kugeza ubu byabitswe. Ongera ugerageze nyuma, cyangwa uvugane n'uwagusangije iki kiganiro.",
			expired_title: 'Igihe cyawe cyarangiye',
			expired_text:
				'Ntitwashoboye gukomeza ikiganiro cyawe — ibi bishobora kubaho iyo hashize igihe kirekire cyangwa iyo mushakisha yawe yasibye amakuru yayo. Ntushobora gukomeza iki kiganiro aho wari ugeze.',
			start_over: 'Tangira ikiganiro gishya',
			busy: "Serivisi y'ikiganiro irahuze. Turongera kugerageza mu kanya gato…",
			starting: (m) =>
				`Turimo gutegura ikiganiro. Bifata nk'${m === 1 ? 'umunota umwe' : `iminota ${m}`}, kandi kirakomeza ubwacyo.`,
			redirecting: (s) => `Uzoherezwa ahandi mu ${s === 1 ? 'isegonda 1' : `masegonda ${s}`}.`,
			continue_now: 'Komeza ubu'
		},
		speech: {
			discard: 'Siba amajwi yafashwe',
			send: 'Ohereza amajwi yafashwe',
			could_not_start: 'Ntibyashobotse gutangira gufata amajwi.',
			transcribing: 'Turimo kwandika ibyavuzwe...',
			recording: 'Gufata amajwi',
			transcription_unavailable: 'Kwandika ibyavuzwe ntibishoboka'
		},
		survey: {
			pickValue: 'Hitamo agaciro',
			chooseOne: 'Hitamo kimwe',
			enterNumber: 'Andika umubare',
			pickDate: 'Hitamo itariki',
			pickDateTime: "Hitamo itariki n'isaha",
			pickTime: 'Hitamo isaha',
			selectMultiple: 'Hitamo byinshi',
			other: 'Ikindi',
			pleaseSpecify: 'Sobanura...',
			mustBeAtLeast: 'Umubare ugomba kuba nibura',
			mustBeAtMost: 'Umubare ntugomba kurenga',
			nearestAllowed: 'Imibare yemewe yegereye:',
			pleaseProvideValue: 'Tanga igisubizo'
		},
		grid: {
			rateEach: 'Tanga amanota kuri buri nteruro',
			required: 'Ni ngombwa',
			submit: 'Ohereza ibisubizo',
			clear: 'Siba'
		},
		list: {
			legend: 'Andika ibisubizo byawe',
			legendExactly: (n) => (n === 1 ? 'Tanga igisubizo 1' : `Tanga ibisubizo ${n}`),
			entry: (n) => `Igisubizo ${n}`,
			add: 'Ongeraho ikindi',
			remove: 'Kuraho',
			submit: 'Ohereza ibisubizo'
		},
		ranking: {
			legend: 'Tondeka amahitamo yose',
			legendTop: (n) => `Tondeka amahitamo ${n} ukunda kurusha ayandi`,
			legendBetween: (min, max) => `Tondeka hagati y'amahitamo ${min} na ${max}`,
			empty: 'Hitamo amahitamo ari hepfo ukurikije uko uyakunda',
			add: 'Tondeka',
			remove: 'Kuraho',
			moveUp: 'Zamura',
			moveDown: 'Manura',
			notRanked: 'Ataratondekwa',
			submit: 'Ohereza uko watondetse'
		}
	},
	HT: {
		welcome: {
			withdraw:
				'Si ou vle retire konsantman ou oswa chanje repons ou yo, tanpri kontakte {email} epi bay kòd sa a:',
			store_code:
				'Se responsablite pa w pou w kenbe kòd sa a yon kote ki an sekirite anvan w kòmanse entèvyou a. Se sèl fason nou ka idantifye done ou yo, modifye yo oswa efase yo.',
			start: 'Kòmanse entèvyou a',
			video_unsupported: 'Navigatè ou a pa ka jwe videyo sa a.'
		},
		consent: { accept: 'Aksepte', decline: 'Refize' },
		chat: {
			send: 'Voye',
			send_title: (shortcut) => `Voye mesaj la (${shortcut})`,
			skip: 'Sote',
			skip_title: 'Sote kesyon sa a',
			upload_image: 'Voye yon imaj',
			image_upload_failed: 'Nou pa t ka voye imaj la.',
			read_aloud: 'Li kesyon yo awotvwa',
			stop_reading_aloud: 'Sispann li kesyon yo awotvwa',
			show_help: 'Montre èd',
			end_interview: 'Fini entèvyou a',
			record_audio: 'Anrejistre vwa ou',
			test_banner: 'Entèvyou tès — repons ou yo p ap fè pati rezilta etid la.',
			dismiss_notice: 'Dakò',
			paste_blocked: 'Ou pa ka kole tèks nan entèvyou sa a.'
		},
		connection: {
			reconnecting: 'N ap rekonekte...',
			lost: 'Koneksyon an koupe. Nou pa ka rekonekte.',
			retry: 'Eseye ankò',
			unavailable_title: 'Entèvyou a pa ka kontinye',
			unavailable_text:
				'Yon pwoblèm bò kote nou ap anpeche entèvyou a kontinye. Repons ou bay jiska prezan yo anrejistre. Tanpri eseye ankò pita, oswa kontakte moun ki te pataje entèvyou sa a avè w.',
			expired_title: 'Sesyon ou a ekspire',
			expired_text:
				'Nou pa t ka reprann entèvyou ou a — sa ka rive si twòp tan pase oswa si navigatè ou a efase done li yo. Ou pa ka kontinye entèvyou sa a kote ou te kite l la.',
			start_over: 'Kòmanse yon nouvo entèvyou',
			busy: 'Sèvis entèvyou a okipe. N ap eseye ankò nan yon ti moman…',
			starting: (m) =>
				`N ap prepare entèvyou a. Sa pran anviwon ${m} minit, epi l ap kontinye pou kont li.`,
			redirecting: (s) => `N ap voye w sou yon lòt paj nan ${s} segonn.`,
			continue_now: 'Kontinye kounye a'
		},
		speech: {
			discard: 'Efase anrejistreman an',
			send: 'Voye anrejistreman an',
			could_not_start: 'Nou pa t ka kòmanse anrejistre.',
			transcribing: 'N ap transkri...',
			recording: 'N ap anrejistre',
			transcription_unavailable: 'Transkripsyon pa disponib'
		},
		survey: {
			pickValue: 'Chwazi yon valè',
			chooseOne: 'Chwazi youn',
			enterNumber: 'Ekri yon nimewo',
			pickDate: 'Chwazi yon dat',
			pickDateTime: 'Chwazi yon dat ak yon lè',
			pickTime: 'Chwazi yon lè',
			selectMultiple: 'Chwazi plizyè',
			other: 'Lòt',
			pleaseSpecify: 'Tanpri presize...',
			mustBeAtLeast: 'Nimewo a dwe omwen',
			mustBeAtMost: 'Nimewo a pa dwe depase',
			nearestAllowed: 'Nimewo ki pi pre ki pèmèt:',
			pleaseProvideValue: 'Tanpri bay yon repons'
		},
		grid: {
			rateEach: 'Bay chak fraz yon nòt',
			required: 'Obligatwa',
			submit: 'Voye repons yo',
			clear: 'Efase'
		},
		list: {
			legend: 'Ekri repons ou yo',
			legendExactly: (n) => `Bay ${n} repons`,
			entry: (n) => `Repons ${n}`,
			add: 'Ajoute yon lòt',
			remove: 'Retire',
			submit: 'Voye repons yo'
		},
		ranking: {
			legend: 'Klase tout opsyon yo',
			legendTop: (n) => `Klase ${n} opsyon ou pi renmen yo`,
			legendBetween: (min, max) => `Klase ant ${min} ak ${max} opsyon`,
			empty: 'Chwazi opsyon ki anba yo nan lòd ou prefere yo',
			add: 'Klase',
			remove: 'Retire',
			moveUp: 'Monte',
			moveDown: 'Desann',
			notRanked: 'Pa klase',
			submit: 'Voye klasman an'
		}
	},
	PT: {
		welcome: {
			withdraw:
				'Se pretender retirar o seu consentimento ou alterar as suas respostas, escreva para {email} indicando o seguinte código:',
			store_code:
				'É da sua responsabilidade guardar este código em local seguro antes de iniciar a entrevista. É a única forma de identificarmos e alterarmos ou eliminarmos os seus dados.',
			start: 'Iniciar a entrevista',
			video_unsupported: 'O seu navegador não consegue reproduzir este vídeo.'
		},
		consent: { accept: 'Aceitar', decline: 'Recusar' },
		chat: {
			send: 'Enviar',
			send_title: (shortcut) => `Enviar mensagem (${shortcut})`,
			skip: 'Passar',
			skip_title: 'Passar esta pergunta',
			upload_image: 'Enviar imagem',
			image_upload_failed: 'Não foi possível enviar a imagem.',
			read_aloud: 'Ler as perguntas em voz alta',
			stop_reading_aloud: 'Parar de ler as perguntas em voz alta',
			show_help: 'Mostrar ajuda',
			end_interview: 'Terminar a entrevista',
			record_audio: 'Gravar áudio',
			test_banner:
				'Entrevista de teste — as suas respostas não farão parte dos resultados do estudo.',
			dismiss_notice: 'OK',
			paste_blocked: 'Colar texto está desativado nesta entrevista.'
		},
		connection: {
			reconnecting: 'Reconexão em curso...',
			lost: 'Conexão perdida. Não foi possível restabelecê-la.',
			retry: 'Tentar novamente',
			unavailable_title: 'A entrevista não pode continuar',
			unavailable_text:
				'Um problema do nosso lado impede o funcionamento da entrevista. As suas respostas até agora foram guardadas. Tente novamente mais tarde ou fale com a pessoa que lhe enviou esta entrevista.',
			expired_title: 'A sua sessão expirou',
			expired_text:
				'Não foi possível retomar a sua entrevista — isto pode acontecer se tiver passado muito tempo ou se o seu navegador tiver apagado os seus dados. Não pode continuar esta entrevista a partir do ponto onde parou.',
			start_over: 'Iniciar uma nova entrevista',
			busy: 'O serviço de entrevistas está ocupado. Nova tentativa em instantes…',
			starting: (m) =>
				`Preparação da entrevista em curso. Demora cerca de ${m === 1 ? 'um minuto' : `${m} minutos`} e prossegue automaticamente.`,
			redirecting: (s) =>
				`O redirecionamento acontece em ${s} ${s === 1 ? 'segundo' : 'segundos'}.`,
			continue_now: 'Continuar agora'
		},
		speech: {
			discard: 'Descartar gravação',
			send: 'Enviar gravação',
			could_not_start: 'Não foi possível iniciar a gravação.',
			transcribing: 'Transcrição em curso...',
			recording: 'Gravação em curso',
			transcription_unavailable: 'Transcrição indisponível'
		},
		survey: {
			pickValue: 'Escolha um valor',
			chooseOne: 'Escolha uma opção',
			enterNumber: 'Indique um número',
			pickDate: 'Escolha uma data',
			pickDateTime: 'Escolha uma data e hora',
			pickTime: 'Escolha uma hora',
			selectMultiple: 'Selecione várias opções',
			other: 'Outro',
			pleaseSpecify: 'Especifique, por favor...',
			mustBeAtLeast: 'Deve ser no mínimo',
			mustBeAtMost: 'Deve ser no máximo',
			nearestAllowed: 'Valores permitidos mais próximos:',
			pleaseProvideValue: 'Indique um valor, por favor'
		},
		grid: {
			rateEach: 'Avalie cada item',
			required: 'Obrigatório',
			submit: 'Enviar respostas',
			clear: 'Limpar'
		},
		list: {
			legend: 'Escreva as suas respostas',
			legendExactly: (n) => `Dê ${n} respostas`,
			entry: (n) => `Resposta ${n}`,
			add: 'Adicionar outra',
			remove: 'Remover',
			submit: 'Enviar respostas'
		},
		ranking: {
			legend: 'Ordene todas as opções',
			legendTop: (n) => `Ordene as suas ${n} opções preferidas`,
			legendBetween: (min, max) => `Ordene entre ${min} e ${max} opções`,
			empty: 'Escolha as opções abaixo por ordem de preferência',
			add: 'Classificar',
			remove: 'Remover',
			moveUp: 'Mover para cima',
			moveDown: 'Mover para baixo',
			notRanked: 'Não classificado',
			submit: 'Enviar classificação'
		}
	},
	ID: {
		welcome: {
			withdraw:
				'Jika Anda ingin menarik persetujuan atau mengubah jawaban Anda, silakan hubungi {email} dengan menyebutkan kode berikut:',
			store_code:
				'Anda bertanggung jawab menyimpan kode ini dengan aman sebelum memulai wawancara. Hanya dengan kode ini kami dapat menemukan data Anda serta mengubah atau menghapusnya.',
			start: 'Mulai wawancara',
			video_unsupported: 'Browser Anda tidak dapat memutar video ini.'
		},
		consent: { accept: 'Setuju', decline: 'Tidak setuju' },
		chat: {
			send: 'Kirim',
			send_title: (shortcut) => `Kirim pesan (${shortcut})`,
			skip: 'Lewati',
			skip_title: 'Lewati pertanyaan ini',
			upload_image: 'Unggah gambar',
			image_upload_failed: 'Gambar tidak dapat diunggah.',
			read_aloud: 'Bacakan pertanyaan',
			stop_reading_aloud: 'Berhenti membacakan pertanyaan',
			show_help: 'Tampilkan bantuan',
			end_interview: 'Akhiri wawancara',
			record_audio: 'Rekam suara',
			test_banner:
				'Wawancara uji coba — jawaban Anda tidak akan menjadi bagian dari hasil penelitian.',
			dismiss_notice: 'OK',
			paste_blocked: 'Fitur tempel dinonaktifkan untuk wawancara ini.'
		},
		connection: {
			reconnecting: 'Menyambungkan kembali...',
			lost: 'Koneksi terputus. Tidak dapat tersambung kembali.',
			retry: 'Coba lagi',
			unavailable_title: 'Wawancara tidak dapat dilanjutkan',
			unavailable_text:
				'Ada masalah di pihak kami yang membuat wawancara tidak dapat berjalan. Jawaban Anda sejauh ini sudah tersimpan. Silakan coba lagi nanti, atau hubungi orang yang membagikan wawancara ini kepada Anda.',
			expired_title: 'Sesi Anda telah berakhir',
			expired_text:
				'Kami tidak dapat melanjutkan wawancara Anda — hal ini dapat terjadi jika sudah terlalu lama atau jika browser Anda menghapus datanya. Anda tidak dapat melanjutkan wawancara ini dari bagian terakhir yang Anda tinggalkan.',
			start_over: 'Mulai wawancara baru',
			busy: 'Layanan wawancara sedang sibuk. Sebentar lagi akan dicoba kembali…',
			starting: (m) =>
				`Wawancara sedang disiapkan. Ini memerlukan waktu sekitar ${m === 1 ? 'satu' : m} menit dan akan berlanjut dengan sendirinya.`,
			redirecting: (s) => `Anda akan dialihkan dalam ${s} detik.`,
			continue_now: 'Lanjutkan sekarang'
		},
		speech: {
			discard: 'Buang rekaman',
			send: 'Kirim rekaman',
			could_not_start: 'Perekaman tidak dapat dimulai.',
			transcribing: 'Mentranskripsi...',
			recording: 'Merekam',
			transcription_unavailable: 'Transkripsi tidak tersedia'
		},
		survey: {
			pickValue: 'Pilih nilai',
			chooseOne: 'Pilih satu',
			enterNumber: 'Masukkan angka',
			pickDate: 'Pilih tanggal',
			pickDateTime: 'Pilih tanggal dan waktu',
			pickTime: 'Pilih waktu',
			selectMultiple: 'Pilih beberapa',
			other: 'Lainnya',
			pleaseSpecify: 'Mohon sebutkan...',
			mustBeAtLeast: 'Harus minimal',
			mustBeAtMost: 'Harus maksimal',
			nearestAllowed: 'Nilai terdekat yang diizinkan:',
			pleaseProvideValue: 'Mohon isi nilai'
		},
		grid: {
			rateEach: 'Beri nilai untuk setiap butir',
			required: 'Wajib diisi',
			submit: 'Kirim jawaban',
			clear: 'Hapus'
		},
		list: {
			legend: 'Tuliskan jawaban Anda',
			legendExactly: (n) => `Berikan ${n} jawaban`,
			entry: (n) => `Jawaban ${n}`,
			add: 'Tambah jawaban',
			remove: 'Hapus',
			submit: 'Kirim jawaban'
		},
		ranking: {
			legend: 'Urutkan semua pilihan',
			legendTop: (n) => `Urutkan ${n} pilihan teratas Anda`,
			legendBetween: (min, max) => `Urutkan antara ${min} dan ${max} pilihan`,
			empty: 'Pilih opsi di bawah ini sesuai urutan yang paling Anda sukai',
			add: 'Masukkan ke urutan',
			remove: 'Keluarkan dari urutan',
			moveUp: 'Pindahkan ke atas',
			moveDown: 'Pindahkan ke bawah',
			notRanked: 'Belum diurutkan',
			submit: 'Kirim urutan'
		}
	}
};

export function getUiText(lang: string | null | undefined): UiText {
	return UI[toLang(lang)];
}

/**
 * The welcome notice split around the contact address, so it can be drawn
 * as a link wherever the language puts it.
 */
export function splitWithdraw(text: string): [before: string, after: string] {
	const i = text.indexOf('{email}');
	return i === -1 ? [text, ''] : [text.slice(0, i), text.slice(i + '{email}'.length)];
}
