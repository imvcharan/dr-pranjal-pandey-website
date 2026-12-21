export function stripFullStopsFromHeading(text: string) {
  return text.replace(/\./g, "");
}

const sentenceCaseWords: Record<string, string> = {
  aad: "AAD",
  c1: "C1",
  c2: "C2",
  "c1-c2": "C1-C2",
  covid: "COVID",
  csf: "CSF",
  ct: "CT",
  delhi: "Delhi",
  dr: "Dr",
  eeg: "EEG",
  emg: "EMG",
  faqs: "FAQs",
  i: "I",
  icu: "ICU",
  india: "India",
  mbbs: "MBBS",
  mch: "MCh",
  mri: "MRI",
  ncr: "NCR",
  pandey: "Pandey",
  pranjal: "Pranjal",
  tms: "TMS",
};

export function toSentenceCaseHeadingFragment(
  text: string,
  state: { hasWord: boolean },
) {
  return text.replace(/[A-Za-z0-9]+(?:[-'][A-Za-z0-9]+)*/g, (word) => {
    if (!/[A-Za-z]/.test(word)) {
      return word;
    }

    const key = word.toLowerCase();
    const formattedWord =
      sentenceCaseWords[key] ??
      (state.hasWord
        ? key
        : `${key.charAt(0).toUpperCase()}${key.slice(1)}`);
    state.hasWord = true;
    return formattedWord;
  });
}

export function toSentenceCaseHeading(text: string) {
  return toSentenceCaseHeadingFragment(text, { hasWord: false });
}
