import type {
  EditorialContentNode,
  TreatmentSectionKey,
} from "@/lib/editorial-content";

export type TreatmentSectionDraft = string | EditorialContentNode[];

function paragraph(text: string): EditorialContentNode {
  return {
    type: "element",
    tag: "p",
    attributes: {},
    children: [{ type: "text", text }],
  };
}

function subheading(text: string): EditorialContentNode {
  return {
    type: "element",
    tag: "h3",
    attributes: {},
    children: [{ type: "text", text }],
  };
}

function list(tag: "ol" | "ul", items: string[]): EditorialContentNode {
  return {
    type: "element",
    tag,
    attributes: {},
    children: items.map((text) => ({
      type: "element",
      tag: "li",
      attributes: {},
      children: [{ type: "text", text }],
    })),
  };
}

function callout(text: string): EditorialContentNode {
  return {
    type: "element",
    tag: "blockquote",
    attributes: {},
    children: [{ type: "text", text }],
  };
}

export const treatmentSectionDrafts: Record<
  string,
  Partial<Record<TreatmentSectionKey, TreatmentSectionDraft>>
> = {
  neurocysticercosis: {
    "what-is":
      "Neurocysticercosis occurs when larval cysts of the pork tapeworm Taenia solium affect the brain or other parts of the nervous system. The number, location and stage of cysts can differ from person to person.",
    "why-needed":
      "Assessment helps determine whether symptoms and imaging findings are consistent with neurocysticercosis, and whether treatment or monitoring is appropriate. The care plan depends on the location and stage of the cysts.",
    symptoms: [
      paragraph(
        "Symptoms depend on the location and stage of the cysts. Some people have no obvious symptoms, while others develop neurological problems.",
      ),
      subheading("Symptoms to discuss with a clinician"),
      list("ul", [
        "A seizure or seizure-like episode",
        "Persistent or recurring headaches",
        "Changes in strength, sensation, vision or thinking",
      ]),
      callout(
        "A first seizure, sudden weakness, confusion or a severe headache needs urgent medical assessment.",
      ),
    ],
    "causes-risk-factors":
      "The infection follows ingestion of Taenia solium eggs, usually through food, water or hands contaminated by human faeces. Eating pork itself does not directly cause cysts in the brain; hygiene and exposure history are relevant to clinical assessment.",
    "who-needs":
      "People with a suspected or confirmed diagnosis, new seizures, persistent headaches or other unexplained neurological symptoms should discuss evaluation with a clinician. Symptoms alone cannot confirm the condition.",
    types:
      "Cysts can be seen at different stages, from viable to degenerating or calcified. Their number and location help clinicians interpret imaging and plan care; this is not something that can be determined from symptoms alone.",
    "how-it-works": [
      paragraph(
        "Diagnosis brings together a person's history, neurological examination and imaging. No single symptom or scan description is enough to determine the full care plan.",
      ),
      subheading("Diagnosis"),
      list("ol", [
        "Review of symptoms, health history and any seizure episodes",
        "Neurological examination",
        "Brain imaging and other tests when the clinician considers them appropriate",
      ]),
    ],
    procedure: [
      paragraph(
        "Care is planned around the cysts' stage and location, symptoms and any complications. Not everyone needs the same treatment or a procedure.",
      ),
      subheading("Treatment options"),
      list("ul", [
        "Medicines to manage symptoms, when prescribed",
        "Antiparasitic or anti-inflammatory treatment in selected cases",
        "Monitoring or a procedure when specialist assessment identifies a need",
      ]),
    ],
    benefits:
      "An individualized plan aims to address active disease and related symptoms while reducing avoidable treatment risks. The appropriate goals and likely course should be discussed with the treating clinician.",
    technology:
      "Brain imaging helps clinicians assess the number, location and stage of cysts. The type of imaging and follow-up are chosen according to the patient's symptoms and findings.",
    preparation:
      "Bring prior scan reports, images, prescriptions and a list of current medicines to the appointment. Do not start, stop or change treatment without advice from the clinician managing your care.",
    recovery:
      "Follow-up depends on the disease stage, symptoms and treatment selected. Keep scheduled reviews and seek medical advice if symptoms change or worsen.",
    results:
      "The course varies with cyst stage, location, complications and response to treatment. A clinician can explain what follow-up is appropriate for an individual case; no outcome can be guaranteed.",
    risks:
      "Both the condition and its treatment can have complications, and risks vary by the individual findings and medicines used. Discuss the expected benefits, possible adverse effects and warning signs with the treating clinician.",
  },
  "minimally-invasive-spine-surgery": {
    "what-is":
      "Minimally invasive spine surgery uses targeted access to the spine through a smaller operative exposure than many traditional open approaches. The exact technique depends on the spinal problem being treated.",
    "why-needed":
      "Surgery may be discussed when a specific spinal problem and a person's symptoms warrant it after clinical evaluation. It is not automatically needed for back or neck pain, and the options should be compared with non-surgical care.",
    symptoms: [
      paragraph(
        "Spinal symptoms vary with the affected area and have many possible causes. Their pattern, duration and effect on everyday activities help guide assessment.",
      ),
      subheading("Symptoms people commonly report"),
      list("ul", [
        "Back or neck pain",
        "Tingling or numbness in an arm or leg",
        "Weakness or difficulty with usual activities",
      ]),
      callout(
        "New or worsening weakness, difficulty walking, or bladder or bowel changes need urgent medical assessment.",
      ),
    ],
    "causes-risk-factors":
      "There is no single cause or risk profile for everyone considered for spine surgery. The clinician evaluates the underlying spinal diagnosis, overall health and imaging rather than choosing an operation from symptoms alone.",
    "who-needs":
      "A surgical opinion may help when examination and imaging identify a spinal problem that matches persistent or significant symptoms. A specialist can explain whether an operation, another treatment, or continued observation is appropriate.",
    types:
      "Minimally invasive approaches can be used for different spinal procedures, including selected decompression or stabilization operations. The procedure name and suitability depend on the diagnosis and the surgeon's assessment.",
    "how-it-works": [
      paragraph(
        "A surgical recommendation depends on whether examination and imaging point to the same spinal problem. The clinician also reviews non-surgical options and the person's overall health.",
      ),
      subheading("Diagnosis & surgical planning"),
      list("ol", [
        "Review symptoms, medical history and physical examination",
        "Compare imaging findings with the symptoms",
        "Discuss appropriate non-surgical and surgical options",
      ]),
    ],
    procedure: [
      paragraph(
        "The operation is chosen for the diagnosed problem; a minimally invasive approach is not suitable for every condition or every person.",
      ),
      subheading("Treatment options"),
      list("ul", [
        "Decompression to address pressure on selected nerves or the spinal cord",
        "Stabilization when the diagnosis calls for support of the spine",
        "A different approach when it is safer or more appropriate for the individual",
      ]),
    ],
    benefits:
      "A smaller operative exposure may reduce disruption to surrounding tissues in suitable cases. It does not guarantee less pain, faster recovery or a better result; outcomes depend on the condition and the individual.",
    technology:
      "Minimally invasive procedures use instruments and visual guidance suited to the planned operation. The surgeon selects an approach based on the spinal diagnosis and the patient's anatomy.",
    preparation:
      "Before surgery, the care team reviews medical history, medicines and imaging and explains fasting and arrival instructions. Follow the specific instructions from your treating team, especially about medicines.",
    recovery:
      "Recovery depends on the operation, the person's health and the underlying condition. The care team provides individualized activity, wound-care and follow-up guidance.",
    results:
      "Pain relief, function and recovery time vary. The surgeon should explain the intended result, likely limitations and follow-up plan before treatment; no result is guaranteed.",
    risks:
      "Spine surgery can involve risks such as infection, bleeding, nerve or tissue injury, persistent symptoms and the possibility of further treatment. Individual risks depend on the procedure and health history and should be discussed with the surgeon.",
  },
  "intradural-extramedullar-tumor": {
    "what-is":
      "An intradural extramedullary tumour is located within the dura, the membrane surrounding the spinal cord, but outside the spinal cord tissue itself. Its exact type and position are established through specialist assessment.",
    "why-needed":
      "Evaluation helps determine whether a suspected tumour is affecting the spinal cord or nearby nerves and whether monitoring or treatment should be considered. Decisions depend on symptoms, imaging and the tumour's characteristics.",
    symptoms: [
      paragraph(
        "Symptoms depend on the tumour's location and whether it affects nearby nerves or the spinal cord. They may develop gradually and can have other causes, so assessment matters.",
      ),
      subheading("Changes that may need review"),
      list("ul", [
        "Persistent or changing pain along the spine",
        "Numbness, tingling or weakness",
        "Changes in balance, walking or coordination",
      ]),
      callout(
        "Progressive weakness, difficulty walking or new bladder or bowel problems need urgent medical assessment.",
      ),
    ],
    "causes-risk-factors":
      "The cause cannot be determined from symptoms alone, and many spinal tumours do not have an obvious cause. A clinician reviews medical history, imaging and, when available, tissue findings to understand an individual tumour.",
    "who-needs":
      "People with a suspected spinal tumour on imaging or progressive neurological symptoms should discuss the findings with a specialist. An appointment does not by itself mean surgery will be recommended.",
    types:
      "Intradural extramedullary tumours include different tumour types with distinct characteristics. Imaging and, when tissue is obtained, pathology help identify the specific diagnosis and guide decisions.",
    "how-it-works": [
      paragraph(
        "Assessment combines symptoms and examination with spinal imaging. The tumour's location and relationship to the spinal cord and nerves help guide the discussion.",
      ),
      subheading("Diagnosis"),
      list("ol", [
        "Review of symptoms and neurological examination",
        "Spinal imaging, commonly including MRI when appropriate",
        "Pathology review if a tissue sample is obtained",
      ]),
    ],
    procedure: [
      paragraph(
        "The next step depends on the tumour's features and its effect on nearby structures. Monitoring may be discussed in some cases; surgery is considered when the clinical findings support it.",
      ),
      subheading("Treatment options"),
      list("ul", [
        "The surgical plan is tailored to the tumour's level and position",
        "The team explains the intended goal and important risks beforehand",
        "Follow-up is planned around the diagnosis and treatment provided",
      ]),
    ],
    benefits:
      "When appropriate, treatment may aim to relieve pressure on neural structures, obtain a diagnosis or control tumour growth. The likely benefit depends on the individual tumour and cannot be promised in advance.",
    technology:
      "The existing illustration shows spinal tumour anatomy and microsurgical resection steps. Imaging and operative tools are selected by the treating team for the specific location and planned procedure.",
    preparation:
      "Bring scan images and reports, previous treatment notes and a current medicine list. Before any procedure, the surgical team explains required tests, medicine instructions and what to expect.",
    recovery:
      "Recovery varies with the operation, tumour location and a person's health. Follow the team's wound-care, activity and follow-up instructions and report new or worsening symptoms promptly.",
    results:
      "Outcomes depend on the tumour type, its relationship to the spinal cord and nerves, and the treatment possible in that case. Follow-up is planned individually; complete removal or symptom improvement cannot be guaranteed.",
    risks:
      "Potential risks vary and may include infection, bleeding, spinal fluid leak, injury to neural structures or persistent symptoms. The surgeon should explain the risks relevant to the planned operation and alternatives.",
  },
  "atlanto-axial-dislocation": {
    "what-is":
      "The atlanto-axial joint is where the first two neck vertebrae, C1 and C2, meet. Atlanto-axial dislocation describes abnormal alignment between these vertebrae.",
    "why-needed":
      "Assessment can clarify whether C1-C2 alignment is abnormal and whether nearby neural structures may be affected. The clinician considers symptoms and imaging together when discussing whether treatment is needed.",
    symptoms: [
      paragraph(
        "Symptoms depend on the degree of C1-C2 instability and whether nearby nerves or the spinal cord are affected.",
      ),
      subheading("Symptoms & warning signs"),
      list("ul", [
        "Neck pain, stiffness or reduced movement",
        "Tingling or numbness in the arms or legs",
        "Weakness, clumsiness or changes in balance and walking",
      ]),
      callout(
        "New or worsening weakness, loss of coordination, or bladder or bowel changes need urgent medical assessment.",
      ),
    ],
    "causes-risk-factors":
      "Atlanto-axial instability can have different causes, including structural differences present from birth, injury or inflammatory disease. A clinician reviews the person's history and imaging to assess the likely cause.",
    "who-needs":
      "People with suspected C1-C2 instability, persistent neck symptoms or neurological changes should seek specialist assessment. Severe symptoms after an injury need urgent medical attention.",
    types:
      "Displacement can occur in different directions, and the degree of instability also matters. Imaging and clinical assessment are needed to characterize an individual case.",
    "how-it-works": [
      paragraph(
        "Diagnosis depends on examination and imaging considered together. The clinician looks at alignment, stability, symptoms and any effect on nearby neural structures.",
      ),
      subheading("Diagnosis & assessment"),
      list("ol", [
        "Review of symptoms, medical history and any prior injury",
        "Neurological examination",
        "Imaging selected to assess C1-C2 alignment and stability",
      ]),
    ],
    procedure: [
      paragraph(
        "Treatment is individualized; the finding does not automatically mean that surgery is needed.",
      ),
      subheading("Treatment options"),
      list("ul", [
        "Observation and follow-up when the clinician considers it appropriate",
        "External support only when specifically recommended",
        "Surgical stabilization in selected cases where the findings warrant it",
      ]),
    ],
    benefits:
      "The goal of treatment, when needed, is to address instability and protect neurological function while considering symptoms and risks. The expected benefit differs by cause and severity.",
    technology:
      "Imaging helps clinicians assess C1-C2 alignment and stability. The clinician selects imaging and any operative guidance based on the suspected instability and the treatment plan.",
    preparation:
      "Bring previous neck imaging, reports, injury details and a current medicine list. Do not manipulate or attempt to brace the neck yourself; follow advice from a qualified clinician.",
    recovery:
      "Recovery depends on the cause and whether care involves observation, support or surgery. Follow individualized activity and follow-up instructions and report any new neurological symptoms.",
    results:
      "The course varies with the degree of instability, its cause and the treatment selected. A specialist can explain expected monitoring or recovery for an individual case; outcomes cannot be guaranteed.",
    risks:
      "Risks depend on the underlying condition and any treatment proposed. If surgery is considered, discuss potential complications, alternatives and the consequences of delaying treatment with the surgeon.",
  },
};
