// Landings: pages with their own design. The `pages` entry keeps the route, title, SEO and translations;
// its `template` field picks the design, and the texts, photos and links of that design live in one entry
// of the landing's own collection (landing_home, ...), translated like a page. No fallback: a landing
// without its data in the page's locale is not rendered in that locale.
import { getEmDashEntry } from "emdash";
import type { Locale } from "../i18n/ui";
import type { ImageValue } from "./media";
import { localizeHref } from "./links";

/** template value of a page -> collection of its landing data. Every landing entry has the slug of the
 * Spanish page it belongs to (inicio, institucional, nivel-inicial...), in every locale:
 * the code never hardcodes an entry slug, and renaming a page means renaming its landing entry too. */
export const LANDINGS: Record<string, { collection: string }> = {
	home: { collection: "landing_home" },
	institucional: { collection: "landing_institucional" },
	niveles: { collection: "landing_niveles" },
	nivel: { collection: "landing_nivel" },
	idiomas: { collection: "landing_idiomas" },
	asociacion: { collection: "landing_asociacion" },
	expo_uni: { collection: "landing_expo_uni" },
	inscripciones: { collection: "landing_inscripciones" },
	contacto: { collection: "landing_contacto" },
	exalumnos: { collection: "landing_exalumnos" },
};

export type LandingKey = "home" | "institucional" | "niveles" | "nivel" | "idiomas" | "asociacion" | "expo_uni" | "inscripciones" | "contacto" | "exalumnos";

export function landingKey(template: unknown): LandingKey | null {
	return typeof template === "string" && template in LANDINGS ? (template as LandingKey) : null;
}

/** `pageSlug`: slug of the Spanish version of the page, which is also the slug of its landing entry */
export async function loadLanding<T>(key: LandingKey, locale: Locale, pageSlug: string | undefined): Promise<T | null> {
	if (!pageSlug) return null;
	const { entry, fallbackLocale } = await getEmDashEntry(LANDINGS[key].collection, pageSlug, { locale });
	if (!entry || fallbackLocale) return null;
	return entry.data as T;
}

/** File field value (video, PDF) -> public URL */
export interface FileValue {
	id: string;
	src?: string;
	url?: string;
	filename?: string;
	mimeType?: string;
	meta?: { storageKey?: string };
}
export function fileUrl(file: FileValue | null | undefined): string | null {
	if (!file) return null;
	if (file.meta?.storageKey) return `/_emdash/api/media/file/${file.meta.storageKey}`;
	return file.url ?? file.src ?? null;
}

/** Internal links of a landing, written with the Spanish path, resolved for the page locale */
export async function hrefs<T extends Record<string, string | undefined>>(links: T, locale: Locale): Promise<T> {
	const entries = await Promise.all(
		Object.entries(links).map(async ([k, v]) => [k, v ? await localizeHref(v, locale) : v] as const),
	);
	return Object.fromEntries(entries) as T;
}

export const hasImage = (image: ImageValue | null | undefined): image is ImageValue => Boolean(image?.id || image?.src);
