import { Vector3, InstancedMesh, InstancedBufferAttribute, Object3D, DynamicDrawUsage, IcosahedronGeometry, MeshBasicMaterial, BufferGeometry, Float32BufferAttribute, Points, PointsMaterial } from 'three'
import { ease, windowed, range } from '../time.js'
import { surface, group, randomSeed } from './optics.js'

function flowerRelief(u,v){
  const spine = .805-.615*v
  const width = .35*Math.pow(Math.sin(Math.PI*v),.52)
  const center = Math.max(0,1-((u-spine)/(width+.03))**2)
  const ridges = .012*Math.sin(u*33+v*54)+.012*Math.cos(48*u-39*v)
  return .215*Math.sqrt(center)*Math.sin(v*Math.PI)**.45 + ridges*center - .06*(u-.5)
}

// The loose flecks are irregular solids mapped from the skin of the flower.
function scatter(parent,map){
  const rand = randomSeed(4496)
  const count=95
  const geometry=new IcosahedronGeometry(1,0)
  const material=new MeshBasicMaterial({map,transparent:true})
  const shards=new InstancedMesh(geometry,material,count)
  shards.instanceMatrix.setUsage(DynamicDrawUsage)
  shards.frustumCulled=false
  shards.renderOrder=-1
  parent.add(shards)
  const patches=[],specks=[]
  for(let i=0;i<count;i++){
    const cx=.23+rand()*.58,cy=.73-.52*cx+rand()*.1
    patches.push(cx,cy,i)
    const angle=rand()*6.28,d=.48+rand()*.42
    const radius=i<8?.012+rand()*.018:.001+rand()**2*.006
    specks.push({radius,x:Math.cos(angle)*d*.97, y:Math.sin(angle)*d*.86, z:(rand()-.5)*.95, speed:rand()+.3})
  }
  geometry.setAttribute('patchUV',new InstancedBufferAttribute(new Float32Array(patches),3))
  material.onBeforeCompile = shader => {
    shader.vertexShader='attribute vec3 patchUV;\n'+shader.vertexShader
      .replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv = patchUV.xy + .06 * position.xy;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed *= 1.+.25*sin(position.x*28.+position.y*15.+patchUV.z);')
  }
  const shard=new Object3D()
  return (frame,progress,scale)=>{
    const {clock,t,x,y}=frame
    shards.scale.setScalar(scale)
    material.opacity=1-ease(4.4,5.5,t)
    const time=t+clock*.42
    for(let i=0;i<count;i++){
      const o=specks[i]
      shard.scale.set(o.radius*1.45,o.radius,o.radius*.6)
      const a=time*.17*o.speed
      const depthOffset=.16*(o.z+.3)
      shard.position.set(
        o.x*Math.cos(a)-o.y*Math.sin(a)+x*depthOffset,
        o.y*Math.cos(a)+o.x*Math.sin(a)+.024*Math.sin(i+time)-y*depthOffset,
        o.z+progress*(.5+o.speed)
      )
      shard.rotation.set(time*o.speed+i,2*i+time*.6,i+time*.8)
      shard.updateMatrix()
      shards.setMatrixAt(i,shard.matrix)
    }
    shards.instanceMatrix.needsUpdate=true
  }
}

function pollen(parent) {
  const rand=randomSeed(115)
  const positions=[]
  for(let i=0;i<900;i++) positions.push((rand()-.5)*7,(rand()-.5)*5,rand()*4-2)
  const geo=new BufferGeometry()
  geo.setAttribute('position',new Float32BufferAttribute(positions,3))
  const points=new Points(geo,new PointsMaterial({size:.007,color:0xffefaa,transparent:true,opacity:.56,depthWrite:false}))
  parent.add(points)
  return points
}

function fanRelief(u,v) {
  const a=Math.atan2(u-.5,.76-v)
  const d=Math.hypot(u-.5,v-.76)
  return (.07*Math.cos(a*10)+.15*Math.sin(9*d+a*1.7))*d
}

export function botany(scene, {flower,leaf}){
  const opening=group(scene)
  const bud=surface(flower,.92,1.38,flowerRelief,144)
  opening.add(bud)
  const pieces=scatter(opening,flower)
  const canopy=group(scene)
  const leaves=[]
  const fan=surface(leaf,1.72,1.58,fanRelief,95)
  canopy.add(fan)
  const motes=pollen(canopy)
  // Passing foreground leaves create an iris at entry and exit.
  for(let i=0;i<9;i++){
    const copy=fan.clone()
    copy.material=fan.material.clone()
    copy.material.color.setHex(i%2?0x515442:0x909679)
    copy.renderOrder=i<5?-1:2
    canopy.add(copy)
    leaves.push(copy)
  }
  const target = new Vector3()
  return (frame,camera)=>{
    const {t,x,y,aspect,portrait,clock}=frame
    opening.visible=t<5.85
    canopy.visible=t>5 && t<13.55
    if(opening.visible){
      const advance = ease(1.05,5.78,t)
      const dive = range(2.5,5.8,t)**2.55
      const scale = portrait ? Math.min(.48,.92*aspect)/.69 : Math.min(1,.51*aspect/.69)
      const orbit = .1*Math.sin(clock*.61)+.47*advance+x*.39
      const dist = 3-advance*.98-dive*1.75
      camera.position.set(Math.sin(orbit)*dist,.06*Math.sin(clock*.55)+.32*y+.4*advance-.42*dive,Math.cos(orbit)*dist)
      target.set(0,0,0)
      camera.lookAt(target)
      bud.rotation.set(y*.055+.032*Math.sin(clock*.8),-.045*Math.sin(clock*.74),.032*Math.sin(clock*.51)+advance*.56)
      bud.position.set(-.015*x,(portrait?.02:.06)+.012*Math.sin(clock*1.1)-.12*advance,0)
      bud.scale.setScalar(scale*(1+.14*advance)+dive*(1-scale))
      bud.material.opacity=1-ease(5.25,5.85,t)
      pieces(frame,dive,scale)
    }
    if(canopy.visible){
      const enter=1-ease(5.5,8.3,t),exit=ease(10.1,13.4,t)
      const leafScale=portrait?Math.min(1.05,aspect*1.14):Math.min(1,aspect*.73)
      if(!opening.visible){
        const orbit=-enter*.9+.43*exit+.065*(t-9)+.08*x
        const distance=3-enter*1.12-exit*.94
        camera.position.set(Math.sin(orbit)*distance,enter*1.22-.98*exit+y*.2,Math.cos(orbit)*distance)
        target.set(-.08*exit,0,0)
        camera.lookAt(target)
        camera.rotateZ(-.32*enter+.15*exit)
      }
      fan.position.set((portrait?.10:.335)*aspect,portrait?-.17:0,.1)
      fan.rotation.set(.04*y+.25*exit,.17*Math.cos(clock*.4)+.15*x,.25-.06*(t-7)+.036*Math.sin(clock))
      fan.scale.setScalar(leafScale*(1+enter*.5+exit*.46))
      const opacity=windowed(5.25,6.65,12.15,13.55,t)
      fan.material.opacity=opacity
      motes.rotation.set(0,clock*.013+t*.055,t*.02)
      motes.material.opacity=opacity*.46
      for(let i=0;i<leaves.length;i++){
        const l=leaves[i],a=i*2.4+.19*t+.025*clock
        const r=i<5?1.85:(1.55-enter*.9-exit*.82)
        l.position.set(Math.cos(a)*r*aspect,Math.sin(a)*r,i<5?-.94:1.06+.35*Math.sin(i+clock*.23))
        l.rotation.set(.45*Math.sin(a*1.2),i,.9+a)
        l.scale.setScalar((i<5?1.4:.9)*Math.min(1,aspect*1.4))
        l.material.opacity=opacity*(i<5?.24:.85)
      }
    }
  }
}
