UPDATE editorial_entries
SET excerpt = CASE slug
  WHEN 'neurocysticercosis' THEN 'Neurocysticercosis is a parasitic infection in which larval cysts affect the brain or other parts of the nervous system. Learn about symptoms, imaging, diagnosis and treatment options.'
  WHEN 'minimally-invasive-spine-surgery' THEN 'Minimally invasive spine surgery uses targeted approaches for selected spinal conditions, often with smaller incisions. The suitable technique depends on the diagnosis, imaging and individual needs.'
  WHEN 'intradural-extramedullar-tumor' THEN 'Intradural extramedullary tumours grow inside the dura but outside the spinal cord. Their location and relationship to nearby nerves help guide assessment and surgical planning.'
  WHEN 'atlanto-axial-dislocation' THEN 'Atlanto-axial dislocation is abnormal alignment between the first two neck vertebrae, C1 and C2. Symptoms and care depend on spinal stability and any pressure on nearby nerves or the spinal cord.'
  WHEN 'cervical-spondylotic-myleopathy' THEN 'Degenerative changes in the neck may narrow the spinal canal and put pressure on the spinal cord. Learn about symptoms, assessment and treatment options for cervical spondylotic myelopathy.'
  WHEN 'spondylolisthesis' THEN 'Spondylolisthesis occurs when one vertebra shifts in relation to another. Symptoms and treatment options depend on the degree of movement, nerve involvement and individual assessment.'
  WHEN 'lumbar-pivd' THEN 'A prolapsed disc in the lower back may irritate or compress nearby nerve roots, causing back pain or leg symptoms. Learn how lumbar PIVD is assessed and managed.'
  WHEN 'sciatica' THEN 'Sciatica is pain that travels along the sciatic nerve, often from the lower back into the leg. Identifying the underlying cause helps guide assessment and treatment.'
  WHEN 'endoscopic-brain-surgery' THEN 'Endoscopic brain surgery uses a small camera to support selected approaches to areas in or around the brain. Suitability depends on the condition, anatomy and treatment goals.'
  WHEN 'chronic-subdural-hematoma' THEN 'A chronic subdural hematoma is a collection of blood beneath the brain''s outer covering. Symptoms, scan findings and overall health guide assessment and treatment planning.'
  WHEN 'hydrocephalus' THEN 'Hydrocephalus involves an abnormal build-up of cerebrospinal fluid in the brain''s fluid spaces. This guide covers associated conditions, symptoms, diagnosis and treatment options.'
  WHEN 'headache-treatment' THEN 'Headache can arise from a primary headache disorder or another health condition. The pattern, duration and associated symptoms help guide evaluation and treatment.'
  WHEN 'migraine-treatment' THEN 'Migraine is a neurological condition that can cause recurring headache attacks and other symptoms. Learn about common patterns, triggers, diagnosis and treatment approaches.'
  WHEN 'neuro-infections-treatment' THEN 'Neurological infections can affect the brain, spinal cord or surrounding tissues. This guide focuses on meningitis, including its symptoms, causes, possible complications and treatment.'
  WHEN 'back-pain-treatment' THEN 'Back pain can stem from spinal problems or causes outside the spine. Learn about common patterns, risk factors, evaluation and treatment options.'
  WHEN 'spine-disorders-treatment' THEN 'Spinal disorders may affect the bones, discs, joints or nerves. Assessment helps identify the cause and whether non-surgical care or surgery may be appropriate.'
  WHEN 'epilepsy-treatment' THEN 'Epilepsy involves a tendency to have recurrent seizures, which can vary in type and cause. Learn about seizure symptoms, evaluation, medicines and other treatment options.'
  WHEN 'dementia-treatment' THEN 'Dementia affects memory or other thinking abilities enough to interfere with everyday life. This guide focuses on Alzheimer''s disease, including symptoms, risk factors and care options.'
  WHEN 'parkinsons-disease-treatment' THEN 'Parkinson''s disease can affect movement and everyday function, with symptoms such as tremor, slowed movement or stiffness. Learn about assessment and management options.'
  WHEN 'cerebral-palsy-treatment' THEN 'Cerebral palsy affects movement and posture and can vary from person to person. This guide covers its types, symptoms, diagnosis and supportive treatment approaches.'
  WHEN 'stroke-paralysis-treatment' THEN 'Stroke-related paralysis can affect strength, movement and daily activities. This guide covers associated symptoms, acute care and rehabilitation approaches.'
  WHEN 'brain-hemorrhage-treatment' THEN 'A brain hemorrhage is bleeding in or around the brain and may require urgent medical evaluation. Learn about hemorrhage types, warning signs, diagnosis and treatment planning.'
  WHEN 'brain-tumor-surgery-delhi' THEN 'Brain tumours vary by type and location, so symptoms and treatment options differ. This guide covers common types, possible symptoms, diagnosis and treatment planning.'
  ELSE excerpt
END
WHERE type = 'TREATMENT'
  AND slug IN (
    'neurocysticercosis',
    'minimally-invasive-spine-surgery',
    'intradural-extramedullar-tumor',
    'atlanto-axial-dislocation',
    'cervical-spondylotic-myleopathy',
    'spondylolisthesis',
    'lumbar-pivd',
    'sciatica',
    'endoscopic-brain-surgery',
    'chronic-subdural-hematoma',
    'hydrocephalus',
    'headache-treatment',
    'migraine-treatment',
    'neuro-infections-treatment',
    'back-pain-treatment',
    'spine-disorders-treatment',
    'epilepsy-treatment',
    'dementia-treatment',
    'parkinsons-disease-treatment',
    'cerebral-palsy-treatment',
    'stroke-paralysis-treatment',
    'brain-hemorrhage-treatment',
    'brain-tumor-surgery-delhi'
  );
