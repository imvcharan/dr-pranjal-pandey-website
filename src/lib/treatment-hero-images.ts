import type { EditorialImage } from "@/lib/editorial-content";
import { treatments } from "@/lib/editorial-content";
import { getUniqueEditorialCardImages } from "@/lib/editorial-workflows.mjs";

function heroImage(src: string, width: number, height: number): EditorialImage {
  return { src, alt: "", width, height };
}

const spineHero = heroImage("/images/treatment-heroes/spine-treatment.png", 1816, 693);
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
const backPainHero = heroImage("/images/treatment-heroes/back-pain.png", 2000, 550);
const cerebralPalsyHero = heroImage(
  "/images/treatment-heroes/cerebral-palsy.png",
  2000,
  634,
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
  "hydrocephalus": cerebralPalsyHero,
  "headache-treatment": heroImage("/images/treatment-heroes/headache.png", 2000, 650),
  "migraine-treatment": heroImage("/images/treatment-heroes/migraine.png", 2000, 663),
  "neuro-infections-treatment": infectionHero,
  "back-pain-treatment": backPainHero,
  "spine-disorders-treatment": spineHero,
  "epilepsy-treatment": heroImage("/images/treatment-heroes/epilepsy.png", 2000, 730),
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

const unsuitableLegacyCardImages = [
  treatments.find((entry) => entry.slug === "hydrocephalus")?.featuredImage?.src,
  treatments.find((entry) => entry.slug === "cerebral-palsy-treatment")?.featuredImage?.src,
].filter((src): src is string => Boolean(src));
const legacyStrokeImage = treatments.find(
  (entry) => entry.slug === "stroke-paralysis-treatment",
)?.featuredImage;
const strokeCardImage: EditorialImage = {
  src: "/images/site-content/stroke-paralysis-d6b10b863c.png",
  alt: "Illustration representing stroke-related paralysis",
  width: 1080,
  height: 1080,
};

export function getUniqueTreatmentCardImages(
  entries: Array<{ slug: string; featuredImage: EditorialImage | null }>,
) {
  return getUniqueEditorialCardImages(
    entries.map(({ slug, featuredImage }) => {
      if (slug === "stroke-paralysis-treatment" && featuredImage?.src === legacyStrokeImage?.src) {
        return { slug, image: strokeCardImage };
      }
      if (slug === "dementia-treatment" && featuredImage) {
        return {
          slug,
          image: {
            ...featuredImage,
            alt: "Medical illustration of the brain for dementia information",
          },
        };
      }
      return { slug, image: featuredImage };
    }),
    unsuitableLegacyCardImages,
  );
}
