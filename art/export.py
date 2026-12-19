# Quantized meshes travel with the page so the standalone build can run from file://.
with Path('frontend/models.js').open('w') as bundle:
 bundle.write('const importedMeshes = '+json.dumps(data)+';\n')
 for paint in ['face','blink']:
  uri='data:image/png;base64,'+b64(Path('art/'+paint+'.png').read_bytes())
  bundle.write('const '+paint+'Paint="'+uri+'";\n')
def aim(obj,at):obj.rotation_euler=(V(xyz(at))-obj.location).to_track_quat('-Z','Y').to_euler()
def lamp(p,kind,power,color,size):
 bpy.ops.object.light_add(type=kind,location=xyz(p))
 obj=bpy.context.object;obj.data.energy=power;obj.data.color=color
 if kind=='AREA':obj.data.shape='DISK';obj.data.size=size
 else:obj.data.angle=size
 aim(obj,(0,1.36,0))
lamp((-3,4,-2),'SUN',1.4,(1,.85,.69),.14)
lamp((1,3,2),'AREA',85,(1,.87,.66),2)
lamp((1,1.6,-3),'AREA',24,(.74,.9,1),3)
bpy.ops.object.camera_add(location=xyz((.415,1.61,-1.81)))
cam=scene.camera=bpy.context.object;cam.data.lens=63
aim(cam,(0,1.476,0))
cam.data.dof.use_dof=True;cam.data.dof.focus_distance=1.81;cam.data.dof.aperture_fstop=4
scene.render.resolution_x=1080
scene.render.resolution_y=1200
if '--preview' in sys.argv:
 scene.cycles.samples=4;scene.render.resolution_percentage=55
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('art/Windcape.blend'),compress=True)
if '--render' in sys.argv or '--preview' in sys.argv:
 scene.render.filepath=os.path.abspath('art/Portrait.png')
 bpy.ops.render.render(write_still=True)
