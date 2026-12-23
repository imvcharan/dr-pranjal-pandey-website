export const contactDetails = {
  phoneDisplay: "+91 88009 24351",
  phoneTel: "+918800924351",
  email: "info@drpranjal.com",
  address: "J-203, Basement, Block J, Saket, New Delhi, Delhi 110017, India",
  workingHours: "Mon-Sun: 9:00 AM - 8:00 PM",
};

export const whatsappUrl = `https://wa.me/${contactDetails.phoneTel.replace(/\D/g, "")}`;

export const socialProfiles = [
  {
    platform: "facebook",
    label: "Facebook",
    href: "https://www.facebook.com/DrPranjalPandeyNeuroSurgeon/",
  },
  {
    platform: "twitter",
    label: "Twitter",
    href: "https://twitter.com/DrPranjalPandey",
  },
  {
    platform: "instagram",
    label: "Instagram",
    href: "https://www.instagram.com/dr.pranjalpandey/",
  },
  {
    platform: "youtube",
    label: "YouTube",
    href: "https://www.youtube.com/channel/UCYAuhZfBTLq2btZfBpdZrTQ",
  },
] as const;

export const googleBusinessProfile = {
  rating: 4.9,
  reviewCount: 53,
  url: "https://share.google/qAix1vjJe8dSrZ994",
};

export const careAreas = [
  {
    title: "Brain Tumours",
    slug: "brain-tumor-surgery-delhi",
    description:
      "Evaluation and surgical management with a focus on comprehensive care.",
    icon: "brain",
  },
  {
    title: "Spine Disorders",
    slug: "spine-disorders-treatment",
    description:
      "Care for disc, nerve and spinal stability conditions.",
    icon: "spine",
  },
  {
    title: "Brain Haemorrhage",
    slug: "brain-hemorrhage-treatment",
    description:
      "Specialist evaluation and care for bleeding in or around the brain.",
    icon: "stroke",
  },
  {
    title: "Epilepsy",
    slug: "epilepsy-treatment",
    description:
      "Evaluation and discussion of appropriate treatment options.",
    icon: "epilepsy",
  },
  {
    title: "Headache & Migraine",
    slug: "migraine-treatment",
    description:
      "Specialised care for persistent head pain and related symptoms.",
    icon: "headache",
  },
  {
    title: "Neurovascular Conditions",
    slug: "stroke-paralysis-treatment",
    description:
      "Care for aneurysms and other vascular disorders of the brain.",
    icon: "vascular",
  },
] as const;

export const expertise = [
  "Minimally invasive cranial & spine surgery",
  "Brain and spinal tumour surgery",
  "Neurovascular surgery",
  "Functional neurosurgery",
  "Endoscopic neurosurgery",
];

export const credentials = [
  {
    label: "MBBS",
    detail: "SNMC, Agra",
    note: "Undergraduate medical training",
  },
  {
    label: "MS",
    detail: "General Surgery · IPGMER, Kolkata",
    note: "Postgraduate surgical training",
  },
  {
    label: "MCh",
    detail: "Neurosurgery · IPGMER/BIN, Kolkata",
    note: "Super-specialty neurosurgical training",
  },
  {
    label: "Recognition",
    detail: "Best Resident in Neurosurgery",
    note: "Regional and zonal winner · Torrent Young Scholar Awards",
  },
];

export const featuredVideos = [
  {
    id: "NGL1KrL0zTA",
    category: "Spine health",
    title: "Recurring spine pain? Don’t ignore these warning signs.",
    image: "/images/videos/spine-warning-signs.jpg",
  },
  {
    id: "PVhij83bjPE",
    category: "Neurological health",
    title: "Is your dizziness a neurological warning sign?",
    image: "/images/videos/dizziness-neurological-signs.jpg",
  },
  {
    id: "X-VmZaXsfAc",
    category: "Epilepsy care",
    title: "Epilepsy seizures: why might medication not be working?",
    image: "/images/videos/epilepsy-seizure-treatment.jpg",
  },
] as const;

export const achievementCertificates = [
  {
    title: "Asia Excellence Award",
    category: "Recognition",
    image: "/images/certificates/asia-excellence-award.jpeg",
    alt: "Dr. Pranjal Pandey receiving the Asia Excellence Award",
  },
  ...Array.from({ length: 14 }, (_, index) => {
    const number = String(index + 1).padStart(2, "0");

    return {
      title: `Certificate ${number}`,
      category: "Professional development",
      image: `/images/certificates/certificate-${number}.png`,
      alt: `Professional certificate ${number} for Dr. Pranjal Pandey`,
    };
  }),
];

export const consultationSteps = [
  {
    title: "Contact the clinic",
    description:
      "Call the clinic to ask about appointment options and current availability.",
  },
  {
    title: "Gather your records",
    description:
      "Bring previous reports, scans and prescriptions if they are available.",
  },
  {
    title: "Discuss next steps",
    description:
      "Talk through your concerns and findings with the doctor during your consultation.",
  },
];

export const homeFaqs = [
  {
    question: "How do I request an appointment?",
    answer:
      "Call the clinic at +91 88009 24351 to ask about appointment options and current availability.",
  },
  {
    question: "Are online consultations available?",
    answer:
      "The current practice website lists both online and in-person consultations. Please call the clinic to confirm current availability and arrangements.",
  },
  {
    question: "What should I bring to a consultation?",
    answer:
      "If available, bring relevant reports, scan images and prescriptions. Contact the clinic if you have questions about preparing for your appointment.",
  },
  {
    question: "What conditions can I discuss with the clinic?",
    answer:
      "The practice lists care for brain, spine and neurological conditions, including the treatments shown above. The doctor can discuss whether the practice is appropriate for your specific concern.",
  },
];

export const patientTestimonials = [
  {
    name: "Sumit Kumar",
    location: "Delhi",
    quote:
      "Dr. Pranjal Pandey is hands down the best neurologist in Delhi. Their approach to treating complex neurological issues is unmatched. Highly recommended for anyone seeking top-notch neuro care!",
  },
  {
    name: "Rohit Yadav",
    location: "Noida",
    quote:
      "Dr. Pranjal Pandey is the best neurologist surgeon in Delhi. Their ability to diagnose and treat complex neurological issues is unparalleled. My family and I are forever grateful!",
  },
  {
    name: "Yaduvansh Yadav",
    location: "Delhi",
    quote:
      "After suffering from constant headaches, I consulted Dr. Pranjal Pandey, the best migraine headache treatment doctor in Delhi. Their treatment plan was tailored to my needs, and the results have been life-changing.",
  },
  {
    name: "Mohit Thakur",
    location: "Delhi",
    quote:
      "Dr. Pranjal Pandey provided me with the best herniated disc pain treatment in Delhi. Their personalized care and attention to detail made all the difference in my recovery.",
  },
];
