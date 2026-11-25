import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { PNG } from 'pngjs';
import WebSocket from 'ws';
import { createGlacierServer } from '../src/server/app.js';

function connectWs(url, headers = {}) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url, { headers });
    const queue = [];
    const waiters = [];

    ws.on('message', (data) => {
      const msg = JSON.parse(data.toString('utf8'));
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

test('accounts, login/logout, anonymous drawing, and private boards access control', async () => {
  const app = createGlacierServer({ host: '127.0.0.1', port: 0, seedJams: true });
  const addr = await app.start();
  const baseUrl = `http://127.0.0.1:${addr.port}`;
  const wsUrl = `ws://127.0.0.1:${addr.port}/ws`;

  try {
    // 1. Anonymous user status & anonymous public board drawing still works
    const anonMe = await (await fetch(`${baseUrl}/api/auth/me`)).json();
    assert.equal(anonMe.user, null);

    const anonCreatePriv = await fetch(`${baseUrl}/api/boards`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Secret', isPrivate: true }),
    });
    assert.equal(anonCreatePriv.status, 401);

    const anonCreatePub = await fetch(`${baseUrl}/api/boards`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: 'pub-anon', title: 'Public Sketch', width: 64, height: 64 }),
    });
    assert.equal(anonCreatePub.status, 200);

    const anonWs = await connectWs(wsUrl);
    anonWs.send(JSON.stringify({ op: 'openDrawings', drawing_id: 'pub-anon' }));
    const anonInit = await anonWs.nextMessage();
    assert.equal(anonInit.op, 'init');
    assert.equal(anonInit.user.account_id, null);
    const anonLoaded = await anonWs.nextMessage();
    assert.equal(anonLoaded.op, 'drawingLoaded');
    anonWs.close();

    // 2. Register Alice and Bob
    const regAlice = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'alice', password: 'password123', displayName: 'Alice A' }),
    });
    assert.equal(regAlice.status, 201);
    const aliceCookie = regAlice.headers.get('set-cookie').split(';')[0];
    const aliceData = await regAlice.json();
    assert.equal(aliceData.user.username, 'alice');

    // Invalid usernames (hyphen, space, non-English) rejected; valid English/number/_ saves lowercase & displayName accepts anything
    for (const badName of ['alice-1', 'bad name', 'αβγ']) {
      const badRes = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: badName, password: 'password123' }),
      });
      assert.equal(badRes.status, 400, `expected 400 for username ${badName}`);
    }

    const mixedReg = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'Art_User99',
        password: 'password123',
        displayName: '❄️ Art Queen ★ 123!',
      }),
    });
    assert.equal(mixedReg.status, 201);
    const mixedJson = await mixedReg.json();
    assert.equal(mixedJson.user.username, 'art_user99');
    assert.equal(mixedJson.user.displayName, '❄️ Art Queen ★ 123!');

    // Duplicate username rejected
    const dupReg = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'ALICE', password: 'password123' }),
    });
    assert.equal(dupReg.status, 409);

    const regBob = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'bob', password: 'password456' }),
    });
    assert.equal(regBob.status, 201);
    const bobCookie = regBob.headers.get('set-cookie').split(';')[0];

    // Logout & login roundtrip
    const logoutRes = await fetch(`${baseUrl}/api/auth/logout`, {
      method: 'POST',
      headers: { Cookie: bobCookie },
    });
    assert.equal(logoutRes.status, 200);
    const bobAfterLogout = await (
      await fetch(`${baseUrl}/api/auth/me`, { headers: { Cookie: bobCookie } })
    ).json();
    assert.equal(bobAfterLogout.user, null);

    const badLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'bob', password: 'wrong' }),
    });
    assert.equal(badLogin.status, 401);

    const loginBob = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'bob', password: 'password456' }),
    });
    assert.equal(loginBob.status, 200);
    const bobFreshCookie = loginBob.headers.get('set-cookie').split(';')[0];

    // 3. Alice creates a private board
    const privRes = await fetch(`${baseUrl}/api/boards`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: aliceCookie },
      body: JSON.stringify({
        id: 'alice-vault',
        title: 'Alice Secret Canvas',
        width: 128,
        height: 128,
        isPrivate: true,
      }),
    });
    assert.equal(privRes.status, 200);
    const privBoard = (await privRes.json()).board;
    assert.equal(privBoard.is_private, true);
    assert.equal(privBoard.owner_username, 'alice');

    // Listing: Alice sees it; anonymous and Bob do NOT
    const aliceList = await (
      await fetch(`${baseUrl}/api/boards`, { headers: { Cookie: aliceCookie } })
    ).json();
    assert.ok(aliceList.boards.some((b) => b.id === 'alice-vault'));

    const anonList = await (await fetch(`${baseUrl}/api/boards`)).json();
    assert.equal(anonList.boards.some((b) => b.id === 'alice-vault'), false);

    const bobList = await (
      await fetch(`${baseUrl}/api/boards`, { headers: { Cookie: bobFreshCookie } })
    ).json();
    assert.equal(bobList.boards.some((b) => b.id === 'alice-vault'), false);

    // Direct HTTP access & exports blocked for anonymous (401) and Bob (403)
    assert.equal((await fetch(`${baseUrl}/api/boards/alice-vault`)).status, 401);
    assert.equal((await fetch(`${baseUrl}/api/boards/alice-vault/export.png`)).status, 401);
    assert.equal((await fetch(`${baseUrl}/d/alice-vault`)).status, 401);

    assert.equal(
      (await fetch(`${baseUrl}/api/boards/alice-vault`, { headers: { Cookie: bobFreshCookie } })).status,
      403
    );
    assert.equal(
      (await fetch(`${baseUrl}/d/alice-vault`, { headers: { Cookie: bobFreshCookie } })).status,
      403
    );

    // WebSocket openDrawings blocked for anonymous & Bob
    const blockedWs = await connectWs(wsUrl, { Cookie: bobFreshCookie });
    blockedWs.send(JSON.stringify({ op: 'openDrawings', drawing_id: 'alice-vault' }));
    const errMsg = await blockedWs.nextMessage();
    assert.equal(errMsg.op, 'error');
    assert.equal(errMsg.code, 'FORBIDDEN');
    blockedWs.close();

    // 4. Alice invites Bob -> Bob can now list, view, and join via WebSocket
    const invRes = await fetch(`${baseUrl}/api/boards/alice-vault/members`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: aliceCookie },
      body: JSON.stringify({ username: 'bob' }),
    });
    assert.equal(invRes.status, 200);
    const invData = await invRes.json();
    assert.deepEqual(invData.board.allowed_usernames, ['bob']);

    const bobListAfter = await (
      await fetch(`${baseUrl}/api/boards`, { headers: { Cookie: bobFreshCookie } })
    ).json();
    assert.ok(bobListAfter.boards.some((b) => b.id === 'alice-vault'));

    const bobWs = await connectWs(wsUrl, { Cookie: bobFreshCookie });
    bobWs.send(JSON.stringify({ op: 'openDrawings', drawing_id: 'alice-vault' }));
    const bobInit = await bobWs.nextMessage();
    assert.equal(bobInit.op, 'init');
    assert.equal(bobInit.user.username, 'bob');
    const bobLoaded = await bobWs.nextMessage();
    assert.equal(bobLoaded.op, 'drawingLoaded');

    // 5. Alice revokes Bob -> Bob is evicted immediately and blocked again
    const delRes = await fetch(`${baseUrl}/api/boards/alice-vault/members/bob`, {
      method: 'DELETE',
      headers: { Cookie: aliceCookie },
    });
    assert.equal(delRes.status, 200);
    const evicted = await bobWs.nextMessage();
    assert.equal(evicted.op, 'error');
    assert.equal(evicted.code, 'FORBIDDEN');
    bobWs.close();
  } finally {
    await app.stop();
  }
});

test('default admin:admin login, forced credential change, moderator vs owner roles, pinning, deletion, and cover refresh', async () => {
  const app = createGlacierServer({ host: '127.0.0.1', port: 0 });
  const addr = await app.start();
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  try {
    // 1. Default server has NO fake art jams
    const initialBoards = await (await fetch(`${baseUrl}/api/boards`)).json();
    assert.equal(initialBoards.boards.length, 0);

    // 2. Default admin:admin login triggers mustChangeCredentials
    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'admin' }),
    });
    assert.equal(loginRes.status, 200);
    const adminCookie = loginRes.headers.get('set-cookie').split(';')[0];
    const loginData = await loginRes.json();
    assert.equal(loginData.user.role, 'owner');
    assert.equal(loginData.user.mustChangeCredentials, true);

    // Admin actions blocked until credentials are changed
    const blockedSettings = await fetch(`${baseUrl}/api/admin/settings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ coverRefreshMinutes: 2 }),
    });
    assert.equal(blockedSettings.status, 403);

    // Reject keeping 'admin' username or password
    const keepAdmin = await fetch(`${baseUrl}/api/auth/change-credentials`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ username: 'admin', password: 'newpassword123' }),
    });
    assert.equal(keepAdmin.status, 400);

    // Change both username and password
    const changed = await fetch(`${baseUrl}/api/auth/change-credentials`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ username: 'chief_owner', password: 'supersecret99' }),
    });
    assert.equal(changed.status, 200);
    const changedData = await changed.json();
    assert.equal(changedData.user.username, 'chief_owner');
    assert.equal(changedData.user.mustChangeCredentials, false);

    // 3. Owner creates a moderator and updates cover refresh interval
    const modRes = await fetch(`${baseUrl}/api/admin/admins`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ username: 'mod_jane', password: 'modpassword', role: 'moderator' }),
    });
    assert.equal(modRes.status, 200);
    assert.equal((await modRes.json()).user.role, 'moderator');

    const settingsRes = await fetch(`${baseUrl}/api/admin/settings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ coverRefreshMinutes: 12 }),
    });
    assert.equal(settingsRes.status, 200);
    assert.equal((await settingsRes.json()).coverRefreshMinutes, 12);

    // Log in as moderator
    const modLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'mod_jane', password: 'modpassword' }),
    });
    const modCookie = modLogin.headers.get('set-cookie').split(';')[0];

    // Moderator CANNOT change owner settings or add admins
    assert.equal(
      (
        await fetch(`${baseUrl}/api/admin/settings`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: modCookie },
          body: JSON.stringify({ coverRefreshMinutes: 1 }),
        })
      ).status,
      403
    );
    assert.equal(
      (
        await fetch(`${baseUrl}/api/admin/admins`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: modCookie },
          body: JSON.stringify({ username: 'someone', password: 'password123', role: 'owner' }),
        })
      ).status,
      403
    );

    // 4. Create two real boards, moderator pins the second one -> pinned sorts first
    await fetch(`${baseUrl}/api/boards`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: 'jam-1', title: 'Jam One', width: 64, height: 64 }),
    });
    await fetch(`${baseUrl}/api/boards`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: 'jam-2', title: 'Jam Two', width: 64, height: 64 }),
    });

    const pinRes = await fetch(`${baseUrl}/api/boards/jam-2/pin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: modCookie },
      body: JSON.stringify({ pinned: true }),
    });
    assert.equal(pinRes.status, 200);
    assert.equal((await pinRes.json()).board.pinned, true);

    const listed = await (await fetch(`${baseUrl}/api/boards`)).json();
    assert.equal(listed.boards[0].id, 'jam-2');
    assert.equal(listed.boards[0].pinned, true);

    // Cover PNG endpoint works
    const coverRes = await fetch(`${baseUrl}/api/boards/jam-2/cover.png`);
    assert.equal(coverRes.status, 200);
    assert.equal(coverRes.headers.get('content-type'), 'image/png');

    // Moderator deletes jam-1
    const delJamRes = await fetch(`${baseUrl}/api/boards/jam-1`, {
      method: 'DELETE',
      headers: { Cookie: modCookie },
    });
    assert.equal(delJamRes.status, 200);
    const listedAfterDel = await (await fetch(`${baseUrl}/api/boards`)).json();
    assert.equal(listedAfterDel.boards.length, 1);
    assert.equal(listedAfterDel.boards[0].id, 'jam-2');
  } finally {
    await app.stop();
  }
});

test('board persistence across restarts, creator/admin lock, .glacier export/import, auto-delete, and image paste', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'glacier-persist-'));
  const authPath = path.join(tmpDir, 'auth.json');

  const png = new PNG({ width: 8, height: 8 });
  for (let i = 0; i < png.data.length; i += 4) {
    png.data[i] = 10;
    png.data[i + 1] = 200;
    png.data[i + 2] = 90;
    png.data[i + 3] = 255;
  }
  const pngB64 = PNG.sync.write(png).toString('base64');

  let creatorCookie = '';
  let otherCookie = '';
  let ownerCookie = '';
  let createdBoardId = '';

  const app1 = createGlacierServer({
    host: '127.0.0.1',
    port: 0,
    seedJams: false,
    authStoragePath: authPath,
  });
  await app1.start();
  const base1 = `http://127.0.0.1:${app1.server.address().port}`;
  const ws1 = `ws://127.0.0.1:${app1.server.address().port}/ws`;

  try {
    // Owner changes default credentials
    const loginAdmin = await fetch(`${base1}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'admin' }),
    });
    ownerCookie = loginAdmin.headers.get('set-cookie').split(';')[0];
    await fetch(`${base1}/api/auth/change-credentials`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: ownerCookie },
      body: JSON.stringify({ username: 'owneruser', password: 'ownerpass1' }),
    });

    // Creator & another regular user
    const r1 = await fetch(`${base1}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'creator1', password: 'password1' }),
    });
    creatorCookie = r1.headers.get('set-cookie').split(';')[0];

    const r2 = await fetch(`${base1}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'other1', password: 'password1' }),
    });
    otherCookie = r2.headers.get('set-cookie').split(';')[0];

    // Creator creates a board & imports an image onto a new owned layer, adjusts opacity, and moves it
    const bRes = await fetch(`${base1}/api/boards`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: creatorCookie },
      body: JSON.stringify({ title: 'Persistent Art', width: 64, height: 64 }),
    });
    assert.equal(bRes.status, 200);
    createdBoardId = (await bRes.json()).board.id;

    const ws = await connectWs(ws1, { Cookie: creatorCookie });
    ws.send(JSON.stringify({ op: 'openDrawings', drawing_id: createdBoardId }));
    const initMsg = await ws.nextMessage();
    assert.equal(initMsg.op, 'init');
    const loadedMsg = await ws.nextMessage();
    assert.equal(loadedMsg.op, 'drawingLoaded');

    // Paste/import image onto a new layer owned by creator, adjust opacity, move layer
    ws.send(
      JSON.stringify({
        op: 'importImage',
        drawing_id: createdBoardId,
        layer_id: 'layer-1',
        x: 4,
        y: 4,
        width: 8,
        height: 8,
        png_base64: pngB64,
        create_layer: true,
        layer_name: 'Photo Layer',
      })
    );
    const syncAfterImg = await ws.nextMessage();
    assert.equal(syncAfterImg.op, 'boardSync');
    assert.equal(syncAfterImg.board.layers.length, 2);
    const photoLayerId = syncAfterImg.focus_layer_id;
    assert.ok(photoLayerId);
    assert.equal(syncAfterImg.board.layers[1].owner_name, 'creator1');

    ws.send(
      JSON.stringify({
        op: 'updateLayerMeta',
        drawing_id: createdBoardId,
        layer_id: photoLayerId,
        opacity: 0.5,
      })
    );
    const syncOpacity = await ws.nextMessage();
    assert.equal(syncOpacity.board.layers[1].opacity, 0.5);

    ws.send(
      JSON.stringify({
        op: 'moveLayer',
        drawing_id: createdBoardId,
        layer_id: photoLayerId,
        dx: 6,
        dy: 4,
      })
    );
    const syncMove = await ws.nextMessage();
    assert.equal(syncMove.op, 'boardSync');

    // Confirm moved pixel exists at (10, 8) -> (4+6, 4+4) and old (4, 4) is empty
    const room = app1.state.rooms.get(createdBoardId);
    const photoLayer = room.board.layer(photoLayerId);
    const movedOff = (8 * 64 + 10) * 4;
    const oldOff = (4 * 64 + 4) * 4;
    assert.equal(photoLayer.pixels[movedOff + 1], 200);
    assert.equal(photoLayer.pixels[oldOff + 3], 0);

    // Non-creator regular user CANNOT lock board
    const badLock = await fetch(`${base1}/api/boards/${createdBoardId}/lock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: otherCookie },
      body: JSON.stringify({ locked: true }),
    });
    assert.equal(badLock.status, 403);

    // Creator locks the board; WS draw attempt must be blocked
    const goodLock = await fetch(`${base1}/api/boards/${createdBoardId}/lock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: creatorCookie },
      body: JSON.stringify({ locked: true }),
    });
    assert.equal(goodLock.status, 200);
    assert.equal((await goodLock.json()).board.locked, true);
    const lockSync = await ws.nextMessage();
    assert.equal(lockSync.board.locked, true);

    ws.send(
      JSON.stringify({
        op: 'shapeTool',
        drawing_id: createdBoardId,
        tool: 'Rect',
        layer_id: photoLayerId,
        color: [255, 0, 0, 255],
        x0: 0,
        y0: 0,
        x1: 20,
        y1: 20,
        stroke_width: 2,
        filled: true,
      })
    );
    const blockedToast = await ws.nextMessage();
    assert.equal(blockedToast.op, 'toast');
    assert.match(blockedToast.message, /locked/i);

    // Owner admin can unlock the board
    const adminUnlock = await fetch(`${base1}/api/boards/${createdBoardId}/lock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: ownerCookie },
      body: JSON.stringify({ locked: false }),
    });
    assert.equal(adminUnlock.status, 200);
    assert.equal((await adminUnlock.json()).board.locked, false);
    const unlockSync = await ws.nextMessage();
    assert.equal(unlockSync.board.locked, false);

    // Export .glacier and import BOTH keeping and stripping layer owners
    const exportRes = await fetch(`${base1}/api/boards/${createdBoardId}/export.glacier`, {
      headers: { Cookie: creatorCookie },
    });
    assert.equal(exportRes.status, 200);
    const exportedGlacier = await exportRes.json();
    assert.equal(exportedGlacier.format, 'glacier-board-v1');
    assert.equal(exportedGlacier.layers.length, 2);

    const impKeepRes = await fetch(`${base1}/api/boards/import`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: otherCookie },
      body: JSON.stringify({ boardData: exportedGlacier, keepLayerOwners: true, title: 'Keep Owners' }),
    });
    assert.equal(impKeepRes.status, 201);
    const impKeepBoard = (await impKeepRes.json()).board;
    assert.equal(impKeepBoard.layers[1].owner_name, 'creator1');

    // Original layer owner account (new WS session) AND board owner (other1) CAN edit kept-owner layer;
    // unrelated anonymous artist CANNOT edit it.
    const anonWs = await connectWs(ws1);
    anonWs.send(JSON.stringify({ op: 'openDrawings', drawing_id: impKeepBoard.id }));
    await anonWs.nextMessage();
    await anonWs.nextMessage();
    anonWs.send(
      JSON.stringify({
        op: 'moveLayer',
        drawing_id: impKeepBoard.id,
        layer_id: impKeepBoard.layers[1].id,
        dx: 2,
        dy: 0,
      })
    );
    const anonBlocked = await anonWs.nextMessage();
    assert.equal(anonBlocked.op, 'toast');
    assert.match(anonBlocked.message, /owned by/i);
    anonWs.close();

    const creatorWsNew = await connectWs(ws1, { Cookie: creatorCookie });
    creatorWsNew.send(JSON.stringify({ op: 'openDrawings', drawing_id: impKeepBoard.id }));
    await creatorWsNew.nextMessage();
    await creatorWsNew.nextMessage();
    creatorWsNew.send(
      JSON.stringify({
        op: 'moveLayer',
        drawing_id: impKeepBoard.id,
        layer_id: impKeepBoard.layers[1].id,
        dx: 2,
        dy: 0,
      })
    );
    const creatorMoveOk = await creatorWsNew.nextMessage();
    assert.equal(creatorMoveOk.op, 'boardSync');
    creatorWsNew.close();

    const boardOwnerWs = await connectWs(ws1, { Cookie: otherCookie });
    boardOwnerWs.send(JSON.stringify({ op: 'openDrawings', drawing_id: impKeepBoard.id }));
    await boardOwnerWs.nextMessage();
    await boardOwnerWs.nextMessage();
    boardOwnerWs.send(
      JSON.stringify({
        op: 'moveLayer',
        drawing_id: impKeepBoard.id,
        layer_id: impKeepBoard.layers[1].id,
        dx: 1,
        dy: 1,
      })
    );
    const ownerMoveOk = await boardOwnerWs.nextMessage();
    assert.equal(ownerMoveOk.op, 'boardSync');
    boardOwnerWs.send(
      JSON.stringify({
        op: 'disownLayer',
        drawing_id: impKeepBoard.id,
        layer_id: impKeepBoard.layers[1].id,
      })
    );
    const ownerDisownOk = await boardOwnerWs.nextMessage();
    assert.equal(ownerDisownOk.op, 'boardSync');
    assert.equal(ownerDisownOk.board.layers[1].owner_id, null);
    boardOwnerWs.close();

    const impStripRes = await fetch(`${base1}/api/boards/import`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: otherCookie },
      body: JSON.stringify({ boardData: exportedGlacier, keepLayerOwners: false, title: 'No Owners' }),
    });
    assert.equal(impStripRes.status, 201);
    const impStripBoard = (await impStripRes.json()).board;
    assert.equal(impStripBoard.layers[1].owner_id, null);
    assert.equal(impStripBoard.layers[1].owner_name, null);

    ws.close();
  } finally {
    await app1.stop();
  }

  // Restart server from same auth/data dir -> all persisted boards & pixels reload!
  const app2 = createGlacierServer({
    host: '127.0.0.1',
    port: 0,
    seedJams: false,
    authStoragePath: authPath,
  });
  await app2.start();
  const base2 = `http://127.0.0.1:${app2.server.address().port}`;

  try {
    const listedAfterRestart = await (await fetch(`${base2}/api/boards`)).json();
    assert.equal(listedAfterRestart.boards.length, 3);
    const reloaded = app2.state.rooms.get(createdBoardId);
    assert.ok(reloaded);
    assert.equal(reloaded.board.title, 'Persistent Art');
    assert.equal(reloaded.board.layers.length, 2);
    assert.equal(reloaded.board.layers[1].meta.opacity, 0.5);
    assert.equal(reloaded.board.layers[1].pixels[(8 * 64 + 10) * 4 + 1], 200);

    // Backdate one board to 10 days ago and verify auto-delete removes only boards older than X days
    reloaded.board.createdAt = Date.now() - 10 * 86400 * 1000;
    app2.state.saveRoom(createdBoardId);

    const setDaysRes = await fetch(`${base2}/api/admin/settings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: ownerCookie },
      body: JSON.stringify({ autoDeleteDays: 5 }),
    });
    assert.equal(setDaysRes.status, 200);
    const setDaysJson = await setDaysRes.json();
    assert.equal(setDaysJson.autoDeleteDays, 5);
    assert.equal(setDaysJson.deletedCount, 1);

    const listedAfterPrune = await (await fetch(`${base2}/api/boards`)).json();
    assert.equal(listedAfterPrune.boards.length, 2);
    assert.ok(!listedAfterPrune.boards.some((b) => b.id === createdBoardId));

    // Disable auto-delete
    const disableRes = await fetch(`${base2}/api/admin/settings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: ownerCookie },
      body: JSON.stringify({ autoDeleteDays: null }),
    });
    assert.equal(disableRes.status, 200);
    assert.equal((await disableRes.json()).autoDeleteDays, null);
  } finally {
    await app2.stop();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
