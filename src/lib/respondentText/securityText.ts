// Text for the modal a security intervention is shown in.
//
// The intervention's own message is written by the project and arrives with it;
// only the title and the buttons are owned here. Like `modalText.ts`, selected
// by language with an English fallback.

import type { SecurityIntervention } from '$lib/api';

import { type Lang, toLang } from './lang';

type Action = SecurityIntervention['action'];

export interface SecurityText {
	title: string;
	/** Closes an intervention the respondent cannot override. */
	acknowledge: string;
	/** Per action: let it go ahead, or carry on as before. */
	accept: Record<Action, string>;
	override: Record<Action, string>;
}

const TEXT: Record<Lang, SecurityText> = {
	EN: {
		title: 'Safety check',
		acknowledge: 'OK',
		accept: {
			end_interview: 'End the interview',
			skip_section: 'Move on to the next topic',
			skip_probes: 'Move on to the next question'
		},
		override: {
			end_interview: 'Continue the interview',
			skip_section: 'Keep going with this topic',
			skip_probes: 'Keep answering this question'
		}
	},
	DA: {
		title: 'Sikkerhedstjek',
		acknowledge: 'OK',
		accept: {
			end_interview: 'Afslut interviewet',
			skip_section: 'Gå videre til næste emne',
			skip_probes: 'Gå videre til næste spørgsmål'
		},
		override: {
			end_interview: 'Fortsæt interviewet',
			skip_section: 'Bliv ved dette emne',
			skip_probes: 'Bliv ved dette spørgsmål'
		}
	},
	DE: {
		title: 'Sicherheitsprüfung',
		acknowledge: 'OK',
		accept: {
			end_interview: 'Interview beenden',
			skip_section: 'Zum nächsten Thema',
			skip_probes: 'Zur nächsten Frage'
		},
		override: {
			end_interview: 'Interview fortsetzen',
			skip_section: 'Bei diesem Thema bleiben',
			skip_probes: 'Bei dieser Frage bleiben'
		}
	},
	ES: {
		title: 'Control de seguridad',
		acknowledge: 'Aceptar',
		accept: {
			end_interview: 'Terminar la entrevista',
			skip_section: 'Pasar al siguiente tema',
			skip_probes: 'Pasar a la siguiente pregunta'
		},
		override: {
			end_interview: 'Continuar la entrevista',
			skip_section: 'Seguir con este tema',
			skip_probes: 'Seguir con esta pregunta'
		}
	},
	FR: {
		title: 'Contrôle de sécurité',
		acknowledge: 'OK',
		accept: {
			end_interview: "Terminer l'entretien",
			skip_section: 'Passer au thème suivant',
			skip_probes: 'Passer à la question suivante'
		},
		override: {
			end_interview: "Poursuivre l'entretien",
			skip_section: 'Rester sur ce thème',
			skip_probes: 'Rester sur cette question'
		}
	},
	AR: {
		title: 'فحص الأمان',
		acknowledge: 'حسنًا',
		accept: {
			end_interview: 'إنهاء المقابلة',
			skip_section: 'الانتقال إلى الموضوع التالي',
			skip_probes: 'الانتقال إلى السؤال التالي'
		},
		override: {
			end_interview: 'متابعة المقابلة',
			skip_section: 'الاستمرار في هذا الموضوع',
			skip_probes: 'الاستمرار في الإجابة عن هذا السؤال'
		}
	},
	SW: {
		title: 'Ukaguzi wa usalama',
		acknowledge: 'Sawa',
		accept: {
			end_interview: 'Maliza mahojiano',
			skip_section: 'Endelea kwenye mada inayofuata',
			skip_probes: 'Endelea kwenye swali linalofuata'
		},
		override: {
			end_interview: 'Endelea na mahojiano',
			skip_section: 'Endelea na mada hii',
			skip_probes: 'Endelea kujibu swali hili'
		}
	},
	RW: {
		title: "Igenzura ry'umutekano",
		acknowledge: 'Sawa',
		accept: {
			end_interview: 'Soza ikiganiro',
			skip_section: 'Komeza ku ngingo ikurikira',
			skip_probes: 'Komeza ku kibazo gikurikira'
		},
		override: {
			end_interview: 'Komeza ikiganiro',
			skip_section: 'Guma kuri iyi ngingo',
			skip_probes: 'Komeza gusubiza iki kibazo'
		}
	},
	HT: {
		title: 'Verifikasyon sekirite',
		acknowledge: 'Dakò',
		accept: {
			end_interview: 'Fini entèvyou a',
			skip_section: 'Pase nan pwochen sijè a',
			skip_probes: 'Pase nan pwochen kesyon an'
		},
		override: {
			end_interview: 'Kontinye entèvyou a',
			skip_section: 'Rete sou sijè sa a',
			skip_probes: 'Kontinye reponn kesyon sa a'
		}
	},
	PT: {
		title: 'Verificação de segurança',
		acknowledge: 'OK',
		accept: {
			end_interview: 'Terminar a entrevista',
			skip_section: 'Seguir para o próximo tema',
			skip_probes: 'Seguir para a próxima pergunta'
		},
		override: {
			end_interview: 'Continuar a entrevista',
			skip_section: 'Continuar com este tema',
			skip_probes: 'Continuar a responder a esta pergunta'
		}
	},
	ID: {
		title: 'Pemeriksaan keamanan',
		acknowledge: 'OK',
		accept: {
			end_interview: 'Akhiri wawancara',
			skip_section: 'Lanjut ke topik berikutnya',
			skip_probes: 'Lanjut ke pertanyaan berikutnya'
		},
		override: {
			end_interview: 'Lanjutkan wawancara',
			skip_section: 'Tetap di topik ini',
			skip_probes: 'Lanjutkan menjawab pertanyaan ini'
		}
	}
};

export function getSecurityText(lang: string | undefined): SecurityText {
	return TEXT[toLang(lang)];
}
