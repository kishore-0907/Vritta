import { PatientCase } from '../types';

/**
 * Transforms a Vritta PatientCase into an ABDM-compliant FHIR R4 Document Bundle
 * Meets National Health Authority (NHA) & Ayushman Bharat Digital Mission (ABDM) specifications
 */
export function generateFHIRBundle(patientCase: PatientCase): Record<string, any> {
  const patientId = `patient-${patientCase.id}`;
  const now = new Date().toISOString();

  const entries: any[] = [];

  // 1. Composition Resource
  entries.push({
    fullUrl: `urn:uuid:composition-${patientCase.id}`,
    resource: {
      resourceType: 'Composition',
      id: `comp-${patientCase.id}`,
      status: 'final',
      type: {
        coding: [
          {
            system: 'http://snomed.info/sct',
            code: '371530004',
            display: 'Clinical consultation report',
          },
        ],
        text: 'Pre-Consultation Clinical Intake & Case Summary (Ministry of Ayush)',
      },
      category: [
        {
          coding: [
            {
              system: 'https://projecteka.in/srpc',
              code: 'pre-consultation-record',
              display: 'Pre-Consultation Intake Record',
            },
          ],
        },
      ],
      subject: {
        reference: `urn:uuid:${patientId}`,
        display: patientCase.demographics.name,
      },
      date: patientCase.createdAt || now,
      author: [
        {
          display: 'Vritta Verified Case-Taking Intake System',
        },
      ],
      title: `Pre-Consultation Case Sheet - Token ${patientCase.tokenNumber}`,
      section: [
        {
          title: 'Chief Complaint',
          code: {
            coding: [{ system: 'http://loinc.org', code: '10154-3', display: 'Chief complaint' }],
          },
          text: {
            status: 'generated',
            div: `<div>${patientCase.chiefComplaint.summary} (Duration: ${patientCase.chiefComplaint.duration}, Severity: ${patientCase.chiefComplaint.severityScore}/5)</div>`,
          },
        },
      ],
    },
  });

  // 2. Patient Resource (with ABHA ID / ABDM Identifier)
  const patientResource: any = {
    resourceType: 'Patient',
    id: patientId,
    meta: {
      profile: ['https://nrces.in/ndhm/fhir/r4/StructureDefinition/Patient'],
    },
    identifier: [],
    name: [
      {
        use: 'official',
        text: patientCase.demographics.name,
      },
    ],
    telecom: [
      {
        system: 'phone',
        value: patientCase.demographics.phone,
        use: 'mobile',
      },
    ],
    gender: patientCase.demographics.gender,
  };

  if (patientCase.demographics.abhaId) {
    patientResource.identifier.push({
      type: {
        coding: [
          {
            system: 'https://nrces.in/ndhm/fhir/r4/CodeSystem/ndhm-identifier-type-code',
            code: 'ABHA',
            display: 'Ayushman Bharat Health Account Number',
          },
        ],
      },
      system: 'https://healthid.ndhm.gov.in',
      value: patientCase.demographics.abhaId,
    });
  }

  entries.push({
    fullUrl: `urn:uuid:${patientId}`,
    resource: patientResource,
  });

  // 3. Condition Resources (Chief Complaint & Past Illnesses)
  entries.push({
    fullUrl: `urn:uuid:condition-chief-${patientCase.id}`,
    resource: {
      resourceType: 'Condition',
      id: `condition-chief-${patientCase.id}`,
      clinicalStatus: {
        coding: [{ system: 'http://terminology.hl7.org/CodeSystem/condition-clinical', code: 'active' }],
      },
      verificationStatus: {
        coding: [
          {
            system: 'http://terminology.hl7.org/CodeSystem/condition-ver-status',
            code: 'unconfirmed',
            display: 'Patient Reported / Unconfirmed by Clinician',
          },
        ],
      },
      category: [
        {
          coding: [{ system: 'http://terminology.hl7.org/CodeSystem/condition-category', code: 'problem-list-item' }],
        },
      ],
      code: {
        text: patientCase.chiefComplaint.summary,
      },
      subject: { reference: `urn:uuid:${patientId}` },
      onsetDateTime: patientCase.createdAt,
    },
  });

  // Past Illnesses
  patientCase.illnessesAndSurgeries.forEach((illness, index) => {
    entries.push({
      fullUrl: `urn:uuid:condition-past-${index}`,
      resource: {
        resourceType: 'Condition',
        id: `condition-past-${index}`,
        clinicalStatus: {
          coding: [{ system: 'http://terminology.hl7.org/CodeSystem/condition-clinical', code: 'active' }],
        },
        code: {
          text: illness.name,
        },
        subject: { reference: `urn:uuid:${patientId}` },
        note: [{ text: `Source: ${illness.source}` }],
      },
    });
  });

  // 4. MedicationStatement Resources
  patientCase.medicinesList.forEach((med, index) => {
    entries.push({
      fullUrl: `urn:uuid:medication-${index}`,
      resource: {
        resourceType: 'MedicationStatement',
        id: `med-${index}`,
        status: 'active',
        medicationCodeableConcept: {
          text: `${med.name} ${med.dose || ''}`.trim(),
        },
        subject: { reference: `urn:uuid:${patientId}` },
        dosage: [
          {
            text: `${med.frequency || ''} ${med.timing || ''} ${med.instructions || ''}`.trim(),
          },
        ],
        note: [{ text: `Source: ${med.sourceDoc || 'Patient reported'}` }],
      },
    });
  });

  // 5. AllergyIntolerance Resources
  patientCase.allergies.forEach((allergy, index) => {
    entries.push({
      fullUrl: `urn:uuid:allergy-${index}`,
      resource: {
        resourceType: 'AllergyIntolerance',
        id: `allergy-${index}`,
        clinicalStatus: {
          coding: [{ system: 'http://terminology.hl7.org/CodeSystem/allergyintolerance-clinical', code: 'active' }],
        },
        verificationStatus: {
          coding: [{ system: 'http://terminology.hl7.org/CodeSystem/allergyintolerance-verification', code: 'confirmed' }],
        },
        code: {
          text: allergy.allergen,
        },
        patient: { reference: `urn:uuid:${patientId}` },
        reaction: [
          {
            manifestation: [{ text: allergy.reaction || 'Hypersensitivity' }],
            severity: allergy.severity || 'moderate',
          },
        ],
      },
    });
  });

  // 6. Observation Resources (Laboratory Tests)
  patientCase.investigations.forEach((inv, index) => {
    entries.push({
      fullUrl: `urn:uuid:observation-${index}`,
      resource: {
        resourceType: 'Observation',
        id: `obs-${index}`,
        status: 'final',
        category: [
          {
            coding: [{ system: 'http://terminology.hl7.org/CodeSystem/observation-category', code: 'laboratory' }],
          },
        ],
        code: {
          text: inv.testName,
        },
        subject: { reference: `urn:uuid:${patientId}` },
        valueString: `${inv.value} ${inv.unit || ''}`.trim(),
        interpretation: inv.isAbnormal
          ? [
              {
                coding: [{ system: 'http://terminology.hl7.org/CodeSystem/v3-ObservationInterpretation', code: 'A', display: 'Abnormal' }],
              },
            ]
          : undefined,
        referenceRange: inv.referenceRange ? [{ text: inv.referenceRange }] : undefined,
      },
    });
  });

  // 7. DocumentReference Resources (Uploaded Records)
  patientCase.documents.forEach((doc, index) => {
    entries.push({
      fullUrl: `urn:uuid:docref-${index}`,
      resource: {
        resourceType: 'DocumentReference',
        id: `docref-${index}`,
        status: 'current',
        type: {
          text: doc.extractedData?.documentType || 'Prescription/Report',
        },
        subject: { reference: `urn:uuid:${patientId}` },
        date: doc.uploadedAt,
        description: doc.fileName,
        content: [
          {
            attachment: {
              contentType: doc.fileType,
              title: doc.fileName,
            },
          },
        ],
      },
    });
  });

  return {
    resourceType: 'Bundle',
    id: `bundle-vritta-${patientCase.id}`,
    meta: {
      versionId: '1',
      lastUpdated: now,
      profile: ['https://nrces.in/ndhm/fhir/r4/StructureDefinition/DocumentBundle'],
    },
    identifier: {
      system: 'https://vritta.health/bundles',
      value: `TOKEN-${patientCase.tokenNumber}`,
    },
    type: 'document',
    timestamp: now,
    entry: entries,
  };
}
