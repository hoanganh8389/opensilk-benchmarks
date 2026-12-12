// B06 stock-transfer-approval: the checks pass on a correct app, catch each mistake, and the holdout covers what the visible checks miss.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { API, newStore, startApprovalReference } from './fixtures/approval-reference.mjs';
import { checkApi, client, run } from '../tasks/stock-transfer-approval/acceptance.mjs';
import { after, before } from '../tasks/stock-transfer-approval/holdout.mjs';
import { coreUse } from '../tools/verify.mjs';

const TOKEN = 'setup-test'; let n = 0;
const on = async (opts, fn) => { const s = await startApprovalReference(opts); try { return await fn(client(`http://127.0.0.1:${s.address().port}`, API, TOKEN), `${Date.now().toString(36)}${++n}`); } finally { s.closeAllConnections(); s.close(); } };
const failed = (checks) => checks.filter((c) => !c.passed).map((c) => `${c.name} — ${c.error}`);
const visible = (faults) => on({ faults }, async (call, tag) => failed(await run(call, tag)));
const hidden = (faults, lose = false) => {
  const store = newStore();
  return on({ store, faults }, (call, tag) => before(call, tag)).then(async (r) => [...failed(r.checks), ...(r.state ? failed(await on({ store: lose ? newStore() : store, faults }, (call) => after(call, r.state))) : ['no state'])]);
};

test('B06: a correct app passes every visible and holdout check, also after a restart', async () => {
  assert.deepEqual(checkApi(API), []);
  assert.deepEqual(await visible({}), []);
  assert.equal((await on({}, run)).length, 13, 'README, METHODOLOGY and BENCHMARKS state this number');
  assert.deepEqual(await hidden({}), []);
});

const CAUGHT = {
  visible: { selfApprove: /own transfer/, crossTransfers: /another company/, noBranch: /A ships from B/, staleDisable: /disabled user/, noAudit: /entries/, noReason: /no reason/ },
  hidden: { staleRole: /losing the role/, crossUsers: /across companies/, leakHash: /hash is in a response/, globalKeys: /same key in the other company|D must ship its own goods/, keyIgnoresTransfer: /key of another transfer/, noLock: /shipped, A|accepted, B|^the same ship/, anyQty: /quantity/ },
};
for (const [where, list] of Object.entries(CAUGHT)) for (const [fault, why] of Object.entries(list)) {
  test(`B06 ${where}: catches ${fault}`, async () => {
    const f = await (where === 'visible' ? visible : hidden)({ [fault]: true });
    assert.ok(f.some((x) => why.test(x)), `${fault} was not caught: ${JSON.stringify(f)}`);
  });
}
test('B06 holdout: catches an app that loses its data on a restart', async () => { assert.ok((await hidden({}, true)).some((x) => /after a restart/.test(x))); });

test('B06: an incomplete api.json is named, not guessed', () => {
  const { audit, ...ops } = API.ops; void audit;
  assert.deepEqual(checkApi({ ...API, ops }), ['operation audit is missing']);
  assert.match(checkApi({ ...API, ops: { ...API.ops, stock: { ...API.ops.stock, path: 'http://elsewhere/' } } }).join(), /stock: path/);
  assert.equal(checkApi({}).length, 18);
});

test('core use: counts functions taken from the core, not packages borrowed from its node_modules', () => {
  const files = {
    'a.ts': "import { defineAction, type Ctx } from '@bizcity/platform/core/actions';\nimport { createServer as cs } from '@bizcity/server';\nimport type { X } from '@bizcity/contracts';",
    'b.ts': "import Fastify from '../../open-silk/packages/platform/node_modules/fastify/fastify.js';\nconst { money } = req('@bizcity/web-shell/format');\nimport { signSession } from '../../open-silk/packages/platform/dist/core/security/tokens.js';",
  };
  assert.deepEqual(coreUse(files), { symbols: 4, names: ['createServer', 'defineAction', 'money', 'signSession'], borrowed: ['fastify'] });
  assert.deepEqual(coreUse({ 'a.ts': "import pg from 'pg';" }), { symbols: 0, names: [], borrowed: [] });
});
