"use client";

import type { EditorialImage, TreatmentSection } from "@/lib/editorial-content";
import {
  getTreatmentSectionTitle,
  hasTreatmentSectionContent,
  treatmentSectionDefinitions,
} from "@/lib/treatment-sections";
import { EditorialContentEditor } from "./content-editor";
import styles from "./admin.module.scss";

export function TreatmentSectionsEditor({
  title,
  sections,
  images,
}: {
  title: string;
  sections: TreatmentSection[];
  images: EditorialImage[];
}) {
  const sectionsByKey = new Map(sections.map((section) => [section.key, section]));

  return (
    <section className={`${styles.field} ${styles.wideField} ${styles.treatmentSectionsEditor}`}>
      <header>
        <h2>Treatment sections</h2>
        <p>
          Existing page text is prefilled where it fits these headings. Review
          the placement, and leave unsupported sections empty.
        </p>
      </header>
      <div className={styles.treatmentSectionList}>
        {treatmentSectionDefinitions.map((definition, index) => {
          const section = sectionsByKey.get(definition.key);
          if (!section) {
            throw new Error(`Missing treatment section: ${definition.key}`);
          }
          const sectionTitle = getTreatmentSectionTitle(definition.key, title);
          const editorId = `treatment-section-${definition.key}`;

          return (
            <details
              className={styles.treatmentSectionDetails}
              key={definition.key}
              open={hasTreatmentSectionContent(section.content)}
            >
              <summary className={styles.treatmentSectionSummary}>
                <span>{String(index + 1).padStart(2, "0")}</span>
                <strong>{sectionTitle}</strong>
                <span aria-hidden="true">⌄</span>
              </summary>
              <div className={styles.treatmentSectionBody}>
                <EditorialContentEditor
                  content={section.content}
                  images={images}
                  name={`treatmentSection-${section.key}`}
                  label={sectionTitle}
                  editorId={editorId}
                />
              </div>
            </details>
          );
        })}
      </div>
    </section>
  );
}
