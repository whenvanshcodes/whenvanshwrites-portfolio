# Blender background build: original GALI clothing/rig on the CC0 MakeHuman hm08 base.
# Usage: blender -b -t 2 --python scripts/build-gali-resident.py -- /path/to/base.obj
import bpy, math, sys
from mathutils import Vector
from collections import defaultdict
src = sys.argv[sys.argv.index('--')+1]
verts=[]; faces=defaultdict(list); groups=defaultdict(set); group=''
for l in open(src):
    if l.startswith('v '): verts.append(tuple(map(float,l.split()[1:4])))
    elif l.startswith('g '): group=l.split()[1]
    elif l.startswith('f '):
        f=tuple(int(part.split('/')[0])-1 for part in l.split()[1:]);faces[group].append(f);groups[group].update(f)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
scale=.109; ground=-8.22
def convert(p):return Vector((p[0]*scale,p[2]*scale,(p[1]-ground)*scale))
def joint(name):
    a=[Vector(verts[i]) for i in groups['joint-'+name]]
    return sum(a,Vector())/len(a)
# Full clothing proxy is used instead of exposed body geometry under the clothes.
# Keep only the visible head/neck and hands of the CC0 body.
headhands=[]
for f in faces['body']:
    q=sum((Vector(verts[i]) for i in f),Vector())/len(f)
    if q.y>5.93 and abs(q.x)<1.28 or abs(q.x)>4.12 and q.y>1.0:headhands.append(f)
allfaces=faces['helper-tights']+headhands
used=sorted(set(i for f in allfaces for i in f)); remap={i:j for j,i in enumerate(used)}
mesh=bpy.data.meshes.new('ResidentSkin');mesh.from_pydata([convert(verts[i]) for i in used],[],[tuple(remap[i] for i in f) for f in allfaces]);mesh.update()
obj=bpy.data.objects.new('Indori resident',mesh);bpy.context.collection.objects.link(obj)
bpy.context.view_layer.objects.active=obj;obj.select_set(True)
# Keep the face and cloth silhouette crisp; reduce proxy topology before skinning.
d=obj.modifiers.new('Efficient web topology','DECIMATE');d.ratio=.68;bpy.ops.object.modifier_apply(modifier=d.name)
mesh=obj.data
mats=['GaliFabric','GaliDenim','GaliFace','GaliSkin','GaliHair','GaliShoes']
for name,col in zip(mats,[(.38,.15,.15,1),(.05,.065,.09,1),(.55,.31,.19,1),(.55,.31,.19,1),(.028,.022,.019,1),(.16,.14,.12,1)]):
    m=bpy.data.materials.new(name);m.diffuse_color=col;obj.data.materials.append(m)
uv=mesh.uv_layers.new(name='MaterialUV')
def source(p):return Vector((p.x/scale,p.z/scale+ground,p.y/scale))
def clamp(a,lo=.02,hi=.98):return max(lo,min(hi,a))
for poly in mesh.polygons:
    poly.use_smooth=True
    q=source(poly.center); x,y,z=q; a=abs(x)
    head=y>5.91 and a<1.30
    hand=a>4.22 and y>1.
    if head:
        # Dark scalp follows head contour; use the photograph only on the forward face.
        mat=4 if y>7.94 or (z<.09 and y>7.03) or (a>.65 and y>7.48) else 2 if z>.32 and y>6.38 else 3
    elif hand:mat=3
    elif y<-7.18:mat=5
    elif y<.46 and a<3.15:mat=1
    else:mat=0
    poly.material_index=mat
    for li in poly.loop_indices:
        vx,vy,vz=source(mesh.vertices[mesh.loops[li].vertex_index].co)
        if mat==2: u=clamp(.5+vx*.345);v=clamp(.54+(vy-7.43)*.335)
        elif mat==0:
            front=z>.18 and abs(x)<1.68
            u=clamp(.5+vx*.28) if front else clamp(.11+(.5+.5*math.sin(vx*1.3+vz*.7))*.22)
            v=.445+.54*clamp((vy-.46)/5.57)
        elif mat==1:
            u=clamp(.5+vx*.13);v=.02+.36*clamp((vy+7.18)/7.64)
        else:u=v=.5
        uv.data[li].uv=(u,v)
# Skeleton in model space. All bone axes are parallel, making real-time procedural
# knee/elbow movements predictable. Weights overlap around the joint positions.
arm=bpy.data.armatures.new('GALI Resident Skeleton'); rig=bpy.data.objects.new('GaliRig',arm);bpy.context.collection.objects.link(rig)
bpy.ops.object.select_all(action='DESELECT');rig.select_set(True);bpy.context.view_layer.objects.active=rig;bpy.ops.object.mode_set(mode='EDIT')
centers={'root':joint('pelvis'),'chest':joint('spine-2'),'head':joint('neck')}
parents={'chest':'root','head':'chest'}
for sign,side in [(1,'l'),(-1,'r')]:
    for label,j in [('upperArm','shoulder'),('forearm','elbow'),('hand','hand'),('thigh','upper-leg'),('shin','knee'),('foot','ankle')]:
        centers[label+'_'+side]=joint(side+'-'+j)
    parents.update({'upperArm_'+side:'chest','forearm_'+side:'upperArm_'+side,'hand_'+side:'forearm_'+side,'thigh_'+side:'root','shin_'+side:'thigh_'+side,'foot_'+side:'shin_'+side})
for name,p in centers.items():
    b=arm.edit_bones.new(name);b.head=convert(p);b.tail=b.head+Vector((0,0,.12))
    if name in parents:b.parent=arm.edit_bones[parents[name]]
bpy.ops.object.mode_set(mode='OBJECT')
gs={name:obj.vertex_groups.new(name=name) for name in centers}
def blend(a,b,t):return [(a,1-t),(b,t)]
def smooth(x):return x*x*(3-2*x)
def s(t):return smooth(max(0,min(1,t)))
for v in mesh.vertices:
    p=source(v.co);x,y,z=p;a=abs(x);side='l' if x>=0 else 'r'
    if y>5.87 and a<1.4: weights=blend('chest','head',s((y-5.72)/.64))
    elif a>1.65 and y>1.1:
        # Assign progression along A-pose arm with overlapping shoulder/elbow/wrist.
        if a<2.20:weights=blend('chest','upperArm_'+side,s((a-1.58)/.65))
        elif a<3.52:weights=blend('upperArm_'+side,'forearm_'+side,s((a-2.80)/.80))
        else:weights=blend('forearm_'+side,'hand_'+side,s((a-3.96)/.62))
    elif y<.7:
        if y>-.52:weights=blend('root','thigh_'+side,s((.70-y)/1.22))
        elif y>-4.4:weights=blend('thigh_'+side,'shin_'+side,s((-y-3.05)/1.35))
        else:weights=blend('shin_'+side,'foot_'+side,s((-y-6.88)/.95))
    else:weights=blend('root','chest',s((y-.7)/2.7))
    for n,w in weights:
        if w>.0001:gs[n].add([v.index],w,'REPLACE')
mod=obj.modifiers.new('Resident armature','ARMATURE');mod.object=rig;obj.parent=rig
bpy.ops.object.select_all(action='DESELECT');rig.select_set(True);obj.select_set(True);bpy.context.view_layer.objects.active=rig
bpy.ops.export_scene.gltf(filepath='public/gali-assets/indore-resident.glb',export_format='GLB',use_selection=True,export_animations=False,export_materials='EXPORT')
print('GALI resident:',len(mesh.vertices),'vertices',len(mesh.polygons),'faces',len(centers),'bones')
