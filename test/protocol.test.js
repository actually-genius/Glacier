import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_BLEND_MODES,
  createDefaultBrushSettings,
  createStrokePoint,
  decodeClientMsgpack,
  decodeServerMsgpack,
  encodeMsgpack,
  ToolId,
} from '../src/protocol/index.js';

test('protocol has all 27 blend modes and roundtrips JSON and MessagePack', () => {
  assert.equal(ALL_BLEND_MODES.length, 27);

  const req = {
    ids: ['board1'],
    version: '2.17.0',
    all: null,
  };
  const jsonDec = JSON.parse(JSON.stringify(req));
  assert.deepEqual(jsonDec.ids, ['board1']);

  const msg = {
    op: 'beginTool',
    drawing_id: 'board1',
    stroke_id: 'st1',
    tool: ToolId.Brush,
    layer_id: 'layer-1',
    color: [22, 121, 234, 255],
    secondary_color: [255, 255, 255, 255],
    brush: createDefaultBrushSettings(),
    point: createStrokePoint(10, 20, 0.8, 0, 0, 0),
  };

  const bin = encodeMsgpack(msg);
  const decMsg = decodeClientMsgpack(bin);
  assert.equal(decMsg.op, 'beginTool');
  assert.equal(decMsg.stroke_id, 'st1');

  const srv = { op: 'toast', message: 'ok' };
  const srvBin = encodeMsgpack(srv);
  assert.ok(srvBin.length > 0);
  const decSrv = decodeServerMsgpack(srvBin);
  assert.equal(decSrv.op, 'toast');
  assert.equal(decSrv.message, 'ok');
});
