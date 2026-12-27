"""Kardua 3D: bygger GLB-modellerna till apps/webb/public/3d.

    python glb.py omvag kvarter ...      # skor
    python glb.py fot                    # fot.glb, fot-kanga.glb, fot-ballerina.glb

Steg: bygg skon -> gallra ovandelen men behåll de täta normalerna -> baka skuggor till hörnfärg
-> rå-GLB -> packa.mjs (material, texturer, meshopt).
"""
import json
import os
import subprocess
import sys
import tempfile
import time
import numpy as np
import bpy
from scipy.spatial import cKDTree

import sko
import textur
from form import norm, steg, lin

HAR = os.path.dirname(os.path.abspath(__file__))
MAL = os.path.join(HAR, '..', 'apps', 'webb', 'public', '3d')


def tom():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine, s.cycles.device = 'CYCLES', 'CPU'
    s.render.threads_mode, s.render.threads = 'FIXED', 3
    return s


def valj(ob):
    for o in bpy.context.scene.objects:
        o.select_set(o == ob)
    bpy.context.view_layer.objects.active = ob


def utbred(o, nu=200, nw=25):
    """Rullar ut ovandelen platt som ett tillskuret läderstycke (öppnad i hälen). UV i mm.

    Startläge ur avstånd längs ytan (Isomap), sedan fjädrar tills kanterna har rätt längd.
    """
    from scipy.interpolate import RectBivariateSpline
    from scipy.optimize import minimize
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import shortest_path
    u, w = np.linspace(0, 1, nu + 1), np.linspace(0, 1, nw)
    U, W = np.meshgrid(u, w, indexing='ij')
    P = o.y.P(U, W)
    P[-1] = P[0]

    def kanter(ii, jj):
        nr = lambda i, j: (i * nw + j).ravel()
        I, J = np.meshgrid(ii, jj, indexing='ij')
        ut = []
        di, dj = ii[1] - ii[0], jj[1] - jj[0]
        for a, b in ((di, 0), (0, dj), (di, dj), (di, -dj)):
            m = (I + a <= nu) & (J + b < nw) & (J + b >= 0)
            ut.append(np.c_[nr(I[m], J[m]), nr(I[m] + a, J[m] + b)])
        return np.concatenate(ut)
    V = P.reshape(-1, 3)
    # grovt startläge; kolumn 0 och nu är olika punkter, så skarven i hälen förblir öppen
    ii, jj = np.arange(0, nu + 1, 5), np.arange(0, nw, 4)
    E = kanter(ii, jj)
    alla = (ii[:, None] * nw + jj[None]).ravel()
    om = np.full(len(V), -1)
    om[alla] = np.arange(len(alla))
    D = shortest_path(coo_matrix((np.linalg.norm(V[E[:, 0]] - V[E[:, 1]], axis=1), (om[E[:, 0]], om[E[:, 1]])), shape=(len(alla),) * 2), directed=False)
    C = np.eye(len(D)) - 1 / len(D)
    l, X = np.linalg.eigh(-.5 * C @ D ** 2 @ C)
    q0 = (X[:, -2:] * np.sqrt(np.maximum(l[-2:], 0))).reshape(len(ii), len(jj), 2)
    q = np.stack([RectBivariateSpline(u[ii], w[jj], q0[..., k], kx=3, ky=3)(u, w) for k in (0, 1)], -1).reshape(-1, 2)
    E = kanter(np.arange(nu + 1), np.arange(nw))
    L = np.linalg.norm(V[E[:, 0]] - V[E[:, 1]], axis=1) + 1e-6

    # rutornas trianglar får inte vikas: straff när arean blir för liten
    i, j = np.meshgrid(np.arange(nu), np.arange(nw - 1), indexing='ij')
    h = (i * nw + j).ravel()
    T = np.concatenate([np.c_[h, h + nw, h + nw + 1], np.c_[h, h + nw + 1, h + 1], np.c_[h, h + nw, h + 1], np.c_[h + nw, h + nw + 1, h + 1]])
    A0 = np.linalg.norm(np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]), axis=1) + 1e-6
    a_, b_ = q[T[:, 1]] - q[T[:, 0]], q[T[:, 2]] - q[T[:, 0]]
    if np.median(a_[:, 0] * b_[:, 1] - a_[:, 1] * b_[:, 0]) < 0:
        q[:, 0] *= -1
    vikt = [0.]

    def f(x):
        x = x.reshape(-1, 2)
        d = x[E[:, 0]] - x[E[:, 1]]
        n = np.sqrt((d ** 2).sum(1) + 1e-9)
        t = (n - L) / L
        g = (2 * t / L / n)[:, None] * d
        G = np.stack([np.bincount(E[:, 0], g[:, k], len(x)) - np.bincount(E[:, 1], g[:, k], len(x)) for k in (0, 1)], -1)
        a, b = x[T[:, 1]] - x[T[:, 0]], x[T[:, 2]] - x[T[:, 0]]
        r = np.minimum((a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0]) / A0 - .5, 0)
        c = 2 * vikt[0] * r / A0
        ga, gb = np.c_[c * b[:, 1], -c * b[:, 0]], np.c_[-c * a[:, 1], c * a[:, 0]]
        for k in (0, 1):
            G[:, k] += np.bincount(T[:, 1], ga[:, k], len(x)) + np.bincount(T[:, 2], gb[:, k], len(x)) - np.bincount(T[:, 0], ga[:, k] + gb[:, k], len(x))
        return (t ** 2).sum() + vikt[0] * (r ** 2).sum(), G.ravel()
    q = q.ravel()
    for vikt[0] in (.3, 3., 10.):
        q = minimize(f, q, jac=True, method='L-BFGS-B', options=dict(maxiter=900, maxfun=1200)).x
    q = q.reshape(nu + 1, nw, 2)
    kors = lambda a, b: a[..., 0] * b[..., 1] - a[..., 1] * b[..., 0]
    yta = kors(np.diff(q, axis=0)[:, :-1], np.diff(q, axis=1)[:-1])
    la = np.linalg.norm(np.diff(q, axis=0), axis=-1) / np.linalg.norm(np.diff(P, axis=0), axis=-1)
    lb = np.linalg.norm(np.diff(q, axis=1), axis=-1) / np.linalg.norm(np.diff(P, axis=1), axis=-1)
    print('  utbredning, skala runt/upp (5, 50, 95 %):', np.percentile(la, [5, 50, 95]).round(2), np.percentile(lb, [5, 50, 95]).round(2),
          'vikta rutor:', int((np.sign(yta) != np.sign(np.median(yta))).sum()))
    return [RectBivariateSpline(u, w, q[..., j], kx=1, ky=1) for j in (0, 1)]


def hornnormaler(me):
    n = np.empty(len(me.vertices) * 3, np.float32)
    me.vertex_normals.foreach_get('vector', n)
    return n.reshape(-1, 3)


def punkter(me):
    v = np.empty(len(me.vertices) * 3, np.float32)
    me.vertices.foreach_get('co', v)
    return v.reshape(-1, 3)


def ovandel_glb(o, gammal, trianglar):
    """Tät ovandel -> gallrad med bevarade normaler. Stygnen blir ett eget nät."""
    A, S, nk, nw, nr = o.rutnat_ovandel
    nu, nv = A.shape[:2]
    V = A.reshape(-1, 3).copy()
    V[:, 2] += sko.lyft(V[:, 0], o.typ)
    F = sko.rutnat(nu, nv)
    ob = sko.nat('tat', V, F, attr=S)
    # UV: utbredd ovandel, förlängd runt skaftkanten
    sp = utbred(o)
    u = np.arange(nu + 1) / nu
    w = np.r_[np.zeros(nk), np.linspace(0, 1, nw), np.ones(nr)]
    U, W = np.meshgrid(u, w, indexing='ij')
    uv = np.stack([s.ev(U, W) for s in sp], -1)
    rikt = norm(np.stack([s.ev(u, np.ones(nu + 1)) - s.ev(u, np.full(nu + 1, .96)) for s in sp], -1))
    A1 = np.concatenate([A, A[:1]])
    kant = np.cumsum(np.linalg.norm(np.diff(A1[:, nk + nw - 1:], axis=1), axis=2), 1)
    uv[:, nk + nw:] += rikt[:, None] * kant[..., None]
    J = np.arange(nv - 1)
    I, J = np.meshgrid(np.arange(nu), J, indexing='ij')
    hj = np.stack([uv[I, J], uv[I + 1, J], uv[I + 1, J + 1], uv[I, J + 1]], 2).reshape(-1, 2)
    l = ob.data.uv_layers.new(name='UVMap')
    l.data.foreach_set('uv', hj.astype(np.float32).ravel())
    hn, hv = hornnormaler(ob.data), punkter(ob.data)
    m = ob.modifiers.new('g', 'DECIMATE')
    m.ratio = trianglar / (len(F) * 2)
    m.use_collapse_triangulate = True
    valj(ob)
    bpy.ops.object.modifier_apply(modifier='g')
    i = cKDTree(hv).query(punkter(ob.data))[1]
    stygn = gammal
    stygn.name = 'ovandel__stygn'
    behall(stygn, 1)
    ob.name = 'ovandel'
    return ob, stygn, hn[i], S.ravel()[i]


def behall(ob, mat):
    """Tar bort alla ytor som inte har material nr mat."""
    import bmesh
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index != mat], context='FACES')
    bm.to_mesh(ob.data)
    bm.free()


def baka_skugga(obs, avstand=.055, prov=48):
    s = bpy.context.scene
    if s.world is None:
        s.world = bpy.data.worlds.new('v')
    s.world.light_settings.distance = avstand
    s.cycles.samples = prov
    s.render.bake.target = 'VERTEX_COLORS'
    ut = {}
    for ob in obs:
        me = ob.data
        a = me.color_attributes.new('ao', 'FLOAT_COLOR', 'POINT')
        me.color_attributes.active_color = a
        if not me.materials:
            me.materials.append(bpy.data.materials.new('x'))
        valj(ob)
        bpy.ops.object.bake(type='AO')
        d = np.empty(len(me.vertices) * 4, np.float32)
        me.color_attributes['ao'].data.foreach_get('color', d)
        ut[ob.name] = d.reshape(-1, 4)[:, 0]
        me.color_attributes.remove(me.color_attributes['ao'])
    return ut


def skriv_farg(ob, rgb):
    me = ob.data
    a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    a.data.foreach_set('color', np.c_[rgb, np.ones(len(rgb))].astype(np.float32).ravel())
    me.color_attributes.active_color = a


def sulkarta(o, fil, w=4096, h=128):
    """Räffling, söm och gummiyta på sulans sida som normalkarta runt hela skon."""
    d = o.sulsida
    B, lb, s = d['B'], d['lb'], d['s']
    kol = np.linspace(0, d['omk'], w, endpoint=False)
    rad = np.linspace(0, 1, h)
    v = lb / lb[:, -1:]
    X = np.empty((h, len(s), 3))
    for i in range(len(s)):
        for j in range(3):
            X[:, i, j] = np.interp(rad, v[i], B[i, :, j])
    G = np.stack([np.stack([np.interp(kol, s, X[r, :, j]) for r in range(h)]) for j in range(3)], -1)
    zt = np.interp(kol, s, d['zt'])
    z = G[..., 2] - sko.sagtand(G[..., 0]) * (1 - G[..., 2] / 3.).clip(0, 1) if o.typ == 'sneaker' else G[..., 2]
    H = sko.sulrelief(kol[None], G[..., 0], z, zt[None] - z) if o.typ == 'sneaker' else 0 * z
    if o.typ == 'ballerina':                            # klacken är limmad i lager
        klack = 1 - steg(-73, -70.5, G[..., 0])
        for zz in (-3.6, -.9, 1.8):
            H = H - .22 * np.exp(-((z - zz) / .22) ** 2) * klack
    r = np.random.default_rng(2)
    import cv2
    f1, f2 = cv2.GaussianBlur(r.normal(size=H.shape), (0, 0), 1.1), cv2.GaussianBlur(r.normal(size=H.shape), (0, 0), 9)
    H = H + .006 * f1 / f1.std() + .012 * f2 / f2.std()
    py = np.interp(kol, s, lb[:, -1]).mean() / h
    n = textur.normal(H, d['omk'] / w, py)
    n[0], n[-1] = n[1], n[-2]
    textur.spara(os.path.basename(fil), n, 82, os.path.dirname(fil))


def materialspec(spec, mapp):
    """Vad packa.mjs ska lägga på varje material. ruta = texturens storlek i mm."""
    T = lambda n: os.path.join(HAR, 'texturer', n + '.webp')
    f = lambda h: [float(x) for x in lin(h)]
    ball = spec['typ'] == 'ballerina'
    ljus = np.array(f(spec['lader'])) @ [.2126, .7152, .0722]
    lader = dict(ton=T('lader_ton') if ljus < .4 else None, normal=T('lader_normal'), orm=T('lader_orm'), ruta=[164, 164],
                 normalskala=.55 if ljus < .02 else .72, grov=.92 if ball else 1.)       # på svart syns narven mest
    m = {
        'ovandel': dict(farg=f(spec['lader']), **lader),
        'plos': dict(farg=f(spec['lader']), **lader),
        'stygn': dict(farg=[x * .9 for x in f(spec['trad'])], grov=.6),
        'foder': dict(farg=f(spec['foder']), **{**lader, 'normalskala': .5, 'orm': None, 'grov': .78}, dubbel=True),
        'innersula': dict(farg=f(spec['innersula']), **{**lader, 'normalskala': .5, 'orm': None, 'grov': .74}),
        'sula': dict(farg=f(spec['sula']), normal=T('gummi_normal'), orm=T('gummi_orm'), ruta=[26, 26]),
        'sulsida': dict(farg=f(spec['sula']), normal=os.path.join(mapp, 'sulsida.webp'), ruta=[1, 1], hel=True, grov=.54),
        'sulstygn': dict(farg=f(spec.get('sultrad', spec['trad'])), grov=.62),
    }
    if 'rand' in spec:
        m['rand'] = dict(farg=f(spec['rand']), **{**lader, 'orm': None, 'grov': .55})
        m['snitt'] = dict(farg=f(spec['snitt']), grov=.85)
    if 'band' in spec:
        m['band'] = dict(farg=f(spec['band']), normal=T('rips_normal'), ruta=[8, 8], grov=.72, spekular=.5)
    if spec['snore']:
        m['snoren'] = dict(farg=[min(1, x * 1.12) for x in f(spec['snore'])], ton=T('snore_ton') if ljus < .4 else None, normal=T('snore_normal'), ruta=[1, 1], grov=.86, spekular=.35)
    if spec['metall']:
        m['hal'] = {'nickel': dict(farg=[.70, .69, .66], metall=1., grov=.24), 'massing': dict(farg=[.38, .275, .14], metall=1., grov=.40),
                    'svart': dict(farg=[.045, .045, .05], metall=.8, grov=.32), 'emalj': dict(farg=f(spec.get('emalj', '#ffffff')), grov=.26)}[spec['metall']]
    return m


def tonfarg(hexf, sk, ao, styrka=.85):
    c = np.array(lin(hexf))
    ljus = c @ [.2126, .7152, .0722]
    mork = .12 if ljus > .5 else .42
    fall = np.array([.62, .45, .36]) if .02 < ljus < .5 else np.ones(3)
    k = sk[:, None]
    return (1 - mork * k) * (1 - .45 * k * (1 - fall)) * (1 - styrka * (1 - ao))[:, None]


def exportera(spec, mapp, slutfil):
    raw = os.path.join(mapp, 'ra.glb')
    bpy.ops.export_scene.gltf(filepath=raw, export_format='GLB', export_yup=True, export_normals=True, export_texcoords=True, export_materials='EXPORT',
                              export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_animations=False, export_skins=False, export_morph=False, export_extras=False)
    with open(os.path.join(mapp, 'material.json'), 'w') as f:
        json.dump(spec, f)
    os.makedirs(MAL, exist_ok=True)
    r = subprocess.run(['node', os.path.join(HAR, 'packa.mjs'), raw, os.path.join(mapp, 'material.json'), slutfil], capture_output=True, text=True)
    print(r.stdout.strip(), r.stderr[-1500:], flush=True)
    r.check_returncode()


def bygg_skor(handles, mapp, trianglar=72000):
    """Bygger formen en gång och skriver en GLB per färgställning. Alla handles måste ha samma typ."""
    t = time.time()
    tom()
    assert len({sko.SKOR[h]['typ'] for h in handles}) == 1, 'olika skotyper i samma bygge'
    M = lambda *n: [bpy.data.materials.get(x) or bpy.data.materials.new(x) for x in n]
    mat = dict(ovandel=M('ovandel', 'stygn'), plos=M('plos', 'stygn'), foder=M('foder'), snoren=M('snoren'), hal=M('hal'), innersula=M('innersula'), yttersula=M('sula', 'sulstygn', 'sulsida', 'rand'))
    detalj = {x: M(x)[0] for x in ('ovandel', 'stygn', 'band', 'snitt')}
    ut, o = sko.bygg(handles[0], 'glb', mat)
    sulkarta(o, os.path.join(mapp, 'sulsida'))
    ov, st, hn, sk = ovandel_glb(o, ut['ovandel'], trianglar)
    ov.data.materials.append(mat['ovandel'][0])
    ut['ovandel'] = ov
    ut.update(sko.bygg_detaljer(o, detalj))
    ut['yttersula'].data.set_sharp_from_angle(angle=np.radians(38))
    alla = {**ut, 'st': st} if len(st.data.polygons) else dict(ut)
    if 'st' not in alla:
        bpy.data.objects.remove(st)
    # hälen i origo, marken i noll
    x0 = -o.m['noll'] / 1000
    lagst = [min(punkter(ob.data)[:, j].min() for ob in ut.values()) * 1000 for j in (0, 2)]
    assert abs(lagst[0] + o.m['noll']) < .3 and abs(lagst[1]) < .1, f'nollpunkten i sko.matt stämmer inte: {lagst}'
    for ob in alla.values():
        p = punkter(ob.data) - [x0, 0, 0]
        ob.data.vertices.foreach_set('co', p.astype(np.float32).ravel())
        ob.data.update()
    print(f'  byggd {time.time() - t:.0f} s', flush=True)
    malade = [k for k in ut if k != 'hal']
    ao = baka_skugga([ut[k] for k in malade])
    ov.data.normals_split_custom_set_from_vertices(hn)
    morkt = {}
    for k in malade:
        me = ut[k].data
        morkt[k] = np.empty(len(me.vertices), np.float32)
        if k == 'ovandel':
            morkt[k][:] = sk
        else:
            me.attributes['skugga'].data.foreach_get('value', morkt[k])
        if k == 'yttersula':
            morkt[k] *= .5
    for ob in alla.values():
        if 'skugga' in ob.data.attributes:
            ob.data.attributes.remove(ob.data.attributes['skugga'])
    for h in handles:
        spec = sko.SKOR[h]
        hexf = dict(ovandel=spec['lader'], plos=spec['lader'], foder=spec['foder'], snoren=spec['snore'], innersula=spec['innersula'], yttersula=spec['sula'])
        for k in malade:
            me = ut[k].data
            if 'Col' in me.color_attributes:
                me.color_attributes.remove(me.color_attributes['Col'])
            skriv_farg(ut[k], tonfarg(hexf[k.split('__')[0]], morkt[k], ao[ut[k].name]))
        exportera(materialspec(spec, mapp), mapp, os.path.join(MAL, h + '.glb'))
        print(f'{h} {os.path.getsize(os.path.join(MAL, h + ".glb")) / 1e6:.2f} MB, {time.time() - t:.0f} s', flush=True)


if __name__ == '__main__':
    if sys.argv[1:] == ['fot']:
        import fot
        fot.exportera()
    else:
        for typ in ('sneaker', 'kanga', 'ballerina'):
            grupp = [h for h in sys.argv[1:] if sko.SKOR[h]['typ'] == typ]
            if grupp:
                with tempfile.TemporaryDirectory(prefix='kardua-') as mapp:
                    bygg_skor(grupp, mapp)
