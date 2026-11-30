// ════════════════════════════════════════════════════════════════════════════
//  Visor 3D de la maqueta (se carga solo cuando el visitante elige "Girar en 3D")
//  Modelos GLB generados a partir de las maquetas con Higgsfield SAM 3D.
// ════════════════════════════════════════════════════════════════════════════
import * as THREE from 'three'
import { GLTFLoader } from './vendor/GLTFLoader.js'
import { OrbitControls } from './vendor/OrbitControls.js'

let state = null
let token = 0
const cache = new Map()   // url → promesa del GLTF (no se descarga dos veces)

export async function show(container, url, { reduceMotion = false, onZoomIn = null } = {}) {
  hide()
  const my = ++token
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  const canvas = renderer.domElement
  canvas.className = 'viewer3d-canvas'
  canvas.tabIndex = 0
  canvas.setAttribute('role', 'img')
  canvas.setAttribute('aria-label', 'Maqueta 3D del apartamento. Arrástrala o usa las flechas izquierda y derecha para girarla.')
  container.appendChild(canvas)

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(32, 1, 0.01, 50)
  const controls = new OrbitControls(camera, canvas)
  controls.enableDamping = true
  controls.enablePan = false
  controls.minPolarAngle = 0.12          // casi en planta
  controls.maxPolarAngle = 1.05          // sin bajar al nivel de los muros
  controls.autoRotate = !reduceMotion
  controls.autoRotateSpeed = 0.6
  controls.addEventListener('start', () => { controls.autoRotate = false })

  const resize = () => {
    const w = container.clientWidth || 1, h = container.clientHeight || 1
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
  }
  const ro = new ResizeObserver(resize)
  ro.observe(container)
  resize()

  const group = new THREE.Group()
  scene.add(group)
  state = { renderer, canvas, controls, ro, scene }

  if (!cache.has(url)) cache.set(url, new GLTFLoader().loadAsync(url))
  let gltf
  try { gltf = await cache.get(url) } catch (e) { cache.delete(url); if (my === token) hide(); throw e }
  if (my !== token) return false   // se cerró mientras cargaba

  const model = gltf.scene.clone(true)
  // Modelo con geometría y materiales propios (Blender): se ilumina con luces de estudio
  scene.add(new THREE.HemisphereLight(0xfff4e6, 0x6b5b4b, 1.6))
  const sun = new THREE.DirectionalLight(0xffffff, 2.2)
  sun.position.set(2, 4, 3); scene.add(sun)
  // Si el modelo trae la luz horneada en una textura (Blender), se muestra tal cual, sin luces extra
  let baked = false
  model.traverse(o => {
    if (!o.isMesh) return
    if (o.material.map) { baked = true; o.material = new THREE.MeshBasicMaterial({ map: o.material.map, side: THREE.DoubleSide }) }
    else o.material.side = THREE.DoubleSide
  })
  if (baked) { scene.remove(sun); scene.children.filter(c => c.isHemisphereLight).forEach(c => scene.remove(c)) }
  const box = new THREE.Box3().setFromObject(model)
  const center = box.getCenter(new THREE.Vector3())
  const radius = box.getSize(new THREE.Vector3()).length() / 2
  model.position.sub(center)
  group.add(model)

  // distancia para que la maqueta completa quepa en el cuadro con margen
  const fit = radius / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2)) * (camera.aspect < 1 ? 1.75 : 1.05)
  camera.position.set(0.42, 0.62, 0.66).normalize().multiplyScalar(fit)
  controls.target.set(0, 0, 0)
  controls.minDistance = radius * 0.55
  controls.maxDistance = fit * 1.6
  controls.update()

  // Teclado: flechas giran, + y − acercan
  canvas.addEventListener('keydown', e => {
    const step = { ArrowLeft: -0.26, ArrowRight: 0.26 }[e.key]
    if (step) { e.preventDefault(); controls.autoRotate = false; group.rotation.y += step }
    if (e.key === '+' || e.key === '=') { e.preventDefault(); camera.position.multiplyScalar(0.9); controls.update() }
    if (e.key === '-') { e.preventDefault(); camera.position.multiplyScalar(1.1); controls.update() }
  })

  let fired = false; const nearD = radius * 0.85
  renderer.setAnimationLoop(() => {
    controls.update(); renderer.render(scene, camera)
    const d = camera.position.distanceTo(controls.target)
    if (onZoomIn && !fired && d < nearD) { fired = true; onZoomIn() } else if (fired && d > nearD * 1.25) fired = false
  })
  return true
}

export function hide() {
  token++
  if (!state) return
  const { renderer, canvas, controls, ro, scene } = state
  renderer.setAnimationLoop(null)
  ro.disconnect()
  controls.dispose()
  // los materiales y geometrías del modelo siguen en caché
  renderer.dispose()
  canvas.remove()
  state = null
}
