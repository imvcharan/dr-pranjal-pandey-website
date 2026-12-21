"use client";

import {
  Children,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import type { TreatmentSectionKey } from "@/lib/editorial-content";

type ReaderSection = {
  key: TreatmentSectionKey;
  number: string;
  title: string;
};

const chapterDefinitions: {
  title: string;
  shortTitle: string;
  sectionKeys: TreatmentSectionKey[];
}[] = [
  {
    title: "Understand the condition",
    shortTitle: "Understand",
    sectionKeys: [
      "treatment-overview",
      "what-is",
      "why-needed",
      "symptoms",
      "causes-risk-factors",
      "who-needs",
    ],
  },
  {
    title: "Treatment options",
    shortTitle: "Treatment",
    sectionKeys: ["types", "how-it-works", "procedure", "benefits", "technology"],
  },
  {
    title: "Preparation & outcomes",
    shortTitle: "Aftercare",
    sectionKeys: ["preparation", "recovery", "results", "risks"],
  },
];

export function TreatmentSectionReader({
  sections,
  children,
}: {
  sections: ReaderSection[];
  children: ReactNode;
}) {
  const panels = Children.toArray(children);
  if (sections.length !== panels.length) {
    throw new Error("Treatment section reader requires one panel for each section.");
  }

  const [activeIndex, setActiveIndex] = useState(0);
  const [isSectionPickerOpen, setIsSectionPickerOpen] = useState(false);
  const activeSection = sections[activeIndex];
  const pickerId = useId();
  const pickerLabelId = useId();
  const pickerRef = useRef<HTMLDivElement>(null);
  const pickerTriggerRef = useRef<HTMLButtonElement>(null);
  const pickerOptionRefs = useRef<Array<HTMLDivElement | null>>([]);
  const visibleChapters = chapterDefinitions.flatMap((chapter) => {
    const startIndex = sections.findIndex((section) =>
      chapter.sectionKeys.includes(section.key),
    );
    return startIndex < 0 ? [] : [{ ...chapter, startIndex }];
  });
  const activeChapterIndex = visibleChapters.reduce(
    (currentIndex, chapter, index) =>
      activeIndex >= chapter.startIndex ? index : currentIndex,
    0,
  );

  function scrollToSection(section: ReaderSection, behavior: ScrollBehavior) {
    window.requestAnimationFrame(() => {
      document
        .getElementById(`treatment-section-${section.key}`)
        ?.scrollIntoView({ behavior, block: "start" });
    });
  }

  function selectSection(index: number) {
    const section = sections[index];
    if (!section) {
      return;
    }

    setActiveIndex(index);
    const hash = `#treatment-section-${section.key}`;
    if (window.location.hash !== hash) {
      window.history.pushState(null, "", hash);
    }
    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "auto"
      : "smooth";
    scrollToSection(section, behavior);
  }

  function openSectionPicker(index: number) {
    setIsSectionPickerOpen(true);
    window.requestAnimationFrame(() => pickerOptionRefs.current[index]?.focus());
  }

  function chooseSection(index: number) {
    selectSection(index);
    setIsSectionPickerOpen(false);
    window.requestAnimationFrame(() => pickerTriggerRef.current?.focus());
  }

  function handlePickerTriggerKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      openSectionPicker(activeIndex);
    } else if (event.key === "Home") {
      event.preventDefault();
      openSectionPicker(0);
    } else if (event.key === "End") {
      event.preventDefault();
      openSectionPicker(sections.length - 1);
    } else if (event.key === "Escape" && isSectionPickerOpen) {
      setIsSectionPickerOpen(false);
    }
  }

  function handlePickerOptionKeyDown(
    event: KeyboardEvent<HTMLDivElement>,
    index: number,
  ) {
    let nextIndex: number | undefined;
    if (event.key === "ArrowDown") {
      nextIndex = (index + 1) % sections.length;
    } else if (event.key === "ArrowUp") {
      nextIndex = (index - 1 + sections.length) % sections.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = sections.length - 1;
    } else if (event.key === "Escape") {
      event.preventDefault();
      setIsSectionPickerOpen(false);
      pickerTriggerRef.current?.focus();
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      chooseSection(index);
    }

    if (nextIndex !== undefined) {
      event.preventDefault();
      pickerOptionRefs.current[nextIndex]?.focus();
    }
  }

  useEffect(() => {
    const syncFromLocation = () => {
      const sectionKey = window.location.hash.slice("#treatment-section-".length);
      const index = sections.findIndex((section) => section.key === sectionKey);
      if (index < 0) {
        return;
      }

      setActiveIndex(index);
      scrollToSection(sections[index], "auto");
    };

    syncFromLocation();
    window.addEventListener("hashchange", syncFromLocation);
    window.addEventListener("popstate", syncFromLocation);
    return () => {
      window.removeEventListener("hashchange", syncFromLocation);
      window.removeEventListener("popstate", syncFromLocation);
    };
  }, [sections]);

  useEffect(() => {
    if (!isSectionPickerOpen) {
      return;
    }

    const closeOnOutsidePointer = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !pickerRef.current?.contains(event.target)
      ) {
        setIsSectionPickerOpen(false);
      }
    };

    document.addEventListener("pointerdown", closeOnOutsidePointer);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsidePointer);
    };
  }, [isSectionPickerOpen]);

  return (
    <div className="treatment-section-reader">
      <div className="treatment-reader-navigation">
        <div className="treatment-reader-header">
          <div>
            <p className="treatment-reader-eyebrow">Treatment guide</p>
            <p className="treatment-reader-current" aria-live="polite" aria-atomic="true">
              <span>Section {activeIndex + 1} of {sections.length}</span>
              <strong>{activeSection.title}</strong>
            </p>
          </div>
          <div
            className="treatment-reader-select"
            onBlur={(event) => {
              if (
                !(event.relatedTarget instanceof Node) ||
                !event.currentTarget.contains(event.relatedTarget)
              ) {
                setIsSectionPickerOpen(false);
              }
            }}
            ref={pickerRef}
          >
            <span className="treatment-reader-select-label" id={pickerLabelId}>
              Jump to a section
            </span>
            <button
              aria-controls={pickerId}
              aria-expanded={isSectionPickerOpen}
              aria-haspopup="listbox"
              aria-label={`Jump to a section. Current section: ${activeSection.title}. Section ${activeIndex + 1} of ${sections.length}.`}
              className={
                isSectionPickerOpen
                  ? "treatment-reader-select-trigger is-open"
                  : "treatment-reader-select-trigger"
              }
              onClick={() =>
                isSectionPickerOpen
                  ? setIsSectionPickerOpen(false)
                  : openSectionPicker(activeIndex)
              }
              onKeyDown={handlePickerTriggerKeyDown}
              ref={pickerTriggerRef}
              type="button"
            >
              <span className="treatment-reader-select-current">
                <span aria-hidden="true" className="treatment-reader-select-number">
                  {activeSection.number}
                </span>
                <span className="treatment-reader-select-title">
                  {activeSection.title}
                </span>
              </span>
              <svg
                aria-hidden="true"
                className="treatment-reader-select-chevron"
                fill="none"
                viewBox="0 0 20 20"
              >
                <path
                  d="m5 7.5 5 5 5-5"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="1.8"
                />
              </svg>
            </button>
            <div
              aria-labelledby={pickerLabelId}
              className="treatment-reader-select-menu"
              hidden={!isSectionPickerOpen}
              id={pickerId}
              role="listbox"
            >
              <div aria-hidden="true" className="treatment-reader-select-menu-heading">
                <span>Sections in this guide</span>
                <span>{sections.length} sections</span>
              </div>
              <div className="treatment-reader-select-options">
                {sections.map((section, index) => (
                  <div
                    aria-label={`Section ${section.number}: ${section.title}`}
                    aria-selected={activeIndex === index}
                    className={
                      activeIndex === index
                        ? "treatment-reader-select-option is-selected"
                        : "treatment-reader-select-option"
                    }
                    key={section.key}
                    onClick={() => chooseSection(index)}
                    onKeyDown={(event) => handlePickerOptionKeyDown(event, index)}
                    ref={(element) => {
                      pickerOptionRefs.current[index] = element;
                    }}
                    role="option"
                    tabIndex={-1}
                  >
                    <span aria-hidden="true" className="treatment-reader-select-option-number">
                      {section.number}
                    </span>
                    <span className="treatment-reader-select-option-title">
                      {section.title}
                    </span>
                    <svg
                      aria-hidden="true"
                      className="treatment-reader-select-option-check"
                      fill="none"
                      viewBox="0 0 20 20"
                    >
                      <path
                        d="m4.5 10.5 3.5 3.5 7.5-8"
                        stroke="currentColor"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                      />
                    </svg>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <nav className="treatment-reader-chapters" aria-label="Treatment guide chapters">
          {visibleChapters.map((chapter, index) => (
            <button
              aria-label={`Go to chapter ${index + 1}: ${chapter.title}`}
              aria-pressed={activeChapterIndex === index}
              className={
                activeChapterIndex === index
                  ? "treatment-reader-chapter is-active"
                  : "treatment-reader-chapter"
              }
              key={chapter.title}
              onClick={() => selectSection(chapter.startIndex)}
              type="button"
            >
              <span>0{index + 1}</span>
              {chapter.shortTitle}
            </button>
          ))}
        </nav>

        <div
          aria-label="Treatment reading progress"
          aria-valuemax={sections.length}
          aria-valuemin={0}
          aria-valuenow={activeIndex + 1}
          className="treatment-reader-progress"
          role="progressbar"
        >
          <span style={{ width: `${((activeIndex + 1) / sections.length) * 100}%` }} />
        </div>
      </div>

      <div className="treatment-reader-panels">
        {panels.map((panel, index) => (
          <div
            className="treatment-reader-panel"
            hidden={index !== activeIndex}
            key={sections[index].key}
          >
            {panel}
          </div>
        ))}
      </div>

      <nav className="treatment-reader-step-navigation" aria-label="Section navigation">
        <p aria-live="polite">
          Section {activeSection.number} of {sections.length}
        </p>
        <div>
          <button
            aria-label={
              activeIndex > 0
                ? `Previous section: ${sections[activeIndex - 1].title}`
                : "No previous section"
            }
            disabled={activeIndex === 0}
            onClick={() => selectSection(activeIndex - 1)}
            type="button"
          >
            <span aria-hidden="true">←</span> Previous section
          </button>
          <button
            aria-label={
              activeIndex < sections.length - 1
                ? `Next section: ${sections[activeIndex + 1].title}`
                : "No next section"
            }
            disabled={activeIndex === sections.length - 1}
            onClick={() => selectSection(activeIndex + 1)}
            type="button"
          >
            Next section <span aria-hidden="true">→</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
