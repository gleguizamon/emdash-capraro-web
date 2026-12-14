// Related reading pages of a generic page: the tabs above its title. The groups are the lists of links the
// landings already show (Institucional's "También en...", the pages of each level, Idiomas, ...), so the school
// edits them in one place, in the admin. A page takes the first group that links to it.
import { getEmDashEntry, getTranslations } from "emdash";
import type { Locale } from "../i18n/ui";
import { localizeHref } from "./links";

/** landing collection, its entry slug and the fields whose links form one group. The order matters: a page
 * linked from several sections (Uniforme reglamentario) belongs to the first one. */
const GROUPS: [collection: string, slug: string, fields: string[]][] = [
	["landing_institucional", "institucional", ["proposal_related"]],
	["landing_institucional", "institucional", ["building_link_href", "spaces", "management_link_href"]],
	["landing_inscripciones", "inscripciones", ["related", "initial_downloads", "primary_downloads", "secondary_downloads"]],
	["landing_idiomas", "idiomas", ["german_link_href", "english_link_href", "exchange_cta_href", "exchange_gallery_href"]],
	["landing_asociacion", "la-asociacion", ["purposes_links"]],
	["landing_expo_uni", "expo-uni", ["editions"]],
	["landing_nivel", "nivel-inicial", ["info", "more"]],
	["landing_nivel", "nivel-primario", ["info", "more"]],
	["landing_nivel", "nivel-secundario", ["info", "more"]],
];

export interface RelatedLink {
	label: string;
	href: string;
	current: boolean;
}

interface Found {
	path: string;
	label?: string;
}

/** Every internal link inside a field, with the short label next to it when it has one */
function linksIn(value: unknown, label?: string): Found[] {
	if (typeof value === "string") {
		return /^\/[^/?#\s][^?#\s]*$/.test(value) ? [{ path: value.replace(/\/+$/, ""), label }] : [];
	}
	if (Array.isArray(value)) return value.flatMap((v) => linksIn(v, label));
	if (value && typeof value === "object") {
		const item = value as { label?: string; title?: string; name?: string };
		return Object.values(value).flatMap((v) => linksIn(v, item.label ?? item.title ?? item.name ?? label));
	}
	return [];
}

/** `spanishSlug`: slug of the Spanish version of the current page, the one the landing links use */
export async function relatedLinks(spanishSlug: string, locale: Locale): Promise<RelatedLink[]> {
	const current = `/${spanishSlug}`;
	for (const [collection, slug, fields] of GROUPS) {
		const { entry, fallbackLocale } = await getEmDashEntry(collection, slug, { locale });
		if (!entry || fallbackLocale) continue;
		const data = entry.data as Record<string, unknown>;
		const found = fields.flatMap((field) => linksIn(data[field]));
		if (!found.some((l) => l.path === current)) continue;

		const unique = [...new Map(found.map((l) => [l.path, l])).values()];
		const links = await Promise.all(
			unique.map(async ({ path, label }) => {
				const { entry: page } = await getEmDashEntry("pages", path.slice(1), { locale: "es" });
				// Landings are sections, not reading pages
				if (!page || (page.data as { template?: string }).template) return null;
				let title = page.data.title as string;
				if (locale !== "es") {
					const { translations } = await getTranslations("pages", page.data.id);
					const tr = translations?.find((x) => x.locale === locale && x.status === "published" && x.slug);
					if (!tr?.slug) return null;
					const translated = await getEmDashEntry("pages", tr.slug, { locale });
					title = (translated.entry?.data.title as string | undefined) ?? title;
				}
				return { label: label ?? title, href: await localizeHref(path, locale), current: path === current };
			}),
		);
		const group = links.filter((l): l is RelatedLink => l !== null);
		return group.length > 1 ? group : [];
	}
	return [];
}
