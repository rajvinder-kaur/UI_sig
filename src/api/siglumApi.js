// api/siglumApi.js
//
// Thin service layer for Siglum endpoints. Flip USE_MOCKS to false once
// backend endpoints (see plan §2) are live. Everything above this module
// (SiglumModal, etc.) only talks to these functions, never to fetch() directly.

const USE_MOCKS = true;
const BASE_URL = "/api";

const DEFAULT_TEMPLATE = `<?xml version="1.0" encoding="UTF-8"?>
<listBibl xml:space="preserve">
  <bibentry type="ALMA" sameAs="#SIGLUMNAME">
    <siglum xml:id="SIGLUMNAME">SIGLUMNAME</siglum>
    <metadata>
      <literatureType type="primary"/>
      <corpus type="medicine"/>
      <languageText xml:lang="fr">French</languageText>
      <digitization type="false"/>
    </metadata>
    <content>
      <scriptaText xml:lang="fr">SCRIPTA TEXT</scriptaText>
      <dateText type="preferred" when="">TEXT DATE</dateText>
    </content>
  </bibentry>
</listBibl>`;

const MOCK_LANGUAGES = {
  main_languages: [
    { display_name: "French", iso_639_3: "fra" },
    { display_name: "Italian", iso_639_3: "ita" },
    { display_name: "Occitan", iso_639_3: "oci" },
    { display_name: "Gascon", iso_639_3: "gsc" },
  ],
  scripta_languages: [
    { display_name: "Old French", code: "fro", code_type: "iso_639_3" },
    { display_name: "Old Occitan", code: "pro", code_type: "iso_639_3" },
    { display_name: "Gascon (scripta)", code: "gsc-x-scripta", code_type: "privateuse" },
    { display_name: "Undetermined scripta", code: null, code_type: null },
  ],
};

const MOCK_SIGLA = {
  MontpellierH: {
    siglum_name: "MontpellierH",
    xml_content: DEFAULT_TEMPLATE.replace(/SIGLUMNAME/g, "MontpellierH"),
    last_modified: "2026-06-12T10:00:00Z",
  },
  ParisBnF: {
    siglum_name: "ParisBnF",
    xml_content: DEFAULT_TEMPLATE.replace(/SIGLUMNAME/g, "ParisBnF"),
    last_modified: "2026-05-28T10:00:00Z",
  },
  FlorenceLaur: {
    siglum_name: "FlorenceLaur",
    xml_content: DEFAULT_TEMPLATE.replace(/SIGLUMNAME/g, "FlorenceLaur"),
    last_modified: "2026-06-01T10:00:00Z",
  },
  Toulouse8: {
    siglum_name: "Toulouse8",
    xml_content: DEFAULT_TEMPLATE.replace(/SIGLUMNAME/g, "Toulouse8"),
    last_modified: "2026-04-19T10:00:00Z",
  },
};

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Simulated network jitter so loading states are actually visible in dev.
async function mockLatency() {
  await delay(300 + Math.random() * 300);
}

export function getDefaultTemplate() {
  return DEFAULT_TEMPLATE;
}

export async function fetchLanguages() {
  if (USE_MOCKS) {
    await mockLatency();
    return MOCK_LANGUAGES;
  }
  const res = await fetch(`${BASE_URL}/languages`);
  if (!res.ok) {
    const err = new Error("Failed to fetch languages");
    err.status = res.status;
    throw err;
  }
  return res.json();
}

export async function fetchSiglum(siglumName) {
  if (USE_MOCKS) {
    await mockLatency();
    const record = MOCK_SIGLA[siglumName];
    if (!record) {
      const err = new Error("Siglum not found");
      err.status = 404;
      throw err;
    }
    return record;
  }
  const res = await fetch(`${BASE_URL}/siglum/${encodeURIComponent(siglumName)}`);
  if (!res.ok) {
    const err = new Error("Failed to fetch siglum");
    err.status = res.status;
    if (res.status !== 404) {
      try {
        err.details = await res.json();
      } catch {
        /* ignore parse failure */
      }
    }
    throw err;
  }
  return res.json();
}

export async function saveSiglum(siglumName, xmlContent) {
  if (USE_MOCKS) {
    await mockLatency();
    if (!xmlContent || !xmlContent.trim()) {
      const err = new Error("Validation failed");
      err.status = 400;
      err.details = [{ line: 1, column: 1, message: "XML content must not be empty." }];
      throw err;
    }
    MOCK_SIGLA[siglumName] = {
      siglum_name: siglumName,
      xml_content: xmlContent,
      last_modified: new Date().toISOString(),
    };
    return { status: "saved", siglum_name: siglumName, filename: `${siglumName.toLowerCase()}.xml`, timestamp: new Date().toISOString() };
  }
  const res = await fetch(`${BASE_URL}/siglum/${encodeURIComponent(siglumName)}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ xml_content: xmlContent }),
  });
  if (!res.ok) {
    const err = new Error("Save failed");
    err.status = res.status;
    try {
      err.details = await res.json();
    } catch {
      /* ignore parse failure */
    }
    throw err;
  }
  return res.json();
}

export async function createSiglum(siglumName, xmlContent) {
  if (USE_MOCKS) {
    await mockLatency();
    if (MOCK_SIGLA[siglumName]) {
      const err = new Error("Conflict");
      err.status = 409;
      throw err;
    }
    if (!xmlContent || !xmlContent.trim()) {
      const err = new Error("Validation failed");
      err.status = 400;
      err.details = [{ line: 1, column: 1, message: "XML content must not be empty." }];
      throw err;
    }
    MOCK_SIGLA[siglumName] = {
      siglum_name: siglumName,
      xml_content: xmlContent,
      last_modified: new Date().toISOString(),
    };
    return { status: "created", siglum_name: siglumName, filename: `${siglumName.toLowerCase()}.xml` };
  }
  const res = await fetch(`${BASE_URL}/siglum`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ siglum_name: siglumName, xml_content: xmlContent }),
  });
  if (!res.ok) {
    const err = new Error("Create failed");
    err.status = res.status;
    try {
      err.details = await res.json();
    } catch {
      /* ignore parse failure */
    }
    throw err;
  }
  return res.json();
}
