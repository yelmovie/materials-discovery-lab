# Polish a part GLB from scripts/meshy/segment-parts.py before pack-parts.mjs (2026-12-05 staging).
# Run: Blender -b --factory-startup --python scripts/meshy/upgrade-parts.py -- <umbrella|box> <in-parts.glb> <out.glb> <workdir>, then pack-parts.mjs (umbrella 0.1/0.004, box 0.05/0.004).
# Keeps part names, one mesh per part, scale/origin/up axis. Geometry is only moved along the normal (UVs stay put),
# textures are cleaned in surface space per part (island-aware median + low-frequency colour evening), the Meshy
# relief normal map is halved, roughness is made even per part. Umbrella: the broken ribs/shaft are rebuilt as clean tubes.
import bpy, bmesh, sys, os, math, time, json, numpy as np, mathutils
from mathutils.bvhtree import BVHTree

kind, src, out, work = sys.argv[sys.argv.index('--') + 1:][:4]
T0 = time.time()
def log(*a): print('UPG %6.1fs' % (time.time() - T0), *a, flush=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
O = {o.name: o for o in bpy.context.scene.objects if o.type == 'MESH'}
log('parts', {n: len(o.data.polygons) for n, o in O.items()})
for o in O.values(): assert o.matrix_world == mathutils.Matrix.Identity(4), o.name

# ---------- per-part settings ----------
# even: low-frequency colour evening strength; med: island-aware 5x5 median; rough: 'mean' = even roughness at the part's
# own mean (keeps the viewer's finish x map product the same on average), a number = that roughness, None = keep map.
# flat: how much of the Meshy relief normal map is removed. iters: normal-direction smoothing passes.
CFG = {
    'umbrella': {
        'canopy': dict(even=.6, med=True, rough=.78, flat=.6, iters=15),
        'frame': dict(even=0, med=True, rough=None, flat=.5, iters=5),
        'handle': dict(even=.35, med=True, rough=None, flat=.5, iters=30),
    },
    'box': {
        'body': dict(even=.65, med=3, rough='mean', flat=.8, iters=40),
        'lid': dict(even=.65, med=3, rough='mean', flat=.8, iters=30),
        'window': dict(even=0, med=False, rough=None, flat=0, iters=4),
        'handle': dict(even=.3, med=True, rough=None, flat=.5, iters=12),
        'bumper': dict(even=.4, med=True, rough='mean', flat=.5, iters=12),
    },
}[kind]

def weld(o, dist=1e-6):
    bm = bmesh.new(); bm.from_mesh(o.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=dist)
    bm.to_mesh(o.data); bm.free(); o.data.update()

for o in O.values(): weld(o)

def verts(me):
    a = np.zeros(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', a); return a.reshape(-1, 3)
def set_verts(me, a): me.vertices.foreach_set('co', a.astype(np.float32).ravel()); me.update()
def tris(me):
    me.calc_loop_triangles()
    t = np.zeros(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get('vertices', t)
    l = np.zeros(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get('loops', l)
    return t.reshape(-1, 3), l.reshape(-1, 3)
def edges(me):
    e = np.zeros(len(me.edges) * 2, np.int32); me.edges.foreach_get('vertices', e); return e.reshape(-1, 2)
def uvs(me):
    u = np.zeros(len(me.loops) * 2, np.float32); me.uv_layers.active.data.foreach_get('uv', u); return u.reshape(-1, 2)
def border_verts(me):
    # Vertices on open or non-manifold edges stay pinned so neighbouring parts keep meeting exactly.
    e = edges(me); t, _ = tris(me)
    key = lambda a, b: np.minimum(a, b).astype(np.int64) * 10_000_000 + np.maximum(a, b)
    te = np.concatenate([key(t[:, 0], t[:, 1]), key(t[:, 1], t[:, 2]), key(t[:, 2], t[:, 0])])
    k, c = np.unique(te, return_counts=True)
    bad = k[c != 2]
    pin = np.zeros(len(me.vertices), bool); pin[(bad // 10_000_000).astype(int)] = True; pin[(bad % 10_000_000).astype(int)] = True
    return pin

def vnormals(co, t):
    fn = np.cross(co[t[:, 1]] - co[t[:, 0]], co[t[:, 2]] - co[t[:, 0]])
    vn = np.zeros_like(co)
    for k in range(3): np.add.at(vn, t[:, k], fn)
    return vn / np.maximum(np.linalg.norm(vn, axis=1, keepdims=True), 1e-12)

def smooth(o, iters, sigma=.35):
    """Bilateral normal filtering + vertex fitting (Sun et al. 2007): face normals are averaged with neighbours that
    face almost the same way (creases keep their angle), then vertices move along the face normals to match them.
    Removes Meshy lumps without shrinking thin parts and without sliding the texture."""
    if iters <= 0: return
    me = o.data; co = verts(me).astype(np.float64); t, _ = tris(me); pin = border_verts(me); n = len(co); F = len(t)
    key = lambda a, b: np.minimum(a, b).astype(np.int64) * 10_000_000 + np.maximum(a, b)
    ek = np.concatenate([key(t[:, 0], t[:, 1]), key(t[:, 1], t[:, 2]), key(t[:, 2], t[:, 0])]); ef = np.tile(np.arange(F), 3)
    o_ = np.argsort(ek, kind='stable'); ek, ef = ek[o_], ef[o_]; same = ek[1:] == ek[:-1]
    fa, fb = ef[:-1][same], ef[1:][same]
    cnt = np.zeros(n); [np.add.at(cnt, t[:, k], 1) for k in range(3)]
    for outer in range(2):
        fn = np.cross(co[t[:, 1]] - co[t[:, 0]], co[t[:, 2]] - co[t[:, 0]]); ar = np.linalg.norm(fn, axis=1); n0 = fn / np.maximum(ar, 1e-15)[:, None]
        nf = n0.copy()
        for _ in range(iters):
            w = np.exp(-((1 - np.einsum('ij,ij->i', nf[fa], nf[fb])) / sigma) ** 2)
            acc = nf * ar[:, None]
            for k in range(3):
                acc[:, k] += np.bincount(fa, w * ar[fb] * nf[fb, k], F) + np.bincount(fb, w * ar[fa] * nf[fa, k], F)
            nf = acc / np.maximum(np.linalg.norm(acc, axis=1), 1e-15)[:, None]
        for _ in range(max(10, iters // 2)):
            c = co[t].mean(1); d = np.zeros_like(co)
            for k in range(3):
                h = np.einsum('ij,ij->i', nf, c - co[t[:, k]])[:, None] * nf
                for j in range(3): d[:, j] += np.bincount(t[:, k], h[:, j], n)
            d /= np.maximum(cnt, 1)[:, None]; d[pin] = 0; co += d
    set_verts(me, co)

# ---------- umbrella: take the broken ribs out of the frame ----------
def axis_info():
    f, c, h = verts(O['frame'].data), verts(O['canopy'].data), verts(O['handle'].data)
    band = (f[:, 2] > h[:, 2].max() + .05) & (f[:, 2] < c[:, 2].min())
    ax = np.median(f[band][:, :2], 0)
    return f, c, h, ax

FILLER = None
if kind == 'umbrella':
    f, c, h, ax = axis_info()
    rf = np.hypot(*(f[:, :2] - ax).T)
    htop = float(h[:, 2].max())
    # Tip beads: 8 clusters at the rim (angle from the rib tips), measured before anything is removed.
    rmax = rf.max(); tipv = f[rf > rmax * .93]
    ang = np.arctan2(tipv[:, 1] - ax[1], tipv[:, 0] - ax[0])
    off = math.atan2(np.sin(ang * 8).mean(), np.cos(ang * 8).mean()) / 8
    beads = []
    for k in range(8):
        a0 = off + k * math.pi / 4; d = np.angle(np.exp(1j * (ang - a0)))
        s = tipv[np.abs(d) < math.radians(15)]
        if len(s) < 20: continue
        rs = np.hypot(*(s[:, :2] - ax).T); s = s[rs > rs.max() - .04]
        cen = s.mean(0); rad = float(np.clip(np.percentile(np.linalg.norm(s - cen, axis=1), 85), .012, .022))
        beads.append((mathutils.Vector(cen.tolist()), rad))
    log('beads', len(beads), [(tuple(round(x, 3) for x in b), round(r, 4)) for b, r in beads])

    # Frame faces: keep the collar ring on the handle; faces welded to the canopy become canopy "filler" that is
    # pulled flat into the cloth (so the cloth stays closed); everything else of the old frame is removed.
    cb = bmesh.new(); cb.from_mesh(O['canopy'].data); cb.verts.ensure_lookup_table()
    comp = {}; seen = set()
    for v in cb.verts:
        if v.index in seen: continue
        st = [v]; seen.add(v.index); cur = []
        while st:
            x = st.pop(); cur.append(x)
            for e_ in x.link_edges:
                y = e_.other_vert(x)
                if y.index not in seen: seen.add(y.index); st.append(y)
        comp[len(comp)] = cur
    big = max(comp.values(), key=len); bigset = {v.index for v in big}
    drop = [v for v in cb.verts if v.index not in bigset]
    log('cloth pieces', len(comp), 'dropped verts', len(drop))
    bmesh.ops.delete(cb, geom=drop, context='VERTS'); cb.to_mesh(O['canopy'].data); O['canopy'].data.update()
    bm = bmesh.new(); bm.from_mesh(O['frame'].data); bm.verts.ensure_lookup_table(); bm.faces.ensure_lookup_table()
    key = lambda co: (round(co.x, 5), round(co.y, 5), round(co.z, 5))
    ckeys = {key(v.co) for v in cb.verts if v.is_boundary}; cb.free()
    pinned = np.array([key(v.co) in ckeys for v in bm.verts])
    zc = htop + .045
    collar = np.array([all(v.co.z < zc for v in fc.verts) for fc in bm.faces])
    nv = len(bm.verts)
    # Hop distance (over non-collar faces) from the canopy seam.
    fe = np.array([(fc.verts[i].index, fc.verts[(i + 1) % len(fc.verts)].index) for fc in bm.faces if not collar[fc.index] for i in range(len(fc.verts))])
    hop = np.where(pinned, 0, 10 ** 6).astype(np.int64)
    for _ in range(14):
        nh = hop.copy(); np.minimum.at(nh, fe[:, 0], hop[fe[:, 1]] + 1); np.minimum.at(nh, fe[:, 1], hop[fe[:, 0]] + 1); hop = nh
    fill = np.array([not collar[fc.index] and all(hop[v.index] <= 10 for v in fc.verts) for fc in bm.faces])
    log('frame faces', len(bm.faces), 'collar', int(collar.sum()), 'filler', int(fill.sum()))
    # Filler goes to its own object (pulled into the cloth below); the frame keeps only the collar.
    fb = bm.copy(); fb.faces.ensure_lookup_table()
    bmesh.ops.delete(fb, geom=[fc for fc in fb.faces if not fill[fc.index]], context='FACES')
    bmesh.ops.delete(bm, geom=[fc for fc in bm.faces if not collar[fc.index]], context='FACES')
    bm.to_mesh(O['frame'].data); bm.free(); O['frame'].data.update()
    fme = bpy.data.meshes.new('filler'); fb.to_mesh(fme); fb.free()
    FILLER = bpy.data.objects.new('filler', fme); bpy.context.scene.collection.objects.link(FILLER)
    FILLER.data.materials.clear(); FILLER.data.materials.append(O['canopy'].data.materials[0])
    # Harmonic collapse: the seam stays, the old rib bulge becomes a membrane across the gap in the cloth.
    co = verts(fme).astype(np.float64); e = edges(fme); pin = np.array([key(mathutils.Vector(p)) in ckeys for p in co])
    a, b = e[:, 0], e[:, 1]; n = len(co); W = np.bincount(a, minlength=n) + np.bincount(b, minlength=n)
    lab = np.arange(n)
    while True:
        m = np.minimum(lab[a], lab[b]); nl = lab.copy(); np.minimum.at(nl, a, m); np.minimum.at(nl, b, m); nl = nl[nl]
        if np.array_equal(nl, lab): break
        lab = nl
    anchored = np.isin(lab, np.unique(lab[pin]))
    for _ in range(2500):
        avg = np.stack([np.bincount(a, co[b, k], n) + np.bincount(b, co[a, k], n) for k in range(3)], 1) / np.maximum(W, 1)[:, None]
        co[~pin] = avg[~pin]
    set_verts(fme, co)
    if (~anchored).any():
        fb = bmesh.new(); fb.from_mesh(fme); fb.verts.ensure_lookup_table()
        bmesh.ops.delete(fb, geom=[fb.verts[i] for i in np.where(~anchored)[0]], context='VERTS'); fb.to_mesh(fme); fb.free()
    log('filler verts', n, 'pinned', int(pin.sum()), 'floating removed', int((~anchored).sum()))
    can = O['canopy']
    for o_, v_ in ((can, 0), (FILLER, 1)):
        at_ = o_.data.attributes.new('repaint', 'INT', 'FACE'); at_.data.foreach_set('value', np.full(len(o_.data.polygons), v_, np.int32))
    bpy.ops.object.select_all(action='DESELECT'); can.select_set(True); FILLER.select_set(True)
    bpy.context.view_layer.objects.active = can; bpy.ops.object.join()
    weld(can, 1e-5)
    # Old rib stubs that were coloured like the cloth (so they were segmented as canopy) hang below it: pull every
    # vertex that sits far from a strongly smoothed copy of the cloth back onto that copy.
    me = can.data; co = verts(me).astype(np.float64); e = edges(me); pin = border_verts(me); a, b = e[:, 0], e[:, 1]; n = len(co)
    W = np.bincount(a, minlength=n) + np.bincount(b, minlength=n); ref = co.copy()
    for _ in range(200):
        for step in (.6, -.63):
            avg = np.stack([np.bincount(a, ref[b, k], n) + np.bincount(b, ref[a, k], n) for k in range(3)], 1) / np.maximum(W, 1)[:, None]
            d = avg - ref; d[pin] = 0; ref += step * d
    dev = np.linalg.norm(co - ref, axis=1); thr = .006
    w = np.clip((dev - thr) / thr, 0, 1)[:, None]; co = co * (1 - w) + ref * w
    set_verts(me, co)
    # Faces that came from the old frame or were pulled flat get their texels repainted as plain cloth.
    rp = np.zeros(len(me.polygons), np.int32); me.attributes['repaint'].data.foreach_get('value', rp)
    pv = np.zeros(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', pv)
    ls = np.zeros(len(me.polygons), np.int32); me.polygons.foreach_get('loop_start', ls)
    moved = np.maximum.reduceat((dev > 2 * thr)[pv].astype(np.int32), ls)
    me.attributes['repaint'].data.foreach_set('value', np.maximum(rp, moved).astype(np.int32))
    FILLER = None; REPAINT = len(CFG)
    log('cloth stubs flattened', int((dev > thr).sum()), 'of', n, 'max dev %.3f' % dev.max())

# ---------- texture maps in surface space ----------
mat0 = O[next(iter(O))].data.materials[0]
def find_images(m):
    r = {}
    for nd in m.node_tree.nodes:
        if nd.type != 'TEX_IMAGE' or not nd.image: continue
        to = [l.to_socket for o in nd.outputs for l in o.links]
        if any(s.name == 'Base Color' for s in to): r['base'] = nd.image
        elif any(s.node.type == 'NORMAL_MAP' for s in to): r['normal'] = nd.image
        else: r['mr'] = nd.image
    return r
IM = find_images(mat0); log('images', {k: (v.name, tuple(v.size)) for k, v in IM.items()})
W_, H_ = IM['base'].size
def img(im):
    assert tuple(im.size) == (W_, H_)
    return np.array(im.pixels[:], np.float32).reshape(H_, W_, 4)

names = list(CFG)
raster_parts = [(i, O[n]) for i, n in enumerate(names)]
REPAINT = len(names) if kind == 'umbrella' else None   # id for texels repainted as plain cloth
PID = np.full((H_, W_), -1, np.int16); IID = np.full((H_, W_), -1, np.int32); POS = np.zeros((H_, W_, 3), np.float32)
island_base = 0
for pid, o in raster_parts:
    me = o.data; co = verts(me); t, l = tris(me); uv = uvs(me)
    lv = np.zeros(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', lv)
    # UV islands: loops sharing a vertex and the same UV are one node; label propagation over triangles.
    q = np.round(uv * 1e5).astype(np.int64)
    _, node = np.unique(np.stack([lv, q[:, 0], q[:, 1]], 1), axis=0, return_inverse=True); node = node.ravel()
    tn = node[l]; lab = np.arange(node.max() + 1)
    for _ in range(5000):
        m = lab[tn].min(1); old = lab.copy()
        for k in range(3): np.minimum.at(lab, tn[:, k], m)
        while True:
            nl = lab[lab]
            if np.array_equal(nl, lab): break
            lab = nl
        if np.array_equal(old, lab): break
    tri_isl = np.unique(lab[tn[:, 0]], return_inverse=True)[1].ravel() + island_base
    island_base = tri_isl.max() + 1
    P = uv[l] * [W_, H_]                        # (T,3,2) pixel coords
    tpid = np.full(len(t), pid, np.int16)
    if REPAINT is not None and 'repaint' in me.attributes:
        rp = np.zeros(len(me.polygons), np.int32); me.attributes['repaint'].data.foreach_get('value', rp)
        tp = np.zeros(len(t), np.int32); me.loop_triangles.foreach_get('polygon_index', tp); tpid[rp[tp] > 0] = REPAINT
    X = co[t]                                   # (T,3,3)
    ln = np.max(np.linalg.norm(P - np.roll(P, 1, 1), axis=2), 1)
    steps = np.clip(np.ceil(ln * 1.5).astype(int) + 1, 2, 64)
    for s in np.unique(steps):
        sel = np.where(steps == s)[0]
        ii, jj = np.meshgrid(np.arange(s + 1), np.arange(s + 1)); m = ii + jj <= s
        bw = np.stack([ii[m], jj[m], s - ii[m] - jj[m]], 1).astype(np.float32) / s   # (K,3)
        for c0 in range(0, len(sel), 20000):
            ss = sel[c0:c0 + 20000]
            pp = np.einsum('kc,tcd->tkd', bw, P[ss]); xx = np.einsum('kc,tcd->tkd', bw, X[ss])
            px = np.clip(pp[..., 0].astype(int), 0, W_ - 1); py = np.clip(pp[..., 1].astype(int), 0, H_ - 1)
            PID[py, px] = np.broadcast_to(tpid[ss][:, None], px.shape); IID[py, px] = np.broadcast_to(tri_isl[ss][:, None], px.shape); POS[py, px] = xx
    log('raster', o.name, len(t), 'tris', island_base, 'islands so far')
covered = PID >= 0
# Grow labels 2 px into the gutter so island borders are processed too (bilinear filtering reads them).
for _ in range(2):
    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
        sp = np.roll(PID, (dy, dx), (0, 1)); si = np.roll(IID, (dy, dx), (0, 1)); sx = np.roll(POS, (dy, dx), (0, 1))
        g = (PID < 0) & (sp >= 0); PID[g] = sp[g]; IID[g] = si[g]; POS[g] = sx[g]
log('covered %.1f%% after grow %.1f%%' % (covered.mean() * 100, (PID >= 0).mean() * 100))

base, mr, nrm = img(IM['base']), img(IM['mr']), img(IM['normal'])
base0 = base.copy()

def masked_median(a, mask, r=2):
    """Per-channel median over the (2r+1)^2 window, using only texels of the same UV island."""
    out = a.copy(); idx = np.where(mask)
    for c in range(a.shape[2]):
        stack = np.full((idx[0].size, (2 * r + 1) ** 2), np.inf, np.float32); k = 0
        for dy in range(-r, r + 1):
            for dx in range(-r, r + 1):
                yy = np.clip(idx[0] + dy, 0, H_ - 1); xx = np.clip(idx[1] + dx, 0, W_ - 1)
                same = IID[yy, xx] == IID[idx]
                stack[:, k] = np.where(same, a[yy, xx, c], np.inf); k += 1
        nvalid = np.isfinite(stack).sum(1); stack.sort(1)
        out[idx[0], idx[1], c] = stack[np.arange(len(stack)), (nvalid - 1) // 2]
    return out

# med: True = 5x5 window, a number = that radius (3 = 7x7 for the big painted shell).
for rad in (2, 3):
    medmask = np.zeros((H_, W_), bool)
    for i, n in enumerate(names):
        if CFG[n]['med'] and (2 if CFG[n]['med'] is True else CFG[n]['med']) == rad: medmask |= PID == i
    if REPAINT is not None and rad == 2: medmask |= PID == REPAINT
    if not medmask.any(): continue
    base[..., :3] = masked_median(base[..., :3], medmask, rad); mr[..., :3] = masked_median(mr[..., :3], medmask, rad); nrm[..., :3] = masked_median(nrm[..., :3], medmask, rad)
log('median done')
metal = mr[..., 2] > .5

def lowfreq(P, C, h=.05):
    """Smooth colour field over the surface: trilinear splat into a coarse 3D grid, blur, normalise."""
    o = P.min(0) - 2 * h; dims = np.ceil((P.max(0) - o) / h).astype(int) + 3
    g = (P - o) / h; i0 = np.floor(g).astype(int); fr = g - i0
    sumC = np.zeros((np.prod(dims), C.shape[1])); sumW = np.zeros(np.prod(dims))
    flat = lambda i: (i[:, 0] * dims[1] + i[:, 1]) * dims[2] + i[:, 2]
    corners = [(x, y, z) for x in (0, 1) for y in (0, 1) for z in (0, 1)]
    for cx, cy, cz in corners:
        w = np.where(cx, fr[:, 0], 1 - fr[:, 0]) * np.where(cy, fr[:, 1], 1 - fr[:, 1]) * np.where(cz, fr[:, 2], 1 - fr[:, 2])
        fi = flat(i0 + [cx, cy, cz]); sumW += np.bincount(fi, w, len(sumW))
        for k in range(C.shape[1]): sumC[:, k] += np.bincount(fi, w * C[:, k], len(sumW))
    sumC = sumC.reshape(*dims, -1); sumW = sumW.reshape(*dims)
    for ax_ in range(3):
        for arr in (sumC, sumW):
            arr[...] = (np.roll(arr, 1, ax_) + 2 * arr + np.roll(arr, -1, ax_)) / 4
    # Sparse cells lean on the part's mean colour instead of going black.
    w0 = .05 * np.median(sumW[sumW > 0]); field = (sumC + C.mean(0) * w0) / (sumW + w0)[..., None]
    def at(Q):
        g = (Q - o) / h; i0 = np.clip(np.floor(g).astype(int), 0, dims - 2); fr = np.clip(g - i0, 0, 1); r = 0
        for cx, cy, cz in corners:
            w = np.where(cx, fr[:, 0], 1 - fr[:, 0]) * np.where(cy, fr[:, 1], 1 - fr[:, 1]) * np.where(cz, fr[:, 2], 1 - fr[:, 2])
            ii = i0 + [cx, cy, cz]; r = r + w[:, None] * field[ii[:, 0], ii[:, 1], ii[:, 2]]
        return r
    return at

stats = {}
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
luma = lambda c: (lin(c) * [.299, .587, .114]).sum(-1)
for i, n in enumerate(names):
    cfg = CFG[n]; sel = PID == i; nm = sel & ~metal
    if cfg['even'] > 0 and nm.sum() > 100:
        P = POS[nm]; C = base[nm][:, :3]; at = lowfreq(P, C); M = C.mean(0)
        base[nm, :3] = np.clip(C + cfg['even'] * (M - at(P)), 0, 1)
        if REPAINT is not None and n == 'canopy':
            fs = PID == REPAINT
            base[fs, :3] = np.clip(at(POS[fs]) * (1 - cfg['even']) + cfg['even'] * M, 0, 1)
    if cfg['flat'] > 0:
        nn = nrm[sel][:, :3] * 2 - 1; nn = nn * (1 - cfg['flat']) + np.array([0, 0, 1]) * cfg['flat']
        nrm[sel, :3] = (nn / np.linalg.norm(nn, axis=1, keepdims=True) + 1) / 2
    if cfg['rough'] is not None:
        rv = float(mr[nm][:, 1].mean()) if cfg['rough'] == 'mean' else cfg['rough']
        mr[nm, 1] = rv; mr[nm, 2] = 0
    stats[n] = dict(luma_before=float(luma(base0[sel][:, :3]).mean()), luma_after=float(luma(base[sel][:, :3]).mean()),
                    rough=float(mr[sel][:, 1].mean()), metal=float(mr[sel][:, 2].mean()))
# Keep each part's mean linear brightness, which the viewer's recolour gain (lumaGain) was tuned against.
srgb = lambda l: np.where(l <= .0031308, l * 12.92, 1.055 * np.power(np.maximum(l, 0), 1 / 2.4) - .055)
for i, n in enumerate(names):
    sel = PID == i
    if not (CFG[n]['even'] or CFG[n]['med']) or not sel.any(): continue
    r = stats[n]['luma_before'] / max(luma(base[sel][:, :3]).mean(), 1e-6)
    base[sel, :3] = np.clip(srgb(lin(base[sel][:, :3]) * r), 0, 1)
    stats[n]['luma_after'] = float(luma(base[sel][:, :3]).mean())
log('luma kept', json.dumps({n: round(v['luma_after'] / v['luma_before'], 4) for n, v in stats.items()}))
if REPAINT is not None:
    fs = PID == REPAINT; nrm[fs, :3] = [.5, .5, 1]; mr[fs, 1] = CFG['canopy']['rough']; mr[fs, 2] = 0
log('stats', json.dumps(stats))

PATCH_UV = None
if kind == 'umbrella':
    # A flat silver swatch in empty atlas space for the rebuilt frame (all new frame vertices point at its centre).
    occ = (PID >= 0).astype(np.int32); S = 40
    ii = np.pad(occ.cumsum(0).cumsum(1), ((1, 0), (1, 0)))
    box = ii[S:, S:] - ii[:-S, S:] - ii[S:, :-S] + ii[:-S, :-S]
    ys, xs = np.where(box == 0)
    assert len(ys), 'no empty 40px block for the frame swatch'
    j = np.argmin((ys - H_ / 2) ** 2 + (xs - W_ / 2) ** 2); y0, x0 = ys[j], xs[j]
    silver = np.median(base0[(PID == names.index('frame'))][:, :3], 0)
    silver = np.clip(silver * .9 + .1 * np.array([.85, .87, .9]), 0, 1)
    base[y0:y0 + S, x0:x0 + S, :3] = silver; nrm[y0:y0 + S, x0:x0 + S, :3] = [.5, .5, 1]
    mr[y0:y0 + S, x0:x0 + S, :3] = [1, .3, 1]
    PATCH_UV = ((x0 + S / 2) / W_, (y0 + S / 2) / H_)
    log('frame swatch at', x0, y0, 'silver', silver.round(3).tolist())

def save(arr, name):
    im = bpy.data.images.new(name, W_, H_, alpha=False); im.pixels.foreach_set(arr.astype(np.float32).ravel())
    p = os.path.join(work, f'{kind}-{name}.png'); im.filepath_raw = p; im.file_format = 'PNG'; im.save()
    im2 = bpy.data.images.load(p); im2.name = name; return im2
newim = {'base': save(base, 'base'), 'mr': save(mr, 'mr'), 'normal': save(nrm, 'normal')}
newim['mr'].colorspace_settings.name = 'Non-Color'; newim['normal'].colorspace_settings.name = 'Non-Color'
for m in bpy.data.materials:
    if not m.node_tree: continue
    old = find_images(m)
    for nd in m.node_tree.nodes:
        if nd.type == 'TEX_IMAGE':
            for k, im in old.items():
                if nd.image == im: nd.image = newim[k]
log('textures saved')

# ---------- geometry ----------
for n in names:
    smooth(O[n], CFG[n]['iters']); log('smoothed', n)

def tube(bm, pts, r, sides, uv, cap0=False, cap1=False):
    """Tube along a polyline with parallel-transport rings. All UVs point at the swatch."""
    pts = [mathutils.Vector(p) for p in pts]; rings = []
    tang = [(pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized() for i in range(len(pts))]
    ref = mathutils.Vector((0, 0, 1)) if abs(tang[0].z) < .9 else mathutils.Vector((1, 0, 0))
    nrm_ = tang[0].cross(ref).normalized()
    for i, p in enumerate(pts):
        if i: nrm_ = (nrm_ - tang[i] * nrm_.dot(tang[i])).normalized()
        bi = tang[i].cross(nrm_)
        rings.append([bm.verts.new(p + (nrm_ * math.cos(2 * math.pi * k / sides) + bi * math.sin(2 * math.pi * k / sides)) * r) for k in range(sides)])
    faces = [bm.faces.new((a[k], a[(k + 1) % sides], b[(k + 1) % sides], b[k])) for a, b in zip(rings, rings[1:]) for k in range(sides)]
    for cap, ring, flip in ((cap0, rings[0], True), (cap1, rings[-1], False)):
        if cap:
            f = bm.faces.new(ring[::-1] if flip else ring); faces.append(f)
            for e in f.edges: e.smooth = False
    return faces
def sphere(bm, c, r):
    g = bmesh.ops.create_uvsphere(bm, u_segments=14, v_segments=8, radius=r, matrix=mathutils.Matrix.Translation(c))
    return list({f for v in g['verts'] for f in v.link_faces})

if kind == 'umbrella':
    fr = O['frame']; can = O['canopy']
    dg = bpy.context.evaluated_depsgraph_get(); bvh = BVHTree.FromObject(can, dg)
    def under(x, y):
        hit = bvh.ray_cast(mathutils.Vector((x, y, .3)), mathutils.Vector((0, 0, 1)))
        if hit[0] is None: return None
        nn = hit[1] if hit[1].z < 0 else -hit[1]
        return hit[0], nn
    apex = under(ax[0] + .05, ax[1]); apex_z = apex[0].z
    top_z = float(f[:, 2].max())
    outer = next(h_[0].z for rr_ in (.035, .05, .07, .09) for h_ in [bvh.ray_cast(mathutils.Vector((ax[0] + rr_, ax[1], top_z + .1)), mathutils.Vector((0, 0, -1)))] if h_[0] is not None)
    log('apex inner', round(apex_z, 4), 'outer', round(outer, 4), 'top', round(top_z, 4))
    bm = bmesh.new(); bm.from_mesh(fr.data); new = []
    A = lambda z: mathutils.Vector((ax[0], ax[1], z))
    R_SHAFT, R_RIB, R_STR = .026, .0085, .0068
    new += tube(bm, [A(htop + .02), A(apex_z + .01)], R_SHAFT, 16, PATCH_UV)
    new += tube(bm, [A(outer - .03), A(top_z - .03)], .03, 16, PATCH_UV)
    new += sphere(bm, A(top_z - .03), .03)
    new += tube(bm, [A(outer - .012), A(outer + .022)], .045, 20, PATCH_UV, True, True)          # ferrule on top of the cloth
    new += tube(bm, [A(apex_z - .065), A(apex_z + .005)], .05, 20, PATCH_UV, True, True)         # top notch
    z_run = 1.20 if apex_z > 1.3 else apex_z - .2
    new += tube(bm, [A(z_run - .045), A(z_run + .045)], .042, 20, PATCH_UV, True, True)          # runner
    for bc, br in beads:
        d = mathutils.Vector((bc.x - ax[0], bc.y - ax[1], 0)); R = d.length; d.normalize()
        pts = []
        for t in np.linspace(0, 1, 28):
            r = .045 + t * (R - .045 - br * .8)
            hu = under(ax[0] + d.x * r, ax[1] + d.y * r)
            if hu: pts.append(hu[0] + hu[1] * (R_RIB * .7))
        P = np.array([tuple(p) for p in pts])
        for _ in range(3): P[1:-1] = (P[:-2] + 2 * P[1:-1] + P[2:]) / 4          # straighten the cloth noise
        pts = [mathutils.Vector(p) for p in P] + [bc]
        new += tube(bm, pts, R_RIB, 10, PATCH_UV)
        new += sphere(bm, bc, br)
        rr = np.hypot(P[:, 0] - ax[0], P[:, 1] - ax[1]); j = int(np.argmin(np.abs(rr - .42 * R)))
        new += tube(bm, [A(z_run) + d * .03, mathutils.Vector(P[j]) - mathutils.Vector((0, 0, R_RIB * .6))], R_STR, 8, PATCH_UV)
    bm.faces.ensure_lookup_table(); uvl = bm.loops.layers.uv.active
    for fc in new:
        fc.smooth = True
        for lp in fc.loops: lp[uvl].uv = PATCH_UV
    bm.to_mesh(fr.data); bm.free(); fr.data.update()
    log('frame rebuilt', len(fr.data.polygons), 'faces')

for n in names:
    o = O[n]; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    if o.data.has_custom_normals: bpy.ops.mesh.customdata_custom_splitnormals_clear()
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(50), keep_sharp_edges=True)
    wn = o.modifiers.new('wn', 'WEIGHTED_NORMAL'); wn.keep_sharp = True; wn.weight = 50

for n in names:
    o = O[n]; o.data.name = n; o.name = n
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_yup=True, export_apply=True)
json.dump(stats, open(os.path.join(work, f'{kind}-stats.json'), 'w'), indent=1)
log('EXPORTED', out)
