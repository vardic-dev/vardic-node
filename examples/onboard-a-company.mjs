// Know-your-business check for a new customer: company status, owners and sanctions.
// Run: VARDIC_API_KEY=vd_test_... node examples/onboard-a-company.mjs 00445790
import { Vardic, VardicApiError } from '../index.js';

const number = process.argv[2] ?? '00445790'; // Tesco PLC
const vardic = new Vardic();

try {
  const { data } = await vardic.business.check(number, { include: ['officers'] });
  console.log(`${data.company.name}: ${data.company.status}, risk ${data.risk}`);
  for (const f of data.flags) console.log(` - ${f.severity}: ${f.message}`);

  const { data: own } = await vardic.business.ownership(number, { depth: 2 });
  console.log('Ownership result:', own.result, `(${own.owners.length} owners)`);

  for (const o of (data.officers?.items ?? []).slice(0, 5)) { // each screen counts as one
    const { data: s } = await vardic.sanctions.screen({ name: o.name });
    console.log(` ${o.name}: ${s.matchCount} potential matches`);
  }
} catch (e) {
  if (e instanceof VardicApiError && e.code === 'company_not_found') console.error(`No company ${number}`);
  else throw e;
}
