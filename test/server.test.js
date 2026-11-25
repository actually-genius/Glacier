import test from 'node:test';
import assert from 'node:assert/strict';
import WebSocket from 'ws';
import { createGlacierServer } from '../src/server/app.js';
import { computeLevelFromXp, xpForNextLevel } from '../src/server/ws.js';
import {
  createDefaultBrushSettings,
  createStrokePoint,
  decodeServerMsgpack,
  encodeMsgpack,
  ToolId,
} from '../src/protocol/index.js';

function connectWs(url) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url);
    const queue = [];
    const waiters = [];

    ws.on('message', (data, isBinary) => {
      const msg = isBinary
        ? decodeServerMsgpack(new Uint8Array(data))
        : JSON.parse(data.toString('utf8'));
      if (waiters.length > 0) {
        waiters.shift()(msg);
      } else {
        queue.push(msg);
      }
    });

    ws.nextMessage = () => {
      if (queue.length > 0) return Promise.resolve(queue.shift());
      return new Promise((res) => waiters.push(res));
    };

    ws.once('open', () => resolve(ws));
    ws.once('error', reject);
  });
}

test('Glacier HTTP endpoints and multi-client WebSocket collaboration', async () => {
  const app = createGlacierServer({ host: '127.0.0.1', port: 0, seedJams: true });
  const addr = await app.start();
  const baseUrl = `http://127.0.0.1:${addr.port}`;
  const wsUrl = `ws://127.0.0.1:${addr.port}/ws`;

  try {
    // 1. Home & Studio HTML
    const homeRes = await fetch(`${baseUrl}/`);
    assert.equal(homeRes.status, 200);
    const homeHtml = await homeRes.text();
    assert.match(homeHtml, /Glacier/);
    assert.equal(/magma/i.test(homeHtml), false);

    // 2. Presets & Boards API
    const presetsRes = await fetch(`${baseUrl}/api/presets`);
    assert.equal(presetsRes.status, 200);
    const presetsJson = await presetsRes.json();
    assert.ok(presetsJson.presets.length >= 26);

    const createRes = await fetch(`${baseUrl}/api/boards`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: 'test-room', title: 'Glacier Test', width: 128, height: 128 }),
    });
    assert.equal(createRes.status, 200);
    const created = await createRes.json();
    assert.equal(created.board.id, 'test-room');
    assert.equal(created.board.width, 128);

    const sockRes = await fetch(`${baseUrl}/api/open-socket`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids: ['test-room'], version: '2.17.0' }),
    });
    assert.equal(sockRes.status, 200);
    const sockData = await sockRes.json();
    assert.equal(sockData.data[0].path, '/ws');

    // 3. Multi-client WebSocket collaboration (client1 = JSON, client2 = MessagePack binary)
    const c1 = await connectWs(wsUrl);
    const c2 = await connectWs(wsUrl);

    c1.send(JSON.stringify({ op: 'openDrawings', drawing_id: 'test-room', user_name: 'Alice' }));
    const c1Init = await c1.nextMessage();
    assert.equal(c1Init.op, 'init');
    assert.equal(c1Init.user.name, 'Alice');
    const c1Loaded = await c1.nextMessage();
    assert.equal(c1Loaded.op, 'drawingLoaded');
    assert.equal(c1Loaded.board.id, 'test-room');

    // Client 2 connects using MessagePack binary frames
    c2.send(encodeMsgpack({ op: 'openDrawings', drawing_id: 'test-room', user_name: 'Bob' }), { binary: true });
    const c2Init = await c2.nextMessage();
    assert.equal(c2Init.op, 'init');
    assert.equal(c2Init.user.name, 'Bob');
    const c2Loaded = await c2.nextMessage();
    assert.equal(c2Loaded.op, 'drawingLoaded');
    assert.equal(c2Loaded.users.length, 2);

    const c1AddUser = await c1.nextMessage();
    assert.equal(c1AddUser.op, 'addUser');
    assert.equal(c1AddUser.user.name, 'Bob');

    // Alice owns layer-1; Bob gets toast when trying to draw on it
    c1.send(JSON.stringify({ op: 'ownLayer', drawing_id: 'test-room', layer_id: 'layer-1' }));
    const c1Sync = await c1.nextMessage();
    const c2Sync = await c2.nextMessage();
    assert.equal(c1Sync.op, 'boardSync');
    assert.equal(c2Sync.board.layers[0].owner_id, c1Init.user.user_id);

    c2.send(
      encodeMsgpack({
        op: 'beginTool',
        drawing_id: 'test-room',
        stroke_id: 'bob-blocked',
        tool: ToolId.Brush,
        layer_id: 'layer-1',
        color: [255, 0, 0, 255],
        secondary_color: [255, 255, 255, 255],
        brush: createDefaultBrushSettings(),
        point: createStrokePoint(10, 10),
      }),
      { binary: true }
    );
    const toast = await c2.nextMessage();
    assert.equal(toast.op, 'toast');
    assert.match(toast.message, /owned/i);

    // Alice draws a stroke and commits
    c1.send(
      JSON.stringify({
        op: 'beginTool',
        drawing_id: 'test-room',
        stroke_id: 'alice-st1',
        tool: ToolId.Brush,
        layer_id: 'layer-1',
        color: [22, 121, 234, 255],
        secondary_color: [255, 255, 255, 255],
        brush: createDefaultBrushSettings(),
        point: createStrokePoint(16, 16),
      })
    );
    const bBegin = await c2.nextMessage();
    assert.equal(bBegin.op, 'beginTool');

    c1.send(
      JSON.stringify({
        op: 'nextToolArray',
        drawing_id: 'test-room',
        stroke_id: 'alice-st1',
        points: [createStrokePoint(48, 48)],
      })
    );
    const bNext = await c2.nextMessage();
    assert.equal(bNext.op, 'nextToolArray');

    c1.send(JSON.stringify({ op: 'endTool', drawing_id: 'test-room', stroke_id: 'alice-st1' }));
    const bEnd = await c2.nextMessage();
    assert.equal(bEnd.op, 'endTool');

    // Chat message
    c1.send(JSON.stringify({ op: 'chat', drawing_id: 'test-room', text: 'Hello Glacier!' }));
    const c1Chat = await c1.nextMessage();
    const c2Chat = await c2.nextMessage();
    assert.equal(c1Chat.op, 'chat');
    assert.equal(c2Chat.entry.text, 'Hello Glacier!');

    // Move active layer pixels and verify undo
    c1.send(JSON.stringify({ op: 'moveLayer', drawing_id: 'test-room', layer_id: 'layer-1', dx: 12, dy: -6 }));
    const c1Move = await c1.nextMessage();
    const c2Move = await c2.nextMessage();
    assert.equal(c1Move.op, 'boardSync');
    assert.equal(c2Move.layer_pngs.length, 1);

    // Undo moveLayer
    c1.send(JSON.stringify({ op: 'undo', drawing_id: 'test-room' }));
    const c1UndoMove = await c1.nextMessage();
    const c2UndoMove = await c2.nextMessage();
    assert.equal(c1UndoMove.op, 'boardSync');
    assert.equal(c2UndoMove.layer_pngs.length, 1);

    // Undo stroke
    c1.send(JSON.stringify({ op: 'undo', drawing_id: 'test-room' }));
    const c1Undo = await c1.nextMessage();
    const c2Undo = await c2.nextMessage();
    assert.equal(c1Undo.op, 'boardSync');
    assert.equal(c2Undo.layer_pngs.length, 1);

    // Export PNG and JPEG
    const pngRes = await fetch(`${baseUrl}/api/boards/test-room/export.png`);
    assert.equal(pngRes.status, 200);
    assert.equal(pngRes.headers.get('content-type'), 'image/png');
    assert.match(pngRes.headers.get('content-disposition'), /glacier-board\.png/);
    const pngBuf = new Uint8Array(await pngRes.arrayBuffer());
    assert.deepEqual(Array.from(pngBuf.subarray(0, 4)), [137, 80, 78, 71]);

    const jpgRes = await fetch(`${baseUrl}/api/boards/test-room/export.jpg`);
    assert.equal(jpgRes.status, 200);
    assert.equal(jpgRes.headers.get('content-type'), 'image/jpeg');
    assert.match(jpgRes.headers.get('content-disposition'), /glacier-board\.jpg/);

    c1.close();
    c2.close();
  } finally {
    await app.stop();
  }
});

test('progressive leveling curve increases per level and eraser does not raise level or line count', async () => {
  assert.ok(xpForNextLevel(2) > xpForNextLevel(1));
  assert.ok(xpForNextLevel(3) > xpForNextLevel(2));
  assert.equal(computeLevelFromXp(0), 1);
  assert.equal(computeLevelFromXp(xpForNextLevel(1)), 2);

  const app = createGlacierServer({ host: '127.0.0.1', port: 0 });
  const addr = await app.start();
  const wsUrl = `ws://127.0.0.1:${addr.port}/ws`;

  try {
    const ws = await connectWs(wsUrl);
    ws.send(JSON.stringify({ op: 'openDrawings', drawing_id: 'lvl-room', user_name: 'Painter' }));
    const init = await ws.nextMessage();
    await ws.nextMessage(); // drawingLoaded

    // Draw with Eraser -> xp, level, and lines_drawn stay 0 / 1
    ws.send(
      JSON.stringify({
        op: 'beginTool',
        drawing_id: 'lvl-room',
        stroke_id: 'er-1',
        tool: ToolId.Eraser,
        layer_id: 'layer-1',
        color: [0, 0, 0, 255],
        secondary_color: [255, 255, 255, 255],
        brush: createDefaultBrushSettings(),
        point: createStrokePoint(10, 10),
      })
    );
    ws.send(JSON.stringify({ op: 'endTool', drawing_id: 'lvl-room', stroke_id: 'er-1' }));

    // Draw 4 Brush strokes (4 * 25 = 100 XP -> reaches level 2)
    for (let i = 0; i < 4; i++) {
      ws.send(
        JSON.stringify({
          op: 'beginTool',
          drawing_id: 'lvl-room',
          stroke_id: `br-${i}`,
          tool: ToolId.Brush,
          layer_id: 'layer-1',
          color: [139, 92, 246, 255],
          secondary_color: [255, 255, 255, 255],
          brush: createDefaultBrushSettings(),
          point: createStrokePoint(20 + i, 20),
        })
      );
      ws.send(JSON.stringify({ op: 'endTool', drawing_id: 'lvl-room', stroke_id: `br-${i}` }));
    }

    // Wait briefly for server message processing via a chat roundtrip
    ws.send(JSON.stringify({ op: 'chat', drawing_id: 'lvl-room', text: 'done' }));
    await ws.nextMessage();

    const room = app.state.rooms.get('lvl-room');
    const presence = room.users.get(init.user.user_id);
    assert.equal(presence.lines_drawn, 4);
    assert.equal(presence.xp, 100);
    assert.equal(presence.level, 2);

    ws.close();
  } finally {
    await app.stop();
  }
});
