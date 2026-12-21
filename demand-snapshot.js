// The demand snapshot the page loads when the experiment flag is on (?evidence=1).
// This committed file is empty on purpose: evidence about real organisations stays outside the repository.
// To build one: node scripts/demand-import.mjs --json <export.json> --sha256 <export.json.sha256> --out <snapshot.js>
export default {"schema_version":"compass-demand-v1","as_of":"2026-12-18","synthetic":false,"source_sha256":null,"opportunities":[],"signals":[]};
