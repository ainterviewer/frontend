// Text for the "Report this question" flow shown during an interview.
//
// Owned by the frontend and selected by language, exactly like `modalText.ts`
// (there is no i18n framework in this repo); unknown languages fall back to
// English. The languages are those in `lang.ts`.
//
// The reason keys are the generated `ReportReason` union, so a reason added on
// the backend fails to type-check here until it has copy in every language --
// which is the point. A respondent being asked something offensive should not
// be shown an untranslated label.

import type { ReportReason } from '$lib/api';

import { type Lang, toLang } from './lang';

export interface ReportText {
	/** Tooltip and accessible name of the flag button beside a question. */
	trigger_label: string;
	title: string;
	intro: string;
	reasons: Record<ReportReason, string>;
	comment_label: string;
	comment_placeholder: string;
	/** Shown under the textarea when `other` is chosen, which says nothing alone. */
	comment_required_hint: string;
	cancel: string;
	submit: string;
	submitting: string;
	error: string;
	/** The acknowledgement, and the skip the respondent may decline. */
	thanks_title: string;
	thanks_text: string;
	skip_prompt: string;
	skip_confirm: string;
	skip_decline: string;
	/** Dismisses the acknowledgement when there is no skip to offer. */
	close: string;
}

const REPORT: Record<Lang, ReportText> = {
	EN: {
		trigger_label: 'Report this question',
		title: 'Report this question',
		intro:
			'Let the research team know what is wrong with this question. Your report is read alongside the interview.',
		reasons: {
			inappropriate: 'Inappropriate',
			offensive: 'Offensive',
			irrelevant: 'Irrelevant',
			other: 'Something else'
		},
		comment_label: 'Anything you would like to add? (optional)',
		comment_placeholder: 'Tell us more about what is wrong with this question…',
		comment_required_hint: 'Please tell us briefly what is wrong.',
		cancel: 'Cancel',
		submit: 'Report',
		submitting: 'Reporting…',
		error: 'Your report could not be sent. Please try again.',
		thanks_title: 'Thank you',
		thanks_text: 'Your report has been recorded and will be reviewed.',
		skip_prompt: 'Would you like to skip this question?',
		skip_confirm: 'Skip the question',
		skip_decline: 'Answer it anyway',
		close: 'Close'
	},
	DA: {
		trigger_label: 'Rapportér dette spørgsmål',
		title: 'Rapportér dette spørgsmål',
		intro:
			'Fortæl forskerholdet, hvad der er galt med dette spørgsmål. Din rapport læses sammen med interviewet.',
		reasons: {
			inappropriate: 'Upassende',
			offensive: 'Krænkende',
			irrelevant: 'Irrelevant',
			other: 'Noget andet'
		},
		comment_label: 'Er der noget, du vil tilføje? (valgfrit)',
		comment_placeholder: 'Fortæl os mere om, hvad der er galt med dette spørgsmål…',
		comment_required_hint: 'Fortæl os kort, hvad der er galt.',
		cancel: 'Annullér',
		submit: 'Rapportér',
		submitting: 'Rapporterer…',
		error: 'Din rapport kunne ikke sendes. Prøv venligst igen.',
		thanks_title: 'Tak',
		thanks_text: 'Din rapport er gemt og vil blive gennemgået.',
		skip_prompt: 'Vil du springe dette spørgsmål over?',
		skip_confirm: 'Spring spørgsmålet over',
		skip_decline: 'Svar alligevel',
		close: 'Luk'
	},
	DE: {
		trigger_label: 'Diese Frage melden',
		title: 'Diese Frage melden',
		intro:
			'Teilen Sie dem Forschungsteam mit, was an dieser Frage falsch ist. Ihre Meldung wird zusammen mit dem Interview gelesen.',
		reasons: {
			inappropriate: 'Unangemessen',
			offensive: 'Beleidigend',
			irrelevant: 'Irrelevant',
			other: 'Etwas anderes'
		},
		comment_label: 'Möchten Sie etwas hinzufügen? (optional)',
		comment_placeholder: 'Erzählen Sie uns mehr darüber, was an dieser Frage falsch ist…',
		comment_required_hint: 'Bitte teilen Sie uns kurz mit, was falsch ist.',
		cancel: 'Abbrechen',
		submit: 'Melden',
		submitting: 'Wird gemeldet…',
		error: 'Ihre Meldung konnte nicht gesendet werden. Bitte versuchen Sie es erneut.',
		thanks_title: 'Vielen Dank',
		thanks_text: 'Ihre Meldung wurde gespeichert und wird geprüft.',
		skip_prompt: 'Möchten Sie diese Frage überspringen?',
		skip_confirm: 'Frage überspringen',
		skip_decline: 'Trotzdem beantworten',
		close: 'Schließen'
	},
	ES: {
		trigger_label: 'Denunciar esta pregunta',
		title: 'Denunciar esta pregunta',
		intro:
			'Cuéntale al equipo de investigación qué le pasa a esta pregunta. Tu denuncia se lee junto con la entrevista.',
		reasons: {
			inappropriate: 'Inapropiada',
			offensive: 'Ofensiva',
			irrelevant: 'Irrelevante',
			other: 'Otra cosa'
		},
		comment_label: '¿Quieres añadir algo? (opcional)',
		comment_placeholder: 'Cuéntanos más sobre qué le pasa a esta pregunta…',
		comment_required_hint: 'Cuéntanos brevemente qué le pasa.',
		cancel: 'Cancelar',
		submit: 'Denunciar',
		submitting: 'Enviando…',
		error: 'No se pudo enviar tu denuncia. Inténtalo de nuevo.',
		thanks_title: 'Gracias',
		thanks_text: 'Tu denuncia se ha registrado y será revisada.',
		skip_prompt: '¿Quieres omitir esta pregunta?',
		skip_confirm: 'Omitir la pregunta',
		skip_decline: 'Responder de todos modos',
		close: 'Cerrar'
	},
	FR: {
		trigger_label: 'Signaler cette question',
		title: 'Signaler cette question',
		intro:
			"Indiquez à l'équipe de recherche ce qui ne va pas avec cette question. Votre signalement est lu avec l'entretien.",
		reasons: {
			inappropriate: 'Inappropriée',
			offensive: 'Offensante',
			irrelevant: 'Hors sujet',
			other: 'Autre chose'
		},
		comment_label: 'Souhaitez-vous ajouter quelque chose ? (facultatif)',
		comment_placeholder: 'Dites-nous en plus sur ce qui ne va pas avec cette question…',
		comment_required_hint: 'Dites-nous brièvement ce qui ne va pas.',
		cancel: 'Annuler',
		submit: 'Signaler',
		submitting: 'Envoi…',
		error: "Votre signalement n'a pas pu être envoyé. Veuillez réessayer.",
		thanks_title: 'Merci',
		thanks_text: 'Votre signalement a été enregistré et sera examiné.',
		skip_prompt: 'Souhaitez-vous passer cette question ?',
		skip_confirm: 'Passer la question',
		skip_decline: 'Y répondre quand même',
		close: 'Fermer'
	},
	AR: {
		trigger_label: 'الإبلاغ عن هذا السؤال',
		title: 'الإبلاغ عن هذا السؤال',
		intro: 'يُرجى إخبار فريق البحث بالمشكلة في هذا السؤال. سيُقرأ بلاغك إلى جانب المقابلة.',
		reasons: {
			inappropriate: 'غير لائق',
			offensive: 'مسيء',
			irrelevant: 'غير ذي صلة',
			other: 'سبب آخر'
		},
		comment_label: 'هل تودّ إضافة شيء؟ (اختياري)',
		comment_placeholder: 'أخبرنا المزيد عن المشكلة في هذا السؤال…',
		comment_required_hint: 'يُرجى إخبارنا باختصار بالمشكلة.',
		cancel: 'إلغاء',
		submit: 'إبلاغ',
		submitting: 'جارٍ الإبلاغ…',
		error: 'تعذّر إرسال بلاغك. يُرجى المحاولة مرة أخرى.',
		thanks_title: 'شكرًا لك',
		thanks_text: 'تم تسجيل بلاغك وستتم مراجعته.',
		skip_prompt: 'هل تودّ تخطي هذا السؤال؟',
		skip_confirm: 'تخطي السؤال',
		skip_decline: 'الإجابة عنه على أي حال',
		close: 'إغلاق'
	},
	SW: {
		trigger_label: 'Ripoti swali hili',
		title: 'Ripoti swali hili',
		intro:
			'Waeleze timu ya utafiti tatizo la swali hili. Ripoti yako itasomwa pamoja na mahojiano.',
		reasons: {
			inappropriate: 'Lisilofaa',
			offensive: 'La kuudhi',
			irrelevant: 'Lisilohusika',
			other: 'Sababu nyingine'
		},
		comment_label: 'Je, kuna chochote ungependa kuongeza? (si lazima)',
		comment_placeholder: 'Tueleze zaidi kuhusu tatizo la swali hili…',
		comment_required_hint: 'Tafadhali tueleze kwa ufupi tatizo ni nini.',
		cancel: 'Ghairi',
		submit: 'Ripoti',
		submitting: 'Inaripoti…',
		error: 'Ripoti yako haikuweza kutumwa. Tafadhali jaribu tena.',
		thanks_title: 'Asante',
		thanks_text: 'Ripoti yako imehifadhiwa na itakaguliwa.',
		skip_prompt: 'Je, ungependa kuruka swali hili?',
		skip_confirm: 'Ruka swali',
		skip_decline: 'Lijibu hata hivyo',
		close: 'Funga'
	},
	RW: {
		trigger_label: 'Menyekanisha iki kibazo',
		title: 'Menyekanisha iki kibazo',
		intro:
			"Menyesha itsinda ry'ubushakashatsi ikitagenda neza kuri iki kibazo. Raporo yawe isomwa hamwe n'ikiganiro.",
		reasons: {
			inappropriate: 'Kidakwiye',
			offensive: 'Gitukana',
			irrelevant: 'Kidafite aho gihuriye',
			other: 'Ikindi'
		},
		comment_label: 'Hari icyo wifuza kongeraho? (si ngombwa)',
		comment_placeholder: 'Tubwire byinshi ku kitagenda neza kuri iki kibazo…',
		comment_required_hint: 'Tubwire muri make ikitagenda neza.',
		cancel: 'Reka',
		submit: 'Menyekanisha',
		submitting: 'Birimo koherezwa…',
		error: 'Raporo yawe ntiyashoboye koherezwa. Ongera ugerageze.',
		thanks_title: 'Urakoze',
		thanks_text: 'Raporo yawe yakiriwe kandi izasuzumwa.',
		skip_prompt: 'Wifuza gusimbuka iki kibazo?',
		skip_confirm: 'Simbuka ikibazo',
		skip_decline: 'Gisubize uko byagenda kose',
		close: 'Funga'
	},
	HT: {
		trigger_label: 'Siyale kesyon sa a',
		title: 'Siyale kesyon sa a',
		intro:
			'Fè ekip rechèch la konnen sa ki pa bon nan kesyon sa a. Y ap li rapò ou a ansanm ak entèvyou a.',
		reasons: {
			inappropriate: 'Pa apwopriye',
			offensive: 'Ofansan',
			irrelevant: 'Pa gen rapò',
			other: 'Yon lòt bagay'
		},
		comment_label: 'Èske gen yon lòt bagay ou ta renmen ajoute? (pa obligatwa)',
		comment_placeholder: 'Di nou plis sou sa ki pa bon nan kesyon sa a…',
		comment_required_hint: 'Tanpri di nou an kout sa ki pa bon.',
		cancel: 'Anile',
		submit: 'Siyale',
		submitting: 'N ap voye…',
		error: 'Nou pa t ka voye rapò ou a. Tanpri eseye ankò.',
		thanks_title: 'Mèsi',
		thanks_text: 'Nou anrejistre rapò ou a, epi y ap egzamine l.',
		skip_prompt: 'Èske ou ta renmen sote kesyon sa a?',
		skip_confirm: 'Sote kesyon an',
		skip_decline: 'Reponn li kanmenm',
		close: 'Fèmen'
	},
	PT: {
		trigger_label: 'Denunciar esta pergunta',
		title: 'Denunciar esta pergunta',
		intro:
			'Diga aos responsáveis pelo estudo o que está errado nesta pergunta. A sua denúncia é lida juntamente com a entrevista.',
		reasons: {
			inappropriate: 'Inapropriada',
			offensive: 'Ofensiva',
			irrelevant: 'Irrelevante',
			other: 'Outro motivo'
		},
		comment_label: 'Quer acrescentar alguma coisa? (opcional)',
		comment_placeholder: 'Conte-nos mais sobre o que está errado nesta pergunta…',
		comment_required_hint: 'Diga-nos brevemente o que está errado.',
		cancel: 'Cancelar',
		submit: 'Denunciar',
		submitting: 'Envio em curso…',
		error: 'Não foi possível enviar a sua denúncia. Tente novamente.',
		thanks_title: 'Obrigado',
		thanks_text: 'A sua denúncia foi recebida e será analisada.',
		skip_prompt: 'Quer passar esta pergunta?',
		skip_confirm: 'Passar a pergunta',
		skip_decline: 'Responder mesmo assim',
		close: 'Fechar'
	},
	ID: {
		trigger_label: 'Laporkan pertanyaan ini',
		title: 'Laporkan pertanyaan ini',
		intro:
			'Beri tahu tim peneliti apa yang salah dengan pertanyaan ini. Laporan Anda dibaca bersama dengan wawancara.',
		reasons: {
			inappropriate: 'Tidak pantas',
			offensive: 'Menyinggung',
			irrelevant: 'Tidak relevan',
			other: 'Alasan lain'
		},
		comment_label: 'Ada yang ingin Anda tambahkan? (opsional)',
		comment_placeholder: 'Ceritakan lebih lanjut apa yang salah dengan pertanyaan ini…',
		comment_required_hint: 'Mohon jelaskan secara singkat apa yang salah.',
		cancel: 'Batal',
		submit: 'Laporkan',
		submitting: 'Mengirim laporan…',
		error: 'Laporan Anda tidak dapat dikirim. Silakan coba lagi.',
		thanks_title: 'Terima kasih',
		thanks_text: 'Laporan Anda telah dicatat dan akan ditinjau.',
		skip_prompt: 'Apakah Anda ingin melewati pertanyaan ini?',
		skip_confirm: 'Lewati pertanyaan',
		skip_decline: 'Tetap jawab',
		close: 'Tutup'
	}
};

/** The order the reasons are offered in, mildest first. */
export const REPORT_REASONS: ReportReason[] = ['irrelevant', 'inappropriate', 'offensive', 'other'];

export function getReportText(lang: string | undefined): ReportText {
	return REPORT[toLang(lang)];
}
