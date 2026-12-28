import type { Supplier } from "./types";

const RETAILERS: Record<string, string> = {
  "bandjfabrics.com": "B&J Fabrics",
  "primefabrics.com": "Prime Fabrics",
  "fashionfabricsclub.com": "Fashion Fabrics Club",
  "fabrics-fabrics.com": "Fabrics & Fabrics",
  "fabricmartfabrics.com": "Fabric Mart",
  "moodfabrics.com": "Mood Fabrics",
  "califabrics.com": "Cali Fabrics",
  "nydesignerfabrics.com": "NY Designer Fabrics",
  "denverfabrics.com": "Denver Fabrics",
  "gstreetfabrics.com": "G Street Fabrics",
  "marcytilton.com": "Marcy Tilton",
  "wearethefabricstore.com": "The Fabric Store",
  "metrotextilesnyc.com": "Metro Textiles",
  "fabrichousenyc.com": "Fabric House NYC",
  "zarinfabrics.com": "Zarin Fabrics",
  "bluemoonfabrics.com": "Blue Moon Fabrics",
  "fabricwholesaledirect.com": "Fabric Wholesale Direct",
  "fabworks.co.uk": "Fabworks",
  "britexfabrics.com": "Britex Fabrics",
};

export function retailerName(host: string | null | undefined) {
  if (!host) return "Cloth Hunt";
  const key = host.replace(/^www\./, "").toLowerCase();
  if (RETAILERS[key]) return RETAILERS[key];
  return key.replace(/\.(com|co\.uk|net|org)$/i, "").replace(/[-_.]/g, " ");
}

function blankPlace(value: string | null | undefined) {
  if (!value) return true;
  return /unspecified|see website|not published|online|ask supplier|confirm/i.test(value.trim());
}

export function placeLine(supplier: Pick<Supplier, "location" | "country">) {
  const location = supplier.location?.trim() ?? "";
  const country = supplier.country?.trim() ?? "";
  const locationOk = !blankPlace(location);
  const countryOk = !blankPlace(country);
  if (locationOk && countryOk && !location.toLowerCase().includes(country.toLowerCase())) return `${location} · ${country}`;
  if (locationOk) return location;
  if (countryOk) return country;
  return null;
}

export function specialtyLine(supplier: Pick<Supplier, "name" | "specialties" | "description">) {
  const specialty = supplier.specialties.map((item) => item.trim()).filter(Boolean).slice(0, 2);
  if (specialty.length) {
    const line = specialty.join(". ");
    return /[.!?]$/.test(line) ? line : `${line}.`;
  }
  return supplier.description
    .replace(/^.+ is a Cloth Hunt verified direct-link supplier\.\s*/i, "")
    .replace(/\s*Open the supplier site to confirm stock, price, and minimums\.?/i, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function standingLine(verification: string) {
  if (verification === "verified_direct") return "Verified direct";
  if (verification === "public_registry") return "Public listing";
  return "Unverified";
}

export function priceValue(snapshot: string | null | undefined) {
  const match = snapshot?.match(/\$(\d+(?:\.\d+)?)/);
  return match ? Number(match[1]) : null;
}

export function priceBand(snapshot: string | null | undefined) {
  const value = priceValue(snapshot);
  if (value == null) return "unpriced";
  if (value < 25) return "under-25";
  if (value < 80) return "mid";
  return "over-80";
}
