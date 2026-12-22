import type { EditorialImage } from "@/lib/editorial-content";
import { treatments } from "@/lib/editorial-content";
import { getUniqueEditorialCardImages } from "@/lib/editorial-workflows.mjs";
import treatmentCardPhotoConfiguration from "@/data/treatment-card-photo-overrides.json";

function heroImage(src: string, width: number, height: number): EditorialImage {
  return { src, alt: "", width, height };
}

const spineHero = heroImage("/images/treatment-heroes/back-pain.png", 2000, 550);
const brainHero = heroImage(
  "/images/treatment-heroes/brain-tumor-treatment.jpg",
  2560,
  883,
);
const infectionHero = heroImage(
  "/images/treatment-heroes/neuro-infections.png",
  2000,
  877,
);
const cerebralPalsyHero = heroImage(
  "/images/treatment-heroes/cerebral-palsy.png",
  2000,
  634,
);
const hydrocephalusHero = heroImage(
  "/images/site-content/pexels-photo-30686717-30686717-1-scaled-r3rsqta0sflt46rulqj0e5cqguv7bt3wy94gnqycrs-83acfcc002.jpg",
  450,
  580,
);
const epilepsyHero = heroImage(
  "/images/site-content/pexels-photo-6011657-6011657-scaled-r3td78t0x594zzay09d7ld4dkolou0bdmhswapy8b4-cdb8814cff.jpg",
  500,
  680,
);

export const treatmentHeroImages: Record<string, EditorialImage> = {
  "neurocysticercosis": infectionHero,
  "minimally-invasive-spine-surgery": spineHero,
  "intradural-extramedullar-tumor": spineHero,
  "atlanto-axial-dislocation": spineHero,
  "cervical-spondylotic-myleopathy": spineHero,
  "spondylolisthesis": spineHero,
  "lumbar-pivd": spineHero,
  "sciatica": spineHero,
  "endoscopic-brain-surgery": brainHero,
  "chronic-subdural-hematoma": brainHero,
  "hydrocephalus": hydrocephalusHero,
  "headache-treatment": heroImage("/images/treatment-heroes/headache.png", 2000, 650),
  "migraine-treatment": heroImage("/images/treatment-heroes/migraine.png", 2000, 663),
  "neuro-infections-treatment": infectionHero,
  "back-pain-treatment": spineHero,
  "spine-disorders-treatment": spineHero,
  "epilepsy-treatment": epilepsyHero,
  "dementia-treatment": heroImage("/images/treatment-heroes/dementia.png", 2000, 622),
  "parkinsons-disease-treatment": heroImage(
    "/images/treatment-heroes/parkinsons-disease.png",
    2000,
    654,
  ),
  "cerebral-palsy-treatment": cerebralPalsyHero,
  "stroke-paralysis-treatment": heroImage(
    "/images/treatment-heroes/stroke-paralysis.png",
    2000,
    596,
  ),
  "brain-hemorrhage-treatment": brainHero,
  "brain-tumor-surgery-delhi": brainHero,
};

export function getTreatmentHeroImage(
  slug: string,
  fallback: EditorialImage | null,
): EditorialImage | null {
  return treatmentHeroImages[slug] ?? fallback;
}

const legacyImagesToReplace = new Set(
  treatmentCardPhotoConfiguration.legacyImagesToReplace,
);
const treatmentCardPhotoOverrides: Record<string, EditorialImage> =
  treatmentCardPhotoConfiguration.imageOverrides;
const unsuitableLegacyCardImages = treatmentCardPhotoConfiguration.legacyImagesToReplace
  .map((slug) => treatments.find((entry) => entry.slug === slug)?.featuredImage?.src)
  .filter((src): src is string => Boolean(src));

export function getUniqueTreatmentCardImages(
  entries: Array<{ slug: string; featuredImage: EditorialImage | null }>,
) {
  return getUniqueEditorialCardImages(
    entries.map(({ slug, featuredImage }) => {
      const importedImage = treatments.find((entry) => entry.slug === slug)?.featuredImage;
      if (featuredImage?.src === importedImage?.src) {
        const replacement = treatmentCardPhotoOverrides[slug];
        if (replacement) {
          return { slug, image: replacement };
        }
        if (legacyImagesToReplace.has(slug)) {
          return { slug, image: null };
        }
      }
      return { slug, image: featuredImage };
    }),
    unsuitableLegacyCardImages,
  );
}
