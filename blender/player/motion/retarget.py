"""Blender 4.3: blender -b -P retarget.py -- /path/to/Male_Adult_08_facial.fbx"""
import bpy,sys,json,os
from mathutils import Quaternion
from pathlib import Path
from math import pi
root=Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene
def load(file,anim):
    before=set(s.objects)
    bpy.ops.import_scene.fbx(filepath=str(file),use_anim=anim,use_image_search=False)
    rig=next(o for o in s.objects if o.type=='ARMATURE' and o not in before)
    for b in rig.pose.bones:b.name=b.name.replace(' ','_')
    return rig
dst=load(os.path.abspath(sys.argv[-1]),False)
dst.scale*=.977
bpy.context.view_layer.update()
C=Quaternion((1,0,0),-pi/2)
# Rocketbox Biped rigs share anatomical axes. Transform into the target parent's
# frame, folding the animated motion-extraction node into the pelvis.
joints=['Pelvis','Spine','Spine1','Spine2','Neck','Head']
for side in 'LR':
    joints.extend(side+'_'+b for b in ['Clavicle','UpperArm','Forearm','Hand','Thigh','Calf','Foot','Toe0']+['Finger'+str(i)+k for i in range(5) for k in ['','1','2']])
out={'joints':joints,'clips':{}}
for key,take,phase in [('idle','idle_breathe_01',0),('slow','walk_slow_01',10),('walk','walk_neutral',7),('run','run_neutral',8),('sprint','run_fast_01',15)]:
    src=load(root/f'm_{take}.fbx',True)
    start,end=map(int,src.animation_data.action.frame_range)
    # Align all cycles on left heel strike. Strip root travel but keep sway.
    frames=[]
    for n in range(end-start):
        s.frame_set(start+(n+phase)%(end-start))
        p=src.pose.bones
        globalQ={b.name:(src.matrix_world@b.matrix).to_quaternion() for b in p}
        if key=="idle" and n==0:
            neutral=globalQ.copy()
            rest={b.name:src.matrix_world@b.head for b in p}
        row=[]
        for name in joints:
            b=dst.pose.bones['Bip01_'+name]
            parentQ=globalQ[b.parent.name] if b.parent else dst.matrix_world.to_quaternion()
            q=parentQ.inverted()@globalQ[b.name]
            if not b.parent:q=C@q
            if q.w<0:q.negate()
            row.extend(round(x*32767) for x in (q.x,q.y,q.z,q.w))
        pos=src.matrix_world@p['Bip01_Pelvis'].head
        row.extend([round(pos.x*1000), round((pos.z*.977-.895+.012)*1000)])
        frames.append(row)
    # Discard redundant finger channels and reduce held poses.
    out['clips'][key]=frames[::2] if key=='idle' else frames
# CMU jump. Map segment directions rather than channel angles. Keep Biped
# axial twist from idle, solving target local quaternions in hierarchy order.
bpy.ops.import_anim.bvh(filepath=str(root/'16_01.bvh'),global_scale=.051)
src=bpy.context.object
mapping={}
for side,word in [('L_','Left'),('R_','Right')]:
    for target,child,source,end in [('UpperArm','Forearm','Arm','ForeArm'),('Forearm','Hand','ForeArm','Hand'),
                                 ('Thigh','Calf','UpLeg','Leg'),('Calf','Foot','Leg','Foot'),('Foot','Toe0','Foot','ToeBase')]:
        mapping['Bip01_'+side+target]=('Bip01_'+side+child,word+source,word+end)
jump=[]
for frame in range(102,227,4):
    s.frame_set(frame)
    m={b.name:src.matrix_world@b.head for b in src.pose.bones}
    spine=rest['Bip01_Neck']-rest['Bip01_Pelvis']
    torso=spine.rotation_difference(m['Neck']-m['Hips'])
    row=[]
    pose={}
    for name in joints:
        b=dst.pose.bones['Bip01_'+name]
        parent=b.parent.name if b.parent else None
        parentQ=pose[parent] if parent else dst.matrix_world.to_quaternion()
        base=neutral[b.name]
        if b.name in mapping:
            end,a,z=mapping[b.name]
            goal=(rest[end]-rest[b.name]).rotation_difference(m[z]-m[a])@base
        elif name in ('Spine1','Spine2','Neck','Head'):
            weight={'Spine1':.6,'Spine2':1,'Neck':.6,'Head':.32}[name]
            goal=Quaternion().slerp(torso,weight)@base
        elif parent:goal=parentQ@neutral[parent].inverted()@base
        else:goal=base
        pose[b.name]=goal
        q=parentQ.inverted()@goal
        if not b.parent:q=C@q
        if q.w<0:q.negate()
        row.extend(round(x*32767) for x in (q.x,q.y,q.z,q.w))
    # World translation comes from controller physics. Only retain compression.
    squash=min(0,m['Hips'].z-.906)
    row.extend([0,round(1000*squash)])
    jump.append(row)
out['clips']['jump']=jump
for ci in reversed(range(len(joints))):
    if 'Finger' not in joints[ci]:continue
    for frames in out['clips'].values():
        for row in frames[1:]:del row[ci*4:ci*4+4]
(root/'clips.json').write_text(json.dumps(out,separators=(',',':')))
