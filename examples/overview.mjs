// One call from each product. Run: VARDIC_API_KEY=vd_test_... node examples/overview.mjs
import { Vardic } from '../index.js';

const vardic = new Vardic(); // reads VARDIC_API_KEY

const { data: car } = await vardic.vehicle.get('AB12 CDE');
console.log(car.make, car.model, 'MOT', car.mot.status, car.mot.expiryDate);

const { data: check } = await vardic.business.check('00445790'); // Tesco PLC
console.log(check.company.name, check.company.status, 'risk:', check.risk);

const { data: screen } = await vardic.sanctions.screen({ name: 'Example Trading Sanctioned LLC', type: 'entity' });
console.log('Sanctions matches:', screen.matchCount);

const { data: area } = await vardic.location.postcode('SW1A 1AA');
console.log(area.postcode, area.areas.localAuthority.name);

const { data: fuel } = await vardic.location.fuelNearest({ postcode: 'SW1A 1AA', fuel: 'E10', limit: 3 });
for (const i of fuel.items) console.log(i.price, 'p', i.distanceKm, 'km');
