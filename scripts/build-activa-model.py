"""Original compact Activa-inspired commuter scooter. Run: blender -b -t 2 --python scripts/build-activa-model.py."""
import bpy, math, os
from mathutils import Vector
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
materials={}
def mat(name,color,metal=0,rough=.5):
    m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*color,1);p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
    materials[name]=m;return m
blue=mat('Slate blue metallic',(.056,.103,.16),.45,.27)
black=mat('Moulded black plastic',(.035,.038,.04),0,.67)
seat=mat('Black textured seat',(.055,.055,.057),0,.84)
rubber=mat('Tyre rubber',(.018,.021,.023),0,.86)
silver=mat('Brushed aluminium',(.48,.51,.54),.68,.31)
glass=mat('Headlight and mirror glass',(.61,.73,.81),.4,.18)
red=mat('Tail lamp',(.59,.022,.028),.12,.23)
amber=mat('Indicators',(.93,.34,.035),.1,.28)
white=mat('Registration plate',(.86,.87,.82),0,.55)
def finish(o,m):
    o.data.materials.append(m)
    for f in o.data.polygons:f.use_smooth=True
    return o
def ell(name,pos,scale,m,segments=16,rings=8):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments,ring_count=rings,location=pos)
    o=bpy.context.object;o.name=name;o.scale=scale;return finish(o,m)
def tube(name,a,b,r,m,n=12,r2=None):
    a,b=Vector(a),Vector(b);v=b-a
    bpy.ops.mesh.primitive_cone_add(vertices=n,radius1=r,radius2=r if r2 is None else r2,depth=v.length,location=(a+b)/2)
    o=bpy.context.object;o.name=name;o.rotation_euler=v.to_track_quat('Z','Y').to_euler();return finish(o,m)
def rounded(name,pos,dims,m,bevel=.025):
    bpy.ops.mesh.primitive_cube_add(size=1,location=pos);o=bpy.context.object;o.name=name;o.dimensions=dims
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    mod=o.modifiers.new('Rounded edges','BEVEL');mod.width=bevel;mod.segments=2
    bpy.ops.object.modifier_apply(modifier=mod.name);return finish(o,m)
def loft(name,rings,m,n=20):
    # cross sections along the direction of travel: y, width radius, centre height, height radius
    verts=[(a*math.cos(i*math.tau/n),y,z+b*math.sin(i*math.tau/n)) for y,a,z,b in rings for i in range(n)]
    faces=[]
    for j in range(len(rings)-1):
        for i in range(n):faces.append((j*n+i,(j+1)*n+i,(j+1)*n+(i+1)%n,j*n+(i+1)%n))
    faces.extend([tuple(range(n-1,-1,-1)),tuple((len(rings)-1)*n+i for i in range(n))])
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update()
    o=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(o);finish(o,m)
    # Shape curvature via smooth shading, not high-density geometry.
    return o
# 12-inch front / 10-inch rear wheels, broad round apron and short wheelbase.
for y,r in [(-.64,.244),(.64,.26)]:
    before=set(bpy.context.scene.objects)
    bpy.ops.mesh.primitive_torus_add(major_segments=24,minor_segments=9,location=(0,y,r),major_radius=r-.049,minor_radius=.049,rotation=(0,math.pi/2,0))
    finish(bpy.context.object,rubber);bpy.context.object.name='Commuter tyre'
    tube('Alloy wheel rim',(-.065,y,r),(.065,y,r),r-.077,silver,24)
    tube('Wheel hub',(-.08,y,r),(.08,y,r),.074,black,14)
    for a in range(5):
        theta=a*math.tau/5
        for x in [-.072,.072]:
            tube('Radial alloy spoke',(x,y,r),(x,y+math.cos(theta)*(r-.105),r+math.sin(theta)*(r-.105)),.015,black,6)
    for o in set(bpy.context.scene.objects)-before: o['wheel_group']='front' if y>0 else 'rear'
# Unibody rear bodywork and broad step-through floorboard.
loft('Rounded commuter rear cowl',[(-.93,.07,.57,.08),(-.86,.235,.59,.21),(-.68,.31,.62,.25),(-.40,.33,.63,.25),(-.15,.28,.61,.22),(.07,.19,.48,.10),(.16,.06,.42,.04)],blue)
loft('Under seat side fairing',[(-.89,.1,.48,.04),(-.80,.26,.49,.10),(-.43,.29,.46,.12),(-.13,.235,.43,.09),(.25,.22,.34,.07)],black)
rounded('Step-through rubber floorboard',(0,.13,.323),(.51,.7,.08),black,.04)
for x in [-.18,-.09,0,.09,.18]:rounded('Floorboard grip',(x,.13,.369),(.019,.56,.012),seat,.004)
loft('Curved padded dual seat',[(-.88,.045,.829,.025),(-.77,.235,.865,.07),(-.48,.272,.89,.076),(-.17,.247,.873,.061),(.04,.15,.833,.044),(.12,.035,.81,.02)],seat)
tube('Rear passenger grabrail',(-.22,-.76,.92),(-.23,-.91,.95),.025,silver)
tube('Rear passenger grabrail',(-.23,-.91,.95),(.23,-.91,.95),.025,silver)
tube('Rear passenger grabrail',(.23,-.91,.95),(.22,-.76,.92),.025,silver)
# Upright front shield, sculpted but not a box.
loft('Rounded upright front apron',[(.23,.04,.42,.05),(.30,.20,.64,.27),(.41,.288,.73,.355),(.53,.285,.77,.37),(.65,.23,.80,.30),(.74,.12,.81,.17),(.79,.025,.79,.04)],blue)
ell('Inner leg shield',(0,.30,.67),(.25,.075,.33),black)
ell('Front nose trim',(0,.725,.83),(.16,.065,.23),black)
ell('Front fender',(0,.66,.346),(.145,.304,.116),blue)
for x in [-.086,.086]:
    tube('Telescopic front fork',(x,.64,.26),(x,.41,.79),.033,silver)
# Headlight on handlebar cowling, rounded instrument nacelle, mirrors.
loft('Handlebar instrument pod',[(.19,.11,1.13,.035),(.27,.28,1.15,.095),(.43,.29,1.15,.104),(.55,.227,1.14,.084),(.61,.10,1.13,.03)],blue)
ell('Front broad headlamp',(0,.553,1.145),(.22,.071,.067),glass,20,10)
for x in [-.207,.207]:ell('Front indicators',(x,.51,1.118),(.07,.047,.038),amber)
ell('Dashboard upper black surround',(0,.282,1.201),(.202,.09,.027),black)
ell('Analogue cluster',(0,.267,1.211),(.145,.065,.018),glass)
for side in [-1,1]:
    x=side
    tube('Handlebar',(.19*x,.29,1.135),(.39*x,.23,1.11),.027,black)
    tube('Rubber grip',(.28*x,.265,1.115),(.425*x,.215,1.11),.037,rubber)
    tube('Brake lever',(.28*x,.32,1.1),(.424*x,.31,1.08),.01,silver)
    tube('Mirror stem',(.245*x,.35,1.19),(.375*x,.37,1.43),.014,black)
    ell('Mirror housing',(.395*x,.38,1.449),(.10,.035,.067),black)
    ell('Mirror reflective surface',(.395*x,.348,1.449),(.089,.012,.057),glass)
    tube('Rear suspension',(.21*x,-.63,.25),(.235*x,-.43,.66),.031,silver)
    tube('Suspension boot',(.21*x,-.63,.25),(.224*x,-.50,.52),.042,black)
ell('Rear lamp assembly',(0,-.861,.715),(.205,.077,.083),red)
for side in [-1,1]:ell('Rear signal lamp',(side*.199,-.83,.702),(.067,.05,.035),amber)
rounded('Rear mudguard',(0,-.84,.31),(.29,.10,.36),black,.045)
rounded('Number plate',(0,-.91,.43),(.23,.025,.092),white,.007)
tube('Exhaust silencer',(.235,-.82,.30),(.235,-.28,.29),.065,black,14)
tube('Exhaust heat shield',(.28,-.76,.31),(.28,-.35,.315),.042,silver,12)
# Batch by material and moving part, so the actual wheel geometry can rotate.
for group in ['body','front','rear']:
    for m in materials.values():
        objs=[o for o in bpy.context.scene.objects if o.type=='MESH' and o.data.materials and o.data.materials[0]==m and o.get('wheel_group','body')==group]
        if not objs:continue
        bpy.ops.object.select_all(action='DESELECT')
        for o in objs:o.select_set(True)
        bpy.context.view_layer.objects.active=objs[0];bpy.ops.object.join()
        bpy.context.object.name=group+'__'+m.name
        bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
bpy.ops.export_scene.gltf(filepath=os.path.abspath('public/gali-assets/indore-activa.glb'),export_format='GLB',export_yup=True,export_materials='EXPORT')
