// Types for the Vardic SDK. Shapes follow https://vardic.dev/docs/openapi

export const VERSION: string;

/** Stable error codes. The API may add codes, so treat unknown strings as valid. */
export type VardicErrorCode =
  | 'coming_soon' | 'invalid_name' | 'invalid_eori' | 'invalid_postcode' | 'unsupported_region' | 'postcode_not_found'
  | 'station_not_found' | 'missing_api_key' | 'invalid_api_key' | 'invalid_registration' | 'invalid_company_number'
  | 'invalid_vat_number' | 'invalid_query' | 'invalid_body' | 'invalid_url' | 'invalid_target' | 'live_key_required'
  | 'too_many' | 'vehicle_not_found' | 'company_not_found' | 'not_found' | 'watch_exists' | 'watch_limit'
  | 'quota_exceeded' | 'rate_limited' | 'upstream_unavailable' | 'internal_error'
  /** Raised by this SDK, not the API */
  | 'timeout' | 'network_error' | 'invalid_response'
  | (string & {});

export class VardicApiError extends Error {
  constructor(status: number, code: string, message: string, extra?: { requestId?: string | null; body?: unknown; retryAfter?: number | null });
  readonly name: 'VardicApiError';
  /** HTTP status, or 0 when no response arrived (timeout or network error). */
  status: number;
  code: VardicErrorCode;
  /** From the x-request-id header. Quote it when you contact support. */
  requestId: string | null;
  /** The parsed error response body, when there was one. */
  body: any;
  /** Seconds from the Retry-After header, when sent. */
  retryAfter: number | null;
}

export interface VardicOptions {
  /** Defaults to the VARDIC_API_KEY environment variable. */
  apiKey?: string;
  /** Defaults to https://api.vardic.dev */
  baseUrl?: string;
  /** Per attempt. Default 15000. */
  timeoutMs?: number;
  /** Retries on 429 and 503 (not quota_exceeded or coming_soon), honouring Retry-After. Default 2. */
  maxRetries?: number;
  fetch?: typeof fetch;
}

// ---- Shared ----

export interface SourceStatus {
  status: 'ok' | 'stale' | 'not_found' | 'unavailable' | 'rate_limited' | 'skipped' | (string & {});
  fetchedAt?: string;
  cache?: string;
  message?: string;
}

export interface Meta {
  requestId?: string;
  sandbox?: boolean;
  /** True when one source failed and the response holds the others. */
  partial?: boolean;
  /** True when a source was down and the last good copy was served. */
  stale?: boolean;
  /** Bulk only: lookups counted against your plan. */
  billed?: number;
  /** Licence text to show wherever you display the data to others. */
  attribution?: string;
  sources?: Record<string, SourceStatus>;
  usage?: { plan: string; used: number; limit: number; period: string };
  [key: string]: unknown;
}

export interface Envelope<T> { data: T; meta: Meta }

export interface Page<T> {
  items: T[];
  page?: number;
  size?: number;
  hasMore?: boolean;
  total?: number;
  [key: string]: unknown;
}

export interface PageOptions {
  /** 1 to 200 */
  page?: number;
  /** 1 to 100 */
  size?: number;
}

// ---- Vehicle ----

export interface MotDefect { type: string; text: string; dangerous: boolean }

export interface MotTest {
  date: string;
  result: 'pass' | 'fail';
  expiryDate: string | null;
  odometer: Record<string, unknown>;
  testNumber: string;
  defects: MotDefect[];
  /** Defects by type */
  counts: Record<string, number>;
}

export interface MileageAnomaly {
  type: 'reading_went_down' | 'unusually_high_rate' | 'unit_changed';
  from: Record<string, unknown>;
  to: Record<string, unknown>;
  differenceMiles: number;
  detail: string;
}

export interface Vehicle {
  registration: string;
  make: string;
  model: string;
  colour: string;
  fuelType: string;
  engineCapacityCc: number | null;
  co2EmissionsGPerKm: number | null;
  euroStatus: string | null;
  realDrivingEmissions: string | null;
  yearOfManufacture: number | null;
  /** YYYY-MM */
  firstRegistered: string | null;
  /** YYYY-MM, for imports */
  firstDvlaRegistered: string | null;
  typeApproval: string | null;
  wheelplan: string | null;
  revenueWeightKg: number | null;
  markedForExport: boolean | null;
  markedAsScrapped: boolean | null;
  vehicleStatus: string | null;
  lastV5CIssued: string | null;
  hasOutstandingRecall: string | null;
  tax: { status: string | null; dueDate: string | null; daysUntilDue: number | null; additionalRateEndDate: string | null };
  mot: {
    status: string | null;
    expiryDate: string | null;
    daysUntilExpiry: number | null;
    /** For vehicles not yet tested */
    firstDueDate: string | null;
    testCount: number;
    latestResult: string | null;
    tests: MotTest[];
  };
  mileage: {
    latest: Record<string, unknown> | null;
    readings: Record<string, unknown>[];
    averageMilesPerYear: number | null;
    anomalyFound: boolean;
    anomalies: MileageAnomaly[];
  };
  cleanAirZone: {
    /** Always true: confirm with the official TfL or GOV.UK checker. */
    estimate: true;
    result: 'likely_compliant' | 'likely_non_compliant' | 'uncertain' | 'unknown';
    basis: string;
    euroStandard: number | null;
    requiredEuro: number | null;
    appliesTo: string[];
    firstRegistered: string | null;
    note: string;
  } | null;
  [key: string]: unknown;
}

export type VehicleBulkItem =
  | { registration: string; data: Vehicle; meta?: Meta }
  | { registration: string; error: { code: string; message?: string } };

// ---- Business ----

export interface Company {
  number: string;
  name: string;
  status: string;
  statusDetail: string | null;
  type: string;
  jurisdiction: string | null;
  dissolvedOn: string | null;
  incorporatedOn: string;
  ageYears: number;
  sicCodes: string[];
  registeredOffice: { locality: string | null; postcode: string | null; country: string | null; inDispute: boolean; undeliverable: boolean };
  accounts: { nextDue: string | null; overdue: boolean; lastMadeUpTo: string | null; lastType: string | null };
  confirmationStatement: { nextDue: string | null; overdue: boolean; lastMadeUpTo: string | null };
  hasInsolvencyHistory: boolean;
  hasCharges: boolean;
  /** Counts only. */
  officers: { active: number; resigned: number } | null;
  /** Counts only. */
  personsWithSignificantControl: { active: number; ceased: number } | null;
  filings: { total: number; registeredOfficeChanges12Months: number; latest: Record<string, unknown>[] } | null;
  [key: string]: unknown;
}

/** Null until UK VAT checks open. */
export interface Vat {
  valid: boolean;
  vatNumber: string;
  name: string | null;
  address: Record<string, unknown> | null;
  checkedAt: string | null;
}

export interface Charity {
  found: boolean;
  charityNumber: string;
  name: string;
  status: string;
  registeredOn: string | null;
  removedOn: string | null;
  insolvent: boolean;
  inAdministration: boolean;
}

export interface RiskFlag { code: string; severity: 'info' | 'low' | 'medium' | 'high'; message: string }

export interface CompanyCheck {
  company: Company;
  vat: Vat | null;
  charity: Charity | null;
  /** Not available yet: always null. */
  fca: null;
  eori?: EoriCheck | null;
  /** Present when requested with include. */
  officers?: Page<Record<string, unknown>> | null;
  psc?: Page<Record<string, unknown>> | null;
  charges?: Page<Record<string, unknown>> | null;
  filings?: Page<Record<string, unknown>> | null;
  risk: 'none' | 'low' | 'medium' | 'high';
  flags: RiskFlag[];
}

export type CompanySection = 'officers' | 'psc' | 'charges' | 'filings' | 'charity' | 'fca';

export interface CheckOptions {
  /** A UK VAT number to validate with HMRC and compare with the company name. */
  vat?: string;
  /** A UK (GB) EORI number to check in the same call. */
  eori?: string;
  /** Extra sources. Default: charity. */
  include?: CompanySection[] | string;
}

export type FilingCategory =
  | 'accounts' | 'address' | 'annual-return' | 'capital' | 'change-of-name' | 'confirmation-statement' | 'incorporation'
  | 'liquidation' | 'miscellaneous' | 'mortgage' | 'officers' | 'resolution' | 'persons-with-significant-control'
  | 'insolvency' | 'gazette';

export interface FilingsOptions extends PageOptions { category?: FilingCategory | (string & {}) }

export interface RegisterPage<T = Record<string, unknown>> {
  number: string;
  items: T[];
  total?: number;
  page: number;
  size: number;
  hasMore: boolean;
  [key: string]: unknown;
}

export interface OwnershipOptions {
  /** 1 to 5; the most your plan allows by default. */
  depth?: number;
  /** Name match threshold, 70 to 100. Default 85. */
  threshold?: number;
}

export interface OwnershipResult {
  result: 'clear' | 'review' | 'flag';
  flags: Record<string, unknown>[];
  owners: Record<string, unknown>[];
  companies: Record<string, unknown>[];
  incomplete: Record<string, unknown>[];
  lists: SanctionsListVersion[];
  disclaimer: string;
  [key: string]: unknown;
}

export interface CompanySearchItem { number: string; name: string; status: string; type: string; incorporatedOn?: string; postcode?: string | null; [key: string]: unknown }

export interface EoriCheck {
  eori: string;
  valid: boolean;
  name: string | null;
  address: Record<string, unknown> | null;
  processingDate: string;
  source: 'hmrc';
}

// ---- Sanctions ----

export type SanctionsList = 'uk' | 'ofac_sdn' | 'ofac_cons' | 'eu';

export interface ScreenQuery {
  /** 2 to 200 characters */
  name: string;
  type?: 'individual' | 'entity' | 'vessel' | 'aircraft' | 'any';
  /** YYYY, YYYY-MM or YYYY-MM-DD */
  dob?: string;
  /** ISO 3166 alpha-2 */
  country?: string;
  lists?: SanctionsList[];
  /** 50 to 100. Default 80. */
  threshold?: number;
  /** 1 to 50. Default 10. */
  limit?: number;
  /** Keep a screening record and PDF certificate (default: your account setting). */
  record?: boolean;
  /** Your own reference, up to 100 characters, shown on the record. */
  reference?: string;
}

export interface SanctionsListVersion {
  list: string;
  name: string;
  version: string | null;
  publishedAt: string | null;
  checkedAt: string | null;
  stale: boolean;
}

export interface SanctionsMatch {
  score: number;
  entryId: string;
  list: string;
  type: string;
  name: string;
  matchedName: string;
  matchedOn: string;
  aliases: string[];
  dob: string[];
  nationalities: string[];
  countries: string[];
  programmes: string[];
  listedOn: string | null;
  reasons: string[];
}

export interface ScreenResult {
  query: Record<string, unknown>;
  matchCount: number;
  matches: SanctionsMatch[];
  lists: SanctionsListVersion[];
  screenedAt: string;
  disclaimer: string;
}

export type ScreenBulkItem = ScreenResult | { query?: Record<string, unknown>; error: { code: string; message?: string } };

export interface ScreenCsvOptions {
  /** Keep a screening record of the batch. */
  record?: boolean;
  /** 'json' (default) returns a summary; 'csv' returns the results file as text. */
  format?: 'json' | 'csv';
  /** 50 to 100 */
  threshold?: number;
  lists?: SanctionsList[] | string;
  type?: 'individual' | 'entity' | 'any';
}

export interface ScreenCsvSummary {
  rows: number;
  screened: number;
  matchRows: number;
  notScreened: number;
  billed: number;
  checkId: string | null;
  lists: SanctionsListVersion[];
  resultsSha256: string;
  results: Record<string, unknown>[];
}

export interface SanctionsCheckRecord {
  id: string;
  at: string;
  expiresAt: string;
  channel: string;
  requestId: string;
  rows: number;
  matchRows: number;
  lists: SanctionsListVersion[];
  [key: string]: unknown;
}

// ---- Monitoring (watches) ----

export interface Watch {
  id: string;
  product: 'vehicle' | 'business' | 'sanctions' | (string & {});
  target: string;
  url: string | null;
  notify?: 'webhook' | 'digest' | 'both' | (string & {});
  events?: string[] | null;
  daysBefore?: number[] | null;
  createdAt: string;
  [key: string]: unknown;
}

export interface CreateWatchOptions {
  /** A vehicle to watch for MOT and tax expiry. */
  registration?: string;
  /** A company to watch. */
  companyNumber?: string;
  /** A name to monitor against the sanctions lists. */
  sanctions?: Omit<ScreenQuery, 'record' | 'reference' | 'limit'>;
  /** HTTPS endpoint that receives signed POSTs. Optional for company, sanctions and vehicle watches when emailDigest is true. */
  url?: string;
  /** Vehicles only. Default [30, 7, 1]. */
  daysBefore?: number[];
  /** Only send these event types (default all). */
  events?: string[];
  /** Also send a daily email digest to your account email. */
  emailDigest?: boolean;
}

export interface CreateWatchesOptions {
  /** Up to 500 Companies House numbers. */
  companyNumbers: string[];
  url?: string;
  events?: string[];
  emailDigest?: boolean;
}

export interface CreateWatchesResult {
  created: Watch[];
  errors: { companyNumber: string; error: { code: string; message?: string } }[];
}

export interface TestEventOptions {
  url: string;
  /** For example vehicle.mot_due, company.status_changed, company.insolvency_notice, company.filing or sanctions.match_added. Default vehicle.mot_due. */
  type?: string;
}

export interface TestEventResult { ok: boolean; status?: number; error?: string; [key: string]: unknown }

export interface WebhookEvent<T = Record<string, unknown>> {
  id: string;
  type: string;
  createdAt: string;
  watchId: string;
  data: T;
}

// ---- Location ----

export type PostcodePart = 'areas' | 'flood' | 'crime' | 'schools';

export interface PostcodeOptions {
  /** Parts to return (default all). */
  include?: PostcodePart[] | string;
  /** How many schools to return, 1 to 10. */
  schools?: number;
  phase?: 'primary' | 'secondary' | 'all';
}

export interface PostcodeCheck {
  postcode: string;
  /** ONS Postcode Directory fields: outcode, incode, latitude, longitude, country, region, localAuthority, ward and more. */
  areas: Record<string, unknown>;
  /** Environment Agency flood risk (England). */
  flood: Record<string, unknown> | null;
  /** police.uk street-level crime for the last 12 months (England and Wales). */
  crime: Record<string, unknown> | null;
  /** Nearest open schools with their latest Ofsted outcome (England). */
  schools: Record<string, unknown> | null;
}

export type FuelType = 'E10' | 'E5' | 'B7_STANDARD' | 'B7_PREMIUM' | 'B10' | 'HVO' | 'B7' | 'SDV';

export interface FuelNearestOptions {
  /** A GB postcode. Send this or lat and lng. */
  postcode?: string;
  lat?: number;
  lng?: number;
  fuel?: FuelType;
  /** Kilometres, up to 25 */
  radius?: number;
  sort?: 'price' | 'distance';
  /** Up to 50 */
  limit?: number;
}

export interface FuelNearest {
  fuel: string;
  location: Record<string, unknown>;
  radiusKm: number;
  sort: string;
  total: number;
  items: {
    station: Record<string, unknown>;
    distanceKm: number;
    fuel: string;
    /** Pence a litre */
    price: number;
    priceLastUpdated: string;
    priceEffectiveAt: string;
  }[];
  [key: string]: unknown;
}

// ---- Account and status ----

export interface Account {
  id: string;
  email: string;
  mode: 'live' | 'test' | (string & {});
  createdAt: string;
  /** Use with verifyWebhook. */
  webhookSecret: string;
  keys: { live: string | null; test: string | null };
  plans: Record<string, { name: string; plan: string; planName: string; included: number; used: number; watches: number; rps: number }>;
  period: string;
  [key: string]: unknown;
}

export interface ServiceStatus {
  api: string;
  sources: Record<string, { name: string; state: string; detail?: string; [key: string]: unknown }>;
  checkedAt: string;
  [key: string]: unknown;
}

// ---- Product namespaces ----

export interface VehicleApi {
  get(registration: string): Promise<Envelope<Vehicle>>;
  bulk(registrations: string[]): Promise<Envelope<VehicleBulkItem[]>>;
}

export interface BusinessApi {
  check(number: string, options?: CheckOptions): Promise<Envelope<CompanyCheck>>;
  officers(number: string, options?: PageOptions): Promise<Envelope<RegisterPage>>;
  psc(number: string, options?: PageOptions): Promise<Envelope<RegisterPage>>;
  charges(number: string, options?: PageOptions): Promise<Envelope<RegisterPage>>;
  filings(number: string, options?: FilingsOptions): Promise<Envelope<RegisterPage>>;
  ownership(number: string, options?: OwnershipOptions): Promise<Envelope<OwnershipResult>>;
  search(query: string): Promise<Envelope<{ items: CompanySearchItem[] }>>;
  eori(eori: string): Promise<Envelope<EoriCheck>>;
  /** Not open yet: rejects with a 503 upstream_unavailable that is not counted. */
  vat(vatNumber: string): Promise<Envelope<Vat | null>>;
}

export interface SanctionsApi {
  screen(query: ScreenQuery): Promise<Envelope<ScreenResult>>;
  screenBulk(queries: ScreenQuery[]): Promise<Envelope<ScreenBulkItem[]>>;
  screenCsv(csv: string | Uint8Array, options: ScreenCsvOptions & { format: 'csv' }): Promise<string>;
  screenCsv(csv: string | Uint8Array, options?: ScreenCsvOptions): Promise<Envelope<ScreenCsvSummary>>;
  listChecks(options?: { limit?: number; before?: string }): Promise<Envelope<SanctionsCheckRecord[]>>;
  getCheck(id: string): Promise<Envelope<SanctionsCheckRecord & { results: Record<string, unknown>[] }>>;
  deleteCheck(id: string): Promise<Envelope<{ deleted: boolean; id: string }>>;
  certificate(id: string, options?: { row?: number }): Promise<Uint8Array>;
  checkCsv(id: string): Promise<string>;
  lists(): Promise<Envelope<SanctionsListVersion[]>>;
}

export interface MonitoringApi {
  list(): Promise<Envelope<Watch[]>>;
  create(watch: CreateWatchOptions): Promise<Envelope<Watch>>;
  createMany(watches: CreateWatchesOptions): Promise<Envelope<CreateWatchesResult>>;
  delete(id: string): Promise<null>;
  testEvent(options: TestEventOptions): Promise<Envelope<TestEventResult>>;
}

export interface LocationApi {
  postcode(postcode: string, options?: PostcodeOptions): Promise<Envelope<PostcodeCheck>>;
  fuelNearest(options: FuelNearestOptions): Promise<Envelope<FuelNearest>>;
  fuelStation(id: string): Promise<Envelope<Record<string, unknown>>>;
  fuelHistory(id: string, options?: { days?: number }): Promise<Envelope<Record<string, unknown>>>;
}

export class Vardic {
  constructor(options?: VardicOptions);
  readonly apiKey: string;
  readonly baseUrl: string;
  readonly vehicle: VehicleApi;
  readonly business: BusinessApi;
  readonly sanctions: SanctionsApi;
  readonly monitoring: MonitoringApi;
  readonly location: LocationApi;
  /** Your plans, usage this month and webhook secret. */
  account(): Promise<Envelope<Account>>;
  /** Public service status with uptime per source. Not counted. */
  status(): Promise<{ data: ServiceStatus }>;
  static verifyWebhook(rawBody: string | Uint8Array, header: string | undefined | null, secret: string, toleranceSecs?: number): Promise<boolean>;
}

/**
 * Verify a webhook's vardic-signature header. Pass the exact request body, not re-serialised JSON.
 * Resolves to true only for a valid signature made within toleranceSecs (default 300).
 */
export function verifyWebhook(rawBody: string | Uint8Array, header: string | undefined | null, secret: string, toleranceSecs?: number): Promise<boolean>;

export default Vardic;
